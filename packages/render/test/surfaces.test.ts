import { describe, expect, it } from 'vitest';
import { buildEmberfall, id } from '@loreengine/fixtures';
import { createRuntime } from '@loreengine/runtime';
import { edgeCornerA, edgeCornerB } from '@loreengine/runtime/view';
import { checkProject, parseProjectJson, serializeProject, SurfaceTextureSchema } from '@loreengine/schema';
import type { Project, HexDir } from '@loreengine/schema';
import { buildStrip } from '../src/terrain.ts';
import type { TopMesh } from '../src/terrain.ts';
import { averageColor, mapColor, surfaceSize } from '../src/surfaces.ts';
import { surfaceMaterial, surfaceMesh } from '../src/surface-mesh.ts';

function proof(): Project {
  const p = buildEmberfall();
  p.schemaMinor = 1;
  p.settings.terrainBlend = { noise: 0.35, softness: 0.25, gridOpacity: 0.12 };
  for (const a of p.assets.vectorSources.slice(0, 6)) {
    a.ref = { ...a.ref, width: 1024, height: 1024 };
  }
  p.terrains.forEach((t, i) => {
    t.ground = { asset: p.assets.vectorSources[i]!.id, repeat: 4 };
    delete t.top;
  });
  return p;
}

describe('[P3B.surface.assets] schema 3.1 and terrain images', () => {
  it('keeps 3.0 byte-identical, round-trips 3.1 and refuses a mislabeled file', () => {
    const legacy = serializeProject(buildEmberfall());
    const read = parseProjectJson(legacy);
    if (!read.ok) throw Error(JSON.stringify(read.issues));
    expect(read.project.schemaMinor).toBe(0);
    expect(serializeProject(read.project)).toBe(legacy);
    const p = proof();
    const t = p.terrains[0]!;
    t.cliffTexture = { ...t.ground!, repeat: 2, scroll: { x: 0, y: -1 }, mapColor: '#bcaf99' };
    t.decor = { items: [{ frame: t.cliff!, weight: 1, scale: [0.9, 1.1] }], perCell: 3, onSlopes: false };
    const text = serializeProject(p);
    const result = parseProjectJson(text);
    if (!result.ok) throw Error(JSON.stringify(result.issues));
    expect(serializeProject(result.project)).toBe(text);
    p.schemaMinor = 0;
    expect(checkProject(p).map((i) => i.code)).toContain('terrain-version');
  });

  it('validates image references, decoration frames, repeat and color', () => {
    const p = proof();
    const t = p.terrains[0]!;
    t.ground!.asset = p.assets.audio[0]!.id;
    t.decor = { items: [{ frame: { ...t.cliff!, frame: 'missing' }, weight: 1 }], perCell: 1, onSlopes: false };
    expect(checkProject(p).map((i) => i.path)).toEqual(['terrains[0].ground.asset', 'terrains[0].decor.items[0].frame.frame']);
    expect(SurfaceTextureSchema.safeParse({ ...t.ground, repeat: 0 }).success).toBe(false);
    expect(SurfaceTextureSchema.safeParse({ ...t.ground, mapColor: 'red' }).success).toBe(false);
  });

  it('accepts square SVGs and only 512 or 1024 px square raster sources', () => {
    expect(surfaceSize('image/svg+xml', 128, 128)).toBe(1024);
    expect(surfaceSize('image/png', 512, 512)).toBe(512);
    expect(surfaceSize('image/webp', 1024, 1024)).toBe(1024);
    for (const mime of ['image/svg+xml', 'image/png', 'image/webp']) {
      expect(() => surfaceSize(mime, 512, 1024)).toThrow(/square/);
    }
    for (const mime of ['image/webp', 'image/png', 'image/jpeg']) {
      expect(() => surfaceSize(mime, 256, 256)).toThrow(/512 or 1024/);
    }
  });

  it('uses the average unless overridden and compensates for smaller tiles in a mixed array', () => {
    const asset = id('asset', 'meadow');
    const colors = new Map([[asset, averageColor(Uint8ClampedArray.of(255, 0, 12, 255, 0, 16, 4, 255))]]);
    const images = { pixels: new Uint8Array(), size: 1024, layers: new Map([[asset, 0]]), colors, tileScale: [0.5] };
    const surface = { asset, repeat: 4, scroll: { x: 1, y: -1 } };
    expect(mapColor(surface, images)).toBe('#800808');
    expect(mapColor({ ...surface, mapColor: '#112233' }, images)).toBe('#112233');
    expect(surfaceMaterial(surface, images, 3)).toEqual([3, 0.125, 1, -1]);
  });
});

