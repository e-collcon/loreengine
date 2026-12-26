import { expect, it } from 'vitest';
import { buildEmberfall } from '@loreengine/fixtures';
import { createRuntime } from '@loreengine/runtime';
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
