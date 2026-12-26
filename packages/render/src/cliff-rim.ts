/** Phase 3B, §6.6a. Use one overlap at the high rim of a textured cliff.
 * Coordinates are relative to the cell center, in hex radii, before projection.
 */
import { HEX_DIRS, dirUnitX, dirUnitY, edgeCornerA } from '@loreengine/runtime/view';
import type { HexDir, WorldView } from '@loreengine/runtime/view';

// Render-time lookups only. Projects do not store proof rules or mask metadata.
export type Rim = 'ground_over_cliff' | 'cliff_over_ground' | 'hard_edge';
export interface RimRules {
  pair?: (ground: string, cliff: string) => Rim | undefined;
  material?: (ground: string) => Rim | undefined;
  /** Ephemeral calibration data for the proof. Never part of a project. */
  trial?: {
    atlas: import('./water-sampling.ts').CoverageAtlas;
    water: string;
    profile?: import('./water-field.ts').WaterProfile;
    /** A single world-space layer for the original calibration. */
    surface?: string;
    rockyBank?: (bank: string) => boolean | undefined;
    shoreOverride?: (water: string, bank: string) => boolean | undefined;
  };
}

export function resolveRim(ground?: string, cliff?: string, rules?: RimRules): Rim {
  if (!ground || !cliff) return 'hard_edge';
  return rules?.pair?.(ground, cliff) ?? rules?.material?.(ground) ?? 'hard_edge';
}

// Only the rocky sample is bound in this trial. Explicit false suppresses it.
export function rockyShore(water: string, bank: string, trial: Pick<NonNullable<RimRules['trial']>, 'rockyBank' | 'shoreOverride'>): boolean {
  return trial.shoreOverride?.(water, bank) ?? trial.rockyBank?.(bank) ?? false;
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

/** r01 repeats every two world units and the sample uses unit hexes.
 * Shared corners keep their parity across the three incident cells. Walking
 * a clockwise contour toggles parity every edge, including across strips.
 * Keep the coordinate unwrapped near a cell's first edge for interpolation. */
export function chainU(edges: readonly HexDir[], x: number, y: number): number {
  let nearest = Infinity, u = 0;
  for (const d of edges) {
    const nx = dirUnitX(d), ny = dirUnitY(d);
    const along = y * nx - x * ny;
    const distance = Math.hypot(APOTHEM - x * nx - y * ny, Math.max(0, Math.abs(along) - 0.5));
    if (distance >= nearest) continue;
    nearest = distance;
    const offset = (edgeCornerA(d) - edgeCornerA(edges[0]!) + 9) % 6 - 3;
    u = edgeCornerA(edges[0]!) + offset + Math.min(1, Math.max(0, along + 0.5));
  }
  return u;
}
