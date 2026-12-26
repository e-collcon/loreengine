/** A small, disposable lookup for the unit-hex presentation proof. Built on
 * terrain invalidation, never by the simulation or in the frame loop. */
import { HEX_DIRS, cornerOffsetX, cornerOffsetY, edgeCornerA, edgeCornerB } from '@loreengine/runtime/view';
import type { WorldView } from '@loreengine/runtime/view';
import { centerline, flowPlane } from './reach.ts';
import type { Reach } from './reach.ts';
import type { Project } from '@loreengine/schema';

export type Bank = 'sand' | 'rock' | 'earth' | 'vegetation' | 'wall' | 'off';
export interface WaterProfile {
  map: string;
  water: string;
  flow?: { reaches: Reach[]; repeat: number };
  shoreRepeat: number;
  swell: readonly [number, number];
  defaultBank: (ground: string) => Bank | undefined;
  override?: (water: string, ground: string) => Bank | undefined;
}
export const bankFor = (p: WaterProfile, ground: string) =>
  p.override?.(p.water, ground) ?? p.defaultBank(ground) ?? 'off';

type Point = { x: number; y: number };
type Edge = { a: Point; b: Point; bank: Bank };
const key = (v: Point) => Math.round(v.x * 1000) + ':' + Math.round(v.y * 1000);

// Directed edges keep water to the right. Include disabled segments in the
// chain so a local override cannot reset the phase on the rest of the coast.
export function contours(edges: Edge[], repeat: number) {
  const starts = new Map(edges.map(e => [key(e.a), e]));
  const ends = new Set(edges.map(e => key(e.b)));
  const result = [];
  for (const first of [...edges.filter(e => !ends.has(key(e.a))), ...edges]) {
    const chain: Edge[] = [];
    let edge = starts.get(key(first.a));
    while (edge) {
      chain.push(edge);
      starts.delete(key(edge.a));
      edge = starts.get(key(edge.b));
    }
    if (!chain.length) continue;
    const closed = key(first.a) === key(chain[chain.length - 1]!.b);
    const step = closed ? Math.max(1, Math.round(chain.length / repeat)) / chain.length : 1 / repeat;
    result.push(...chain.map((e, i) => ({ ...e, phase: i * step, step })));
  }
  return result;
}

