import { describe, expect, it } from 'vitest';
import { buildEmberfall } from '@loreengine/fixtures';
import { createRuntime } from '@loreengine/runtime';
import { HEX_DIRS, cornerOffsetX, cornerOffsetY, dirUnitX, dirUnitY } from '@loreengine/runtime/view';
import { dimensions, layout } from '../src/water-sampling.ts';
import type { Sheet } from '../src/water-sampling.ts';
import { centerline, flowPlane } from '../src/reach.ts';
import { bankFor, contours, waterField } from '../src/water-field.ts';
import type { WaterProfile } from '../src/water-field.ts';

const sheet: Sheet = { frame: [256,96], grid: [8,4], count: 32, loopMs: 4000, keyMs: 125,
  repeat: [true,false], extent: [3,1.6] };
const profile: WaterProfile = {
  map: 'test', water: 'water', shoreRepeat: 3, swell: [1,0],
  defaultBank: g => g === 'beach' ? 'sand' : undefined,
  override: (w,g) => w === 'water' && g === 'beach' ? 'off' : undefined,
};

describe('Presentation-only water', () => {
  it('packs mixed grids without sharing a single coverage texel', () => {
    const atlas = layout({
      sea: sheet, fresh: { ...sheet, frame: [256,64] },
      ripple: { ...sheet, frame: [128,128], grid: [4,4], keyMs: 250, count: 16 },
      curtain: { ...sheet, frame: [128,192], keyMs: 62.5, loopMs: 2000, repeat: [false,false] },
    });
    let area = 0;
    for (const s of Object.values(atlas.layers)) {
      const [w,h] = dimensions(s), [x,y] = s.origin;
      for (let j = y; j < y+h; j++) atlas.pixels.fill(1,j*atlas.width+x,j*atlas.width+x+w);
      area += w*h;
    }
    expect(atlas.pixels.reduce((a,b) => a+b, 0)).toBe(area);
  });

  it('rejects inconsistent clocks, out-of-sheet keys, unbounded samples and jumping scroll', () => {
    for (const bad of [{ count: 33 }, { keyMs: 0 }, { grid: [9,4] }, { phaseMs: Infinity }, { gain: -1 },
      { count: 31 }, { velocity: [1,0] }, { velocity: [0,.4] }]) {
      expect(() => dimensions({ ...sheet, ...bad } as Sheet)).toThrow();
    }
    expect(dimensions({ ...sheet, velocity: [.75,0] })).toEqual([2048,384]);
    expect(() => layout(Object.fromEntries(Array.from({ length: 6 }, (_,i) => [i,sheet])))).toThrow();
  });

  it('resolves the pair before the default, including explicit off and unknown materials', () => {
    expect(bankFor(profile, 'beach')).toBe('off');
    expect(bankFor({ ...profile, water: 'other' }, 'beach')).toBe('sand');
    expect(bankFor({ ...profile, override: () => 'wall' }, 'beach')).toBe('wall');
    expect(bankFor(profile, 'unknown')).toBe('off');
  });

  it('joins each of the 64 bank arrangements with one contribution per finite side', () => {
    const vertex = (i: number) => ({ x: cornerOffsetX(i%6,1), y: cornerOffsetY(i%6,1) });
    const hex = Array.from({length: 6}, (_,i) => ({a: vertex(i), b: vertex(i+1), bank: 'rock' as const}));
    for (let mask=0; mask<64; mask++) {
      const edges = hex.filter((_,i) => mask & (1<<i));
      const chain = contours(edges.reverse(), 2.5);
      expect(chain.length).toBe(edges.length);
      for (const e of chain) {
        const next = chain.find(k => k.a.x === e.b.x && k.a.y === e.b.y);
        if (next) expect(Math.sin(Math.PI * (e.phase + e.step - next.phase))).toBeCloseTo(0,10);
      }
    }
  });

  it('follows all 30 ordered in/out port pairs, including 60 and 120 degree bends', () => {
    const xy = (d: typeof HEX_DIRS[number]) => ({x: dirUnitX(d)*Math.sqrt(3), y: dirUnitY(d)*Math.sqrt(3)});
    for (const a of HEX_DIRS) for (const b of HEX_DIRS) if (a !== b) {
      const line = centerline([xy(a),{x:0,y:0},xy(b)],'end');
      expect(line.at(-1)!.u).toBe(0);
      for (let i=1; i<line.length; i++) expect(line[i]!.u).toBeGreaterThan(line[i-1]!.u);
      expect(line[1]!.x).toBeCloseTo(xy(a).x/2);
      expect(line.at(-2)!.y).toBeCloseTo(xy(b).y/2);
    }
  });

  it('shares phase and dims a junction without doubling the current', () => {
    const inbound = centerline([{x:0,y:1},{x:1,y:1}], 'end');
    const outbound = centerline([{x:1,y:1},{x:2,y:1}], 'start');
    const pixels = new Uint8Array(50*50*8);
    flowPlane([inbound,outbound],pixels,50,50,10,4);
    const at = (x: number) => (2500 + 30*50 + x)*4;
    expect(pixels[at(30)]).toBe(255);
    expect(pixels[at(30)+3]).toBeLessThan(pixels[at(20)+3]!);
    expect(pixels[at(30)+3]).toBeGreaterThan(0);
    expect(pixels[at(20)+1]).toBeLessThan(pixels[at(40)+1]!);
  });

  it('builds from a read-only view, leaves unassigned reaches quiet and caps staging', () => {
    const p = buildEmberfall();
    p.schemaMinor = 1;
    for (const [i,t] of p.terrains.entries()) {
      const asset = p.assets.vectorSources[i]!;
      asset.ref = { ...asset.ref, width: 1024, height: 1024 };
      t.ground = { asset: p.assets.vectorSources[i]!.id, repeat: 4 };
      delete t.top;
    }
    const rt = createRuntime(p, null, { seed: 1, clockMode: 'continuous' });
    const w = rt.view.world, before = rt.view.stateHash();
    const opts: WaterProfile = { ...profile, water: p.terrains.find(t => t.name === 'water')!.ground!.asset,
      defaultBank: () => 'rock', flow: { repeat: 4, reaches: [{ cells: [0,1], anchor: 'start' }] } };
    const data = waterField(w, p, opts)!;
    expect(data.pixels.subarray(0,data.pixels.length/2).some((v,i) => i%4===3 && v>0)).toBe(true);
    expect(data.pixels.subarray(data.pixels.length/2).some(Boolean)).toBe(false);
    expect(waterField({...w, width:256},p,opts)).toBeUndefined();
    expect(rt.view.stateHash()).toBe(before);
  });
});
