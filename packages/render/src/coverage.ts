import { HEX_DIRS, SOLID_FACTOR } from '@loreengine/runtime/view';
import type { WorldView } from '@loreengine/runtime/view';
import type { FrameRef, Project } from '@loreengine/schema';

export interface Root {
  x: number;
  y: number;
  frame: FrameRef;
  scale: number;
  mirror: boolean;
  phase: number;
}

// A private stream per slot. No runtime RNG or ordering by viewport.
function stream(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function coverageRows(project: Readonly<Project>, world: WorldView, mapId: string): Root[][] {
  if (!project.terrains.some(t => t.decor)) return [];
  const map = project.maps.find(m => m.id === mapId)!;
  const rows: Root[][] = Array.from({ length: world.height }, () => []);
  let seed = 2166136261;
  for (const ch of mapId) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619);
  // The inscribed circle stays in the solid inner hex and leaves a half-gap
  // at the border so adjacent cells never need to consult each other's rolls.
  const apothem = project.settings.hexSize * Math.sqrt(3) / 2;
  const radius = Math.min(apothem * SOLID_FACTOR, apothem - 0.15);
  if (radius <= 0) return rows;
  let remaining = 32768;
  for (let cell = 0; cell < world.width * world.height && remaining; cell++) {
    const decor = project.terrains[world.terrain(cell)]!.decor;
    if (!decor?.perCell) continue;
    if (!decor.onSlopes && HEX_DIRS.some(d => world.neighbor(cell, d) >= 0 && world.edgeType(cell, d) === 'slope')) continue;
    const roots: Root[] = [];
    const weight = decor.items.reduce((sum, i) => sum + i.weight, 0);
    for (let slot = 0; slot < decor.perCell && remaining; slot++) {
      const roll = stream(seed ^ Math.imul(cell + 1, 0x9e3779b1) ^ Math.imul(slot + 1, 0x85ebca6b));
      if (roll() >= decor.perCell - slot) continue;
      let pick = roll() * weight;
      const item = decor.items.find(i => (pick -= i.weight) <= 0) ?? decor.items[0]!;
      const [lo, hi] = item.scale ?? [0.9, 1.1];
      for (let attempt = 0; attempt < 12; attempt++) {
        const angle = roll() * Math.PI * 2, distance = radius * Math.sqrt(roll());
        const x = world.centerX(cell) + distance * Math.cos(angle);
        const y = world.centerY(cell) + distance * Math.sin(angle);
        if (roots.some(r => Math.hypot(r.x - x, r.y - y) < 0.3)) continue;
        if (map.placements.some(p => Math.hypot(p.x - x, p.y - y) < 0.5)) continue;
        roots.push({ x, y, frame: item.frame, scale: lo + roll() * (hi - lo), mirror: roll() < 0.5, phase: roll() * 2 * Math.PI });
        remaining--;
        break;
      }
    }
    rows[Math.floor(cell / world.width)]!.push(...roots);
  }
  return rows;
}
