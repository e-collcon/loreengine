import { expect, it } from 'vitest';
import { buildEmberfall } from '@loreengine/fixtures';
import { createRuntime, emptyInput } from '@loreengine/runtime';
import { SOLID_FACTOR } from '@loreengine/runtime/view';
import { coverageRows } from '../src/coverage.ts';

it('keeps roots deterministic, in the inner hex, away from placements and independent of other cells', () => {
  const p = buildEmberfall(), map = p.maps[0]!;
  p.schemaMinor = 1;
  const terrain = p.terrains[0]!;
  terrain.decor = { perCell: 3, onSlopes: true, items: [{ frame: terrain.top!, weight: 1 }] };
  const rt = createRuntime(p, null, { seed: 1, clockMode: 'continuous' });
  try {
    const w = rt.view.world;
    const sample = () => coverageRows(p, w, map.id).flat();
    const roots = sample();
    expect(roots.length).toBeGreaterThan(100);
    expect(sample()).toEqual(roots);
    const cells = new Map<number, typeof roots>();
    for (const root of roots) {
      const { x, y } = root, cell = w.cellAt(x, y);
      const siblings = cells.get(cell) ?? [];
      expect(Math.hypot(x - w.centerX(cell), y - w.centerY(cell))).toBeLessThanOrEqual(p.settings.hexSize * SOLID_FACTOR);
      expect(siblings.every(r => Math.hypot(r.x - x, r.y - y) >= 0.3)).toBe(true);
      expect(map.placements.every(r => Math.hypot(r.x - x, r.y - y) >= 0.5)).toBe(true);
      siblings.push(root);
      cells.set(cell, siblings);
    }
    const point = roots[0]!;
    map.placements.push({ ...map.placements[0]!, x: point.x, y: point.y });
    const moved = sample();
    expect(moved).not.toContainEqual(point);
    expect(moved.filter(r => Math.abs(r.x - point.x) > 3)).toEqual(roots.filter(r => Math.abs(r.x - point.x) > 3));
    terrain.decor.perCell = 0;
    expect(sample()).toEqual([]);
  } finally { rt.dispose(); }
});

it('leaves traversal, sight, projectile casts, recordings and saves unchanged with coverage on', () => {
  const base = buildEmberfall();
  base.schemaMinor = 1;
  const painted = structuredClone(base);
  const grass = painted.terrains[0]!;
  grass.decor = { perCell: 3, onSlopes: false, items: [{ frame: grass.top!, weight: 1 }] };
  const opts = { seed: 27, clockMode: 'continuous' as const, record: true };
  const a = createRuntime(base, null, opts), b = createRuntime(painted, null, opts);
  try {
    const w = a.view.world, other = b.view.world;
    expect(coverageRows(painted, other, b.view.currentMapId).flat().length).toBeGreaterThan(0);
    const point = (cell: number) => ({ x: w.centerX(cell), y: w.centerY(cell), z: 0.5 });
    for (const cell of [4 * w.width + 20, 12 * w.width + 20, 19 * w.width + 4]) {
      for (let dir = 1; dir <= 6; dir++) {
        const to = w.neighbor(cell, dir);
        for (const mode of ['walk', 'swim', 'fly'] as const) {
          expect(other.connects(cell, to, mode)).toBe(w.connects(cell, to, mode));
        }
        for (const mode of ['sight', 'projectile'] as const) {
          const options = { mode, hitEntities: true };
          expect(b.view.castSegment(point(cell), point(to), options)).toEqual(a.view.castSegment(point(cell), point(to), options));
        }
      }
    }
    for (let i = 0; i < 180; i++) {
      const frame = emptyInput();
      frame.move.x = i < 90 ? 1 : -1;
      a.tick(frame);
      b.tick(frame);
    }
    expect(b.view.stateHash()).toBe(a.view.stateHash());
    expect(b.snapshot()).toEqual(a.snapshot());
    expect(b.recording()).toEqual(a.recording());
  } finally { a.dispose(); b.dispose(); }
});
