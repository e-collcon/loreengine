/** Phase 3B, §6.6a. Use one overlap at the high rim of a textured cliff.
 * Coordinates are relative to the cell center, in hex radii, before projection.
 */
import { HEX_DIRS, dirUnitX, dirUnitY } from '@loreengine/runtime/view';
import type { HexDir, WorldView } from '@loreengine/runtime/view';

// Render-time lookups only. Projects do not store proof rules or mask metadata.
export type Rim = 'ground_over_cliff' | 'cliff_over_ground' | 'hard_edge';
export interface RimRules {
  pair?: (ground: string, cliff: string) => Rim | undefined;
  material?: (asset: string) => Rim | undefined;
}

export function resolveRim(ground?: string, cliff?: string, rules?: RimRules): Rim {
  if (!ground || !cliff) return 'hard_edge';
  return rules?.pair?.(ground, cliff) ?? rules?.material?.(cliff) ?? 'hard_edge';
}

const APOTHEM = Math.sqrt(3) / 2;

export function cliffRimEdges(world: WorldView, cell: number): HexDir[] {
  const level = world.level(cell);
  if (!level) return [];
  return HEX_DIRS.filter((d) => {
    const other = world.neighbor(cell, d);
    // A raised map boundary also has a face down to zero.
    return other < 0 || (world.level(other) < level && world.edgeType(cell, d) === 'cliff');
  });
}

/** Nearest edge wins once, even at a corner. The two triangles in a flat
 * corner already split on its bisector, so a single varying suffices.
 */
export function rimInset(edges: readonly HexDir[], x: number, y: number): number {
  let inset = 1;
  for (const d of edges) {
    const nx = dirUnitX(d), ny = dirUnitY(d);
    const depth = APOTHEM - (x * nx + y * ny);
    // Beyond a finite edge, measure to its endpoint instead of extending
    // the line across the next cell's bridge.
    const excess = Math.abs(x * ny - y * nx) - 0.5;
    inset = Math.min(inset, excess > 0 ? Math.hypot(depth, excess) : depth);
  }
  return Math.max(0, inset);
}
