import { describe, expect, it } from 'vitest';
import { buildEmberfall } from '@loreengine/fixtures';
import { createRuntime } from '@loreengine/runtime';
import { HEX_DIRS, cornerOffsetX, cornerOffsetY, dirUnitX, dirUnitY, edgeCornerA, edgeCornerB } from '@loreengine/runtime/view';
import { chainU, cliffRimEdges, resolveRim, rimInset, rockyShore } from '../src/cliff-rim.ts';
import { surfaceMesh } from '../src/surface-mesh.ts';
import { buildStrip } from '../src/terrain.ts';

describe('[P3B.cliff-rim] limestone on the upper surface', () => {
  it('uses exact pair before upper material default, including explicit and missing hard edges', () => {
    const rules = {
      pair: (g: string, c: string) => c !== 'rock' ? undefined :
        g === 'plains' ? 'ground_over_cliff' as const : g === 'brick' ? 'hard_edge' as const : undefined,
      material: (g: string) => g === 'plains' ? 'ground_over_cliff' as const :
        g === 'sand' || g === 'brick' ? 'cliff_over_ground' as const : undefined,
    };
    expect(resolveRim('plains', 'rock', rules)).toBe('ground_over_cliff');
    expect(resolveRim('brick', 'rock', rules)).toBe('hard_edge');
    expect(resolveRim('sand', 'rock', rules)).toBe('cliff_over_ground');
    expect(resolveRim('plains', 'wall', rules)).toBe('ground_over_cliff');
    expect(resolveRim('unlisted', 'rock', rules)).toBe('hard_edge');
    expect(resolveRim(undefined, 'rock', rules)).toBe('hard_edge');
    expect(resolveRim('plains', 'rock')).toBe('hard_edge');
  });

  it('keeps an explicit shore off even when the bank defaults to a wash', () => {
    const sample = {
      masks: new Uint8Array(), water: 'ocean', motion: 3 as const,
      rockyBank: (bank: string) => bank === 'scree' ? true : undefined,
      shoreOverride: (water: string) => water === 'still' ? false : undefined,
    };
    expect(rockyShore('ocean', 'scree', sample)).toBe(true);
    expect(rockyShore('still', 'scree', sample)).toBe(false);
    expect(rockyShore('ocean', 'unknown', sample)).toBe(false);
  });

  it('keeps the two-unit repeat phase through all six corners of a unit hex', () => {
    for (const d of HEX_DIRS) {
      const a = edgeCornerA(d), b = edgeCornerB(d);
      const next = HEX_DIRS.find(n => edgeCornerA(n) === b)!;
      const u = chainU([d], cornerOffsetX(b, 1), cornerOffsetY(b, 1));
      const v = chainU([next], cornerOffsetX(b, 1), cornerOffsetY(b, 1));
      expect(u).toBeCloseTo(a + 1);
      expect((u - v) / 2).toBeCloseTo(Math.round((u - v) / 2));
      expect(chainU([d], dirUnitX(d) * Math.sqrt(3)/2, dirUnitY(d) * Math.sqrt(3)/2)).toBeCloseTo(a + 0.5);
    }
  });

  it('keeps one continuous inset along all six edges and through their shared corners', () => {
    for (const d of HEX_DIRS) {
      const a = edgeCornerA(d), b = edgeCornerB(d);
      for (const t of [0, 0.125, 0.5, 0.875, 1]) {
        const x = (1 - t) * cornerOffsetX(a, 1) + t * cornerOffsetX(b, 1);
        const y = (1 - t) * cornerOffsetY(a, 1) + t * cornerOffsetY(b, 1);
        expect(rimInset([d], x, y)).toBeCloseTo(0);
        expect(rimInset(HEX_DIRS, x, y)).toBeCloseTo(0);
      }
      // A point on the bisector gets one distance, never stacked contributions.
      const x = 0.92 * cornerOffsetX(a, 1), y = 0.92 * cornerOffsetY(a, 1);
      expect(rimInset(HEX_DIRS, x, y)).toBeCloseTo(rimInset([d], x, y));
      expect(rimInset([d], 0.6 * dirUnitX(d), 0.6 * dirUnitY(d))).toBeGreaterThan(0.14);
    }
  });

  it('matches the two upper cells at a reentrant corner across the strip boundary', () => {
    // The east and north-east cells meet above their common lower neighbor.
    const a = Math.sqrt(3) / 2;
    for (const t of [0, 0.02, 0.07, 0.12]) {
      const x = a + t * a, y = -0.5 - t * 0.5;
      const east = rimInset([4], x - 2 * a, y);
      const northEast = rimInset([5], x - a, y + 1.5);
      expect(east).toBeCloseTo(t);
      expect(northEast).toBeCloseTo(east);
    }
  });

  it('restricts the rim to high, flat textured tops without changing triangles or top weights', () => {
    const p = buildEmberfall();
    p.schemaMinor = 1;
    const map = p.maps[0]!;
    const row = 8, col = 12, cell = row * map.width + col;
    map.layers.level.fill(0);
    map.layers.level[cell] = 2;
    map.layers.level[cell + 1] = 2; // flat, different ground
    map.layers.level[cell - 1] = 1; // slope
    map.layers.terrain.fill(0);
    map.layers.terrain[cell + 1] = 1;
    const sources = p.assets.vectorSources.slice(0, 3);
    for (const a of sources) a.ref = { ...a.ref, width: 1024, height: 1024 };
    const ids = sources.map((a) => a.id);
    const images = { pixels: new Uint8Array(), size: 1, layers: new Map(ids.map((id, i) => [id, i])),
      colors: new Map(), tileScale: [1, 1, 1] };
    p.terrains[0]!.ground = { asset: ids[0]!, repeat: 4 };
    p.terrains[1]!.ground = { asset: ids[1]!, repeat: 4 };
    const rt = createRuntime(p, null, { seed: 1, clockMode: 'continuous' });
    try {
      const w = rt.view.world;
      const strip = buildStrip(w, p, row);
      const top = strip.tops[col]!;
      expect(cliffRimEdges(w, cell)).toEqual([2, 3, 5, 6]);
      expect(cliffRimEdges(w, w.neighbor(cell, 5))).toEqual([]);
      const limestone = { material: () => 'cliff_over_ground' as const };
      const build = () => surfaceMesh({ row, tops: [top], faces: [] }, p, w, images, map.terrainPalette, limestone);
      const original = build();
      const insets = (mesh: typeof original) => mesh.colors.filter((_, i) => i % 4 === 3);
      expect(insets(original).every((v) => v === 1)).toBe(true);
      p.terrains[0]!.cliffTexture = { asset: ids[2]!, repeat: 2 };
      const rim = build();
      for (const key of ['positions', 'indices', 'coords', 'weights', 'materials'] as const) {
        expect(rim[key]).toEqual(original[key]);
      }
      expect(rim.weights.some((v) => v > 0 && v < 1)).toBe(true);
      const dist = insets(rim);
      expect(Math.min(...dist)).toBeCloseTo(0);
      expect(top.rise.length).toBeGreaterThan(0);
      for (const v of rim.indices.slice(top.flat.length)) expect(dist[v]).toBe(1);
      const faces = surfaceMesh({ row, tops: [], faces: strip.faces }, p, w, images, map.terrainPalette, limestone);
      expect(faces.indices.length).toBeGreaterThan(0);
      expect(insets(faces).every((v) => v === 1)).toBe(true);
      const down = surfaceMesh(strip, p, w, images, map.terrainPalette,
        { ...limestone, pair: () => 'ground_over_cliff' });
      const hard = surfaceMesh(strip, p, w, images, map.terrainPalette);
      expect(insets(hard).every(d => d === 1)).toBe(true);
      for (const key of ['positions', 'indices', 'coords', 'weights', 'materials'] as const) {
        expect(down[key]).toEqual(hard[key]);
      }
      const offset = down.weights.length / 3 - 4 * strip.faces.length;
      const depths = insets(down);
      expect(depths.slice(0, offset).every(v => v === 1)).toBe(true);
      const roots = new Map<string, number[]>();
      let shared = 0;
      strip.faces.forEach((face, i) => {
        if (face.cell !== cell) return;
        const v = offset + 4 * i;
        const flat = Math.abs(face.topA - 2 * p.settings.levelHeight) < 1e-6;
        expect(depths[v]).toBe(flat ? 0 : 1);
        expect(depths[v + 3]).toBeCloseTo(flat ? (face.topA - face.bottomA) / p.settings.hexSize : 1);
        for (const j of [0, 1]) {
          const key = face.vertices.slice(2*j, 2*j + 2).join(',');
          const uv = down.rimCoords.slice(2*(v+j), 2*(v+j)+2);
          if (roots.has(key)) {
            shared++;
            expect(uv[0]).toBeCloseTo(roots.get(key)![0]!);
            expect(uv[1]).toBeCloseTo(roots.get(key)![1]!);
          }
          roots.set(key, uv);
        }
      });
      expect(shared).toBeGreaterThan(0);
      delete p.terrains[0]!.ground;
      expect(insets(build()).every((v) => v === 1)).toBe(true);
    } finally { rt.dispose(); }
  });
});
