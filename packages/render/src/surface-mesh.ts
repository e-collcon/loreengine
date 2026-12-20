/** CPU side of the terrain shader. Coordinates stay in world units until sampling. */
import type { Project, SurfaceTexture } from '@loreengine/schema';
import type { WorldView } from '@loreengine/runtime/view';
import { cliffRimEdges, rimInset } from './cliff-rim.ts';
import type { StripGeometry } from './terrain.ts';
import type { SurfaceImages } from './surfaces.ts';

export function surfaceMaterial(s: SurfaceTexture | undefined, images: SurfaceImages, palette: number): number[] {
  if (!s) return [-1, 1, 0, 0]; // neutral surface
  const layer = images.layers.get(s.asset);
  if (layer === undefined) throw new Error('Missing terrain texture ' + s.asset);
  return [layer * 4 + (palette & 3), images.tileScale[layer]! / s.repeat, s.scroll?.x ?? 0, s.scroll?.y ?? 0];
}

export function surfaceMesh(strip: StripGeometry, project: Readonly<Project>, world: WorldView, images: SurfaceImages, palette: readonly string[]) {
  const positions: number[] = [], coords: number[] = [], indices: number[] = [];
  const weights: number[] = [], colors: number[] = [];
  const materials: [number[], number[], number[]] = [[], [], []];
  const channels = project.terrains.map((t) => palette.indexOf(t.id));
  const ground = project.terrains.map((terrain, i) => surfaceMaterial(terrain.ground, images, channels[i]!));
  const cliff = project.terrains.map((terrain, i) => surfaceMaterial(terrain.cliffTexture, images, channels[i]!));
  const rimMaterials: number[] = [];
  const size = project.settings.hexSize;

  for (const top of strip.tops) {
    const own = world.terrain(top.cell);
    const terrain = project.terrains[own]!;
    const edges = terrain.ground && terrain.cliffTexture ? cliffRimEdges(world, top.cell) : [];
    const elevation = Math.fround(top.level * project.settings.levelHeight);
    const cx = world.centerX(top.cell), cy = world.centerY(top.cell);
    // Share vertices within each shade. Rises need distinct colors at the seam.
    const triangles = (list: Uint16Array, r: number, g: number, b: number) => {
      if (!list.length) return;
      const remap = new Int32Array(top.heights.length).fill(-1);
      for (const v of list) {
        if (remap[v] === -1) {
          remap[v] = positions.length / 2;
          positions.push(top.vertices[2 * v]!, top.vertices[2 * v + 1]!);
          coords.push(cx + top.local[2 * v]! * size, cy + top.local[2 * v + 1]! * size);
          const rim = edges.length && list === top.flat && top.heights[v] === elevation;
          colors.push(r, g, b, rim ? rimInset(edges, top.local[2 * v]!, top.local[2 * v + 1]!) : 1);
          rimMaterials.push(...cliff[own]!);
          const blend = top.blend?.[v];
          const first = blend && blend.first >= 0 ? blend.first : own;
          const second = blend && blend.second >= 0 ? blend.second : own;
          // Collapse repeated terrain ids before noise, or a field would fray into itself.
          let w1 = first === own ? 0 : blend!.w1;
          let w2 = second === own ? 0 : blend!.w2;
          if (first === second) { w1 += w2; w2 = 0; }
          weights.push(1 - w1 - w2, w1, w2);
          materials[0].push(...ground[own]!);
          materials[1].push(...ground[first]!);
          materials[2].push(...ground[second]!);
        }
        indices.push(remap[v]!);
      }
    };
    triangles(top.flat, 1, 1, 1);
    triangles(top.rise, 214 / 255, 210 / 255, 200 / 255);
  }
  for (const face of strip.faces) {
    const own = world.terrain(face.cell);
    const mat = cliff[own]!;
    const base = positions.length / 2;
    positions.push(...face.vertices);
    coords.push(face.alongA, -face.topA, face.alongB, -face.topB, face.alongB, -face.bottomB, face.alongA, -face.bottomA);
    const shade = (face.dir === 5 ? 208 : 144) / 255;
    for (let i = 0; i < 4; i++) {
      for (const channel of materials) channel.push(...mat);
      weights.push(1, 0, 0);
      colors.push(shade, shade, shade, 1);
      rimMaterials.push(...mat);
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  return { positions, coords, indices, weights, colors, materials, rimMaterials };
}