describe('[P3B.surface.blend] world-space terrain', () => {
  it('keeps weights convex on seeded levels 0–3 and six terrains', () => {
    const p = proof();
    const map = p.maps[0]!;
    let seed = 205;
    const next = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0);
    for (let i = 0; i < map.layers.level.length; i++) {
      map.layers.level[i] = next() >>> 30;
      map.layers.terrain[i] = (next() >>> 16) % 6;
    }
    const rt = createRuntime(p, null, { seed: 1, clockMode: 'continuous' });
    try {
      const w = rt.view.world;
      let count = 0;
      for (let row = 0; row < w.height; row++) {
        for (const top of buildStrip(w, p, row).tops) {
          expect(top.blend!.length).toBe(top.heights.length);
          for (const { w1, w2 } of top.blend!) {
            const own = 1 - w1 - w2;
            if (!(Math.min(own, w1, w2) >= 0 && Math.abs(own + w1 + w2 - 1) < 1e-9)) throw Error('Invalid weights');
            count++;
          }
        }
      }
      expect(count).toBeGreaterThan(100000);
    } finally { rt.dispose(); }
  });

  it('agrees across every direction on flats and slopes, with hard cliffs and mixed-mode boundaries', () => {
    for (const mode of ['flat', 'slope', 'cliff', 'legacy']) {
      const p = proof();
      const map = p.maps[0]!;
      const center = map.width * 8 + 12;
      map.layers.terrain.fill(1);
      map.layers.terrain[center] = 0;
      map.layers.level.fill(mode === 'cliff' ? 2 : mode === 'slope' ? 1 : 0);
      map.layers.level[center] = 0;
      if (mode === 'legacy') {
        delete p.terrains[1]!.ground;
        p.terrains[1]!.top = p.terrains[1]!.cliff!;
      }
      const rt = createRuntime(p, null, { seed: 1, clockMode: 'continuous' });
      try {
        const w = rt.view.world;
        const topAt = (cell: number) => buildStrip(w, p, Math.floor(cell / w.width)).tops[cell % w.width]!;
        const top = topAt(center);
        const border = (mesh: TopMesh, d: HexDir) => {
          const a = mesh.outline[edgeCornerA(d)]!, b = mesh.outline[edgeCornerB(d)]!;
          const x = (mesh.local[2 * a]! + mesh.local[2 * b]!) / 2;
          const y = (mesh.local[2 * a + 1]! + mesh.local[2 * b + 1]!) / 2;
          return [w.centerX(mesh.cell) + x, w.centerY(mesh.cell) + y];
        };
        for (const d of [1, 2, 3, 4, 5, 6] as const) {
          const adjacent = topAt(w.neighbor(center, d));
          const other = border(adjacent, ((d + 2) % 6 + 1) as HexDir);
          border(top, d).forEach((value, axis) => expect(value).toBeCloseTo(other[axis]!, 6));
          if (mode === 'cliff' || mode === 'legacy') {
            expect(top.blend!.every((v) => v.w1 + v.w2 === 0)).toBe(true);
          } else {
            const v = top.blend![top.outline[edgeCornerA(d)]!]!;
            expect(v.w1 + v.w2).toBeCloseTo(2 / 3);
            const far = adjacent.blend![adjacent.outline[edgeCornerB(((d + 2) % 6 + 1) as HexDir)]!]!;
            expect((far.first === 0 ? far.w1 : 0) + (far.second === 0 ? far.w2 : 0)).toBeCloseTo(1 / 3);
          }
        }
        if (mode === 'cliff') {
          const layers = new Map(p.terrains.map((t, i) => [t.ground!.asset, i]));
          const images = { pixels: new Uint8Array(), layers, size: 1, colors: new Map(), tileScale: p.terrains.map(() => 1) };
          p.terrains[1]!.cliffTexture = { ...p.terrains[1]!.ground!, repeat: 2 };
          const face = buildStrip(w, p, 7).faces[0]!;
          const mesh = surfaceMesh({ row: 7, tops: [], faces: [face] }, p, w, images, map.terrainPalette);
          expect(mesh.materials[0].slice(0, 4)).toEqual([5, 0.5, 0, 0]);
          expect(mesh.coords).toEqual([face.alongA, -face.topA, face.alongB, -face.topB,
            face.alongB, -face.bottomB, face.alongA, -face.bottomA]);
        }
      } finally { rt.dispose(); }
    }
  });
});
