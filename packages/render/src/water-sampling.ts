/** Ephemeral presentation inputs. No file names or project serialization. */
type Pair = readonly [number, number];
export interface Sheet {
  frame: Pair;
  grid: Pair;
  count: number;
  keyMs: number;
  loopMs: number;
  repeat: readonly [boolean, boolean];
  extent: Pair;
  velocity?: Pair;
  phaseMs?: number;
  gain?: number;
  interpolate?: boolean;
}
export type Layer = Sheet & { origin: Pair };
export interface CoverageAtlas {
  pixels: Uint8Array;
  width: number;
  height: number;
  layers: Record<string, Layer>;
}

/** Bound before decoding. Frame padding is unnecessary at LOD zero. */
export function dimensions(s: Sheet): Pair {
  const [w, h] = s.frame, [cols, rows] = s.grid;
  if (![w, h, cols, rows, s.count].every(v => Number.isSafeInteger(v) && v > 0)
    || s.count > cols * rows || s.count > 256 || w * cols > 2048 || h * rows > 2048
    || !(s.keyMs > 0 && s.loopMs <= 60000 && s.keyMs * s.count === s.loopMs)
    || !s.extent.every(v => v >= .01 && v <= 1024)
    || !(Math.abs(s.phaseMs ?? 0) <= s.loopMs) || !((s.gain ?? 1) >= 0 && (s.gain ?? 1) <= 1))
    throw Error('Invalid coverage sheet');
  // A scroll must return to its first sample at the clock wrap.
  s.velocity?.forEach((speed, axis) => {
    const cycles = speed * s.loopMs / (1000 * s.extent[axis]!);
    if (!Number.isFinite(cycles) || Math.abs(cycles) > 64 || Math.abs(cycles - Math.round(cycles)) > 1e-6
      || (speed && !s.repeat[axis])) throw Error('Discontinuous scroll');
  });
  return [w * cols, h * rows];
}

export function layout(sheets: Record<string, Sheet>): CoverageAtlas {
  const entries = Object.entries(sheets);
  if (!entries.length || entries.length > 16) throw Error('Coverage layer limit');
  const width = Math.max(...entries.map(([, s]) => dimensions(s)[0]));
  const layers: CoverageAtlas['layers'] = {};
  const skyline = new Uint16Array(width);
  let height = 0;
  for (const [name, s] of entries) {
    const [w, h] = dimensions(s);
    let x = 0, y = Infinity;
    // The lowest shelf always starts at the wall or a change of height.
    for (let left = 0; left <= width - w; left++) {
      if (left && skyline[left] === skyline[left - 1]) continue;
      const top = Math.max(...skyline.subarray(left, left + w));
      if (top < y) { x = left; y = top; }
    }
    layers[name] = { ...s, origin: [x, y] };
    skyline.fill(y + h, x, x + w);
    height = Math.max(height, y + h);
  }
  if (height > 2048) throw Error('Coverage atlas limit');
  return { width, height, pixels: new Uint8Array(width * height), layers };
}

// Specialize once per profile, never per row or frame. Only validated numeric
// literals enter GLSL. The source image and GPU texture use top-left R8.
export const coverageGLSL = (width: number, height: number) => `
float coverageKey(vec2 origin, vec2 size, vec2 uv, float cols, float key) {
  vec2 cell = vec2(mod(key, cols), floor(key / cols));
  vec2 pixel = origin + size * cell + .5 + uv * (size - 1.);
  return textureLod(uProof, pixel / vec2(${width}, ${height}), 0.).r;
}`;

export function layerGLSL(s: Layer | undefined, point: string): string {
  if (!s) return '0.';
  dimensions(s);
  const vec = (v: Pair) => 'vec2(' + v.join(',') + ')';
  const time = 'mod(uSeconds + float(' + (s.phaseMs ?? 0) / 1000 + '), float(' + s.loopMs / 1000 + '))';
  const p = s.velocity ? '(' + point + ' - ' + time + ' * ' + vec(s.velocity) + ')' : point;
  const uv = '(' + p + ' / ' + vec(s.extent) + ')';
  const axis = (i: number) => s.repeat[i] ? 'fract(' + uv + '[' + i + '])' : 'clamp(' + uv + '[' + i + '],0.,1.)';
  const args = [vec(s.origin), vec(s.frame), 'vec2(' + axis(0) + ',' + axis(1) + ')', 'float(' + s.grid[0] + ')'];
  const phase = '(' + time + ' / float(' + s.keyMs / 1000 + '))';
  const key = (n: string) => 'coverageKey(' + args.join(',') + ',' + n + ')';
  const first = s.count === 1 ? '0.' : 'mod(floor(' + phase + '),float(' + s.count + '))';
  const value = s.count === 1 || s.interpolate === false ? key(first)
    : 'mix(' + key(first) + ',' + key('mod(' + first + '+1.,float(' + s.count + '))') + ',fract(' + phase + '))';
  return '(float(' + (s.gain ?? 1) + ') * ' + value + ')';
}