export const DENSITY = 10;
const RANGE = 1.6;
const TAU = Math.PI * 2;
export function fieldSize(w: WorldView) {
  return { width: Math.ceil((w.width * Math.sqrt(3) + 3) * DENSITY),
    height: Math.ceil((w.height * 1.5 + 3) * DENSITY) };
}
export function waterField(w: WorldView, project: Readonly<Project>, p: WaterProfile) {
  const { width, height } = fieldSize(w);
  if (width > 1024 || height > 1024) return;
  const length = width * height;
  // Two planes in one linear, unmipped texture. Circular U avoids interpolating
  // through the middle of a sheet at the wrap. Second plane stores bank gains.
  const pixels = new Uint8Array(length * 8);
  for (let i = 0; i < length; i++) pixels[i * 4 + 2] = 255;
  const edges: Edge[] = [];
  const asset = (cell: number) => project.terrains[w.terrain(cell)]?.ground?.asset;
  for (let cell = 0; cell < w.width * w.height; cell++) {
    if (asset(cell) !== p.water) continue;
    const corner = (i: number) => ({ x: w.centerX(cell) + cornerOffsetX(i, 1), y: w.centerY(cell) + cornerOffsetY(i, 1) });
    for (const d of HEX_DIRS) {
      const other = w.neighbor(cell, d);
      if (other < 0 || w.level(other) < w.level(cell)) continue;
      const bank = w.edgeType(cell, d) === 'cliff'
        ? project.terrains[w.terrain(other)]?.cliffTexture?.asset : asset(other);
      if (bank !== p.water) edges.push({ a: corner(edgeCornerA(d)), b: corner(edgeCornerB(d)), bank: bank ? bankFor(p, bank) : 'off' });
    }
  }
  const distance = new Float32Array(length).fill(Infinity);
  const second = distance.slice();
  const alternate = new Uint8Array(length * 2);
  const along = new Float32Array(length);
  const otherAlong = new Float32Array(length);
  const kinds: Bank[] = ['off', 'sand', 'rock', 'earth', 'vegetation', 'wall'];
  const span = Math.ceil((1 + 2 * RANGE) * DENSITY);
  for (const e of contours(edges, p.shoreRepeat)) {
    const dx = e.b.x - e.a.x, dy = e.b.y - e.a.y;
    const left = Math.max(0, Math.floor((Math.min(e.a.x,e.b.x) + 2 - RANGE) * DENSITY));
    const top = Math.max(0, Math.floor((Math.min(e.a.y,e.b.y) + 2 - RANGE) * DENSITY));
    for (let y = top; y <= Math.min(height - 1, top + span); y++) {
      for (let x = left; x <= Math.min(width - 1, left + span); x++) {
        const i = y * width + x;
        const u = x / DENSITY - 2 - e.a.x, v = y / DENSITY - 2 - e.a.y;
        const t = Math.min(1, Math.max(0, u * dx + v * dy));
        const d = Math.hypot(u - t * dx, v - t * dy);
        if (d > RANGE || d >= second[i]!) continue;
        const angle = TAU * (e.phase + e.step * t);
        if (d < distance[i]!) {
          second[i] = distance[i]!;
          otherAlong[i] = along[i]!;
          alternate[i * 2 + 1] = alternate[i * 2]!;
          distance[i] = d;
          along[i] = angle;
          alternate[i * 2] = kinds.indexOf(e.bank);
        } else {
          second[i] = d;
          otherAlong[i] = angle;
          alternate[i * 2 + 1] = kinds.indexOf(e.bank);
        }
      }
    }
  }
  for (let i = 0; i < length; i++) {
    const d = distance[i]!;
    if (d >= RANGE) continue;
    const a = along[i]!, b = otherAlong[i]!;
    const mix = Math.max(0, .5 - (second[i]! - d) / .4);
    const blend = (x: number, y: number) => x + (y - x) * mix;
    const j = i * 4;
    pixels[j] = Math.round(127.5 + 127.5 * blend(Math.cos(a), Math.cos(b)));
    pixels[j + 1] = Math.round(127.5 + 127.5 * blend(Math.sin(a), Math.sin(b)));
    pixels[j + 2] = Math.round(255 * d / RANGE);
    const gains = (bank: Bank) => {
      switch (bank) {
        case 'sand': return [1, 1, 1];
        case 'rock': return [.95, .72, 0];
        case 'earth': return [.52, .32, 0];
        case 'vegetation': return [.32, .14, 0];
        case 'wall': return [.45 * Math.max(0, 1 - d / .27), 0, 0];
        case 'off': return [0, 0, 0];
      }
    };
    const one = gains(kinds[alternate[i * 2]!]!), two = gains(kinds[alternate[i * 2 + 1]!]!);
    // Normalize instead of adding two fronts. At a medial axis between
    // distant banks, also damp the coincident crests.
    const damp = 1 - mix * Math.min(1, d);
    pixels[j + 3] = Math.round(255 * damp * blend(one[0], two[0]));
    if (p.flow) continue;
    pixels[j + length * 4] = Math.round(255 * damp * blend(one[1], two[1]));
    pixels[j + length * 4 + 1] = Math.round(255 * damp * blend(one[2], two[2]));
  }
  if (p.flow) {
    const paths = p.flow.reaches.filter(({cells}) => cells.length >= 2 && cells.every((c, i) =>
      c >= 0 && c < w.width * w.height && asset(c) === p.water &&
      (!i || (c !== cells[i-2] && HEX_DIRS.some(d => w.neighbor(c, d) === cells[i-1])))))
      .map(({cells, anchor}) => centerline(cells.map(c => ({ x: w.centerX(c), y: w.centerY(c) })), anchor));
    flowPlane(paths, pixels, width, height, DENSITY, p.flow.repeat);
  }
  return { pixels, width, height: height * 2 };
}
