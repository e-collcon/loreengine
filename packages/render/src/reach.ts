/** Ordered cosmetic paths only. A reach may start or finish at a shared
 * junction. Each branch measures its phase from that common endpoint. */
export interface Reach {
  cells: readonly number[];
  anchor: 'start' | 'end';
}
type Point = { x: number; y: number };
const middle = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

/** Quadratic arcs between shared port midpoints. The control point is the
 * cell center, so both incident curves share their tangent at the port. */
export function centerline(points: Point[], anchor: Reach['anchor']) {
  const path = [{ ...points[0]!, u: 0 }];
  const add = (x: number, y: number) => {
    const last = path[path.length - 1]!;
    path.push({ x, y, u: last.u + Math.hypot(x - last.x, y - last.y) });
  };
  for (let i = 1; i < points.length; i++) {
    const a = middle(points[i - 1]!, points[i]!);
    if (i === 1) add(a.x, a.y);
    const c = points[i]!, next = points[i + 1];
    if (!next) { add(c.x, c.y); break; }
    const b = middle(c, next);
    for (let n = 1; n <= 8; n++) {
      const t = n / 8, s = 1 - t;
      add(s*s*a.x + 2*t*s*c.x + t*t*b.x, s*s*a.y + 2*t*s*c.y + t*t*b.y);
    }
  }
  const offset = anchor === 'end' ? path[path.length - 1]!.u : 0;
  return path.map(p => ({ ...p, u: p.u - offset }));
}

/** Rasterize the closest projection per reach. Average phases on a circle
 * across multiple branches and fade ambiguous or unassigned flow. */
export function flowPlane(paths: ReturnType<typeof centerline>[], pixels: Uint8Array, width: number, height: number,
  density: number, repeat: number) {
  const total = width * height;
  const sums = new Map<number, number[]>();
  for (const path of paths) {
    const nearest = new Map<number, { d: number; u: number; v: number }>();
    for (let n = 1; n < path.length; n++) {
      const a = path[n - 1]!, b = path[n]!;
      const span = b.u - a.u;
      if (span <= 0) continue;
      const dx = (b.x - a.x) / span, dy = (b.y - a.y) / span;
      const left = Math.floor((a.x + 1) * density), top = Math.floor((a.y + 1) * density);
      const size = Math.ceil((span + 2) * density);
      for (let y = top; y <= top + size; y++) for (let x = left; x <= left + size; x++) {
        const u = x / density - 2 - a.x, v = y / density - 2 - a.y;
        const t = Math.min(span, Math.max(0, u * dx + v * dy));
        const d = Math.hypot(u - t * dx, v - t * dy);
        const i = y * width + x;
        if (d < 1 && d < (nearest.get(i)?.d ?? Infinity)) nearest.set(i, { d, u: a.u + t, v: v * dx - u * dy });
      }
    }
    for (const [i, sample] of nearest) {
      const sum = sums.get(i) ?? [0, 0, 0, 0, 0];
      const angle = sample.u * 2 * Math.PI / repeat, weight = 1 - sample.d ** 2;
      sum[0] += Math.cos(angle) * weight;
      sum[1] += Math.sin(angle) * weight;
      sum[2] += sample.v * weight;
      sum[3] += weight;
      sum[4] = Math.max(sum[4], weight);
      sums.set(i, sum);
    }
  }
  for (const [i, [x, y, v, weight, peak]] of sums) {
    const j = (total + i) * 4;
    pixels[j] = Math.round(127.5 * (1 + x / weight));
    pixels[j + 1] = Math.round(127.5 * (1 + y / weight));
    pixels[j + 2] = Math.round(127.5 * (1 + v / weight));
    pixels[j + 3] = Math.round(255 * peak * Math.hypot(x,y) / weight * Math.sqrt(peak / weight));
  }
}
