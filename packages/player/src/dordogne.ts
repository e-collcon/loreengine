/** V02-01 proof. Keep the checked-in v0.1 project and its atlas unchanged. */
import { dordogneArt, id, placeholderAtlas } from '@loreengine/fixtures';
import { SCHEMA_MINOR, checkProject, sha256HexSync } from '@loreengine/schema';
import type { RimRules } from '@loreengine/render';
import type { Project } from '@loreengine/schema';

// The archive suggests plains + limestone but does not specify a rim direction.
// Reuse E's approved limestone lip. Only the named sample pair can override it.
export function proofRules(rim: string | null): RimRules {
  const limestone = id('asset', 'limestone');
  return {
    material: asset => asset === limestone ? 'cliff_over_ground' : undefined,
    pair: (ground, cliff) => {
      if (ground !== id('asset', 'grass') || cliff !== limestone) return undefined;
      if (rim === 'grass') return 'ground_over_cliff';
      if (rim === 'hard') return 'hard_edge';
      return undefined;
    },
  };
}

export async function useDordogne(project: Project, blobs: Map<string, { bytes: Uint8Array; mime: string }>, whiteNoon?: URLSearchParams) {
  project.name = whiteNoon ? 'White Noon terrain proof' : 'Dordogne terrain proof';
  project.schemaMinor = SCHEMA_MINOR;
  const { sources, waters, tuft } = await dordogneArt();
  const profile = whiteNoon?.get('water');
  const water = profile === 'river' || profile === 'ocean' ? profile : 'shallows';
  const art = whiteNoon ? { ...sources, [water]: waters[water] } : sources;
  for (const [name, url] of Object.entries(art)) {
    const response = await fetch(url);
    if (!response.ok) throw new Error('Could not load ' + name);
    const bytes = new Uint8Array(await response.arrayBuffer());
    const blobId = sha256HexSync(bytes);
    const raster = name === 'grass' || name === 'limestone' || name === water;
    const size = raster ? 512 : 1024;
    const mime = raster ? 'image/png' : 'image/svg+xml';
    blobs.set(blobId, { bytes, mime });
    project.assets[raster ? 'images' : 'vectorSources'].push({
      id: id('asset', name), name, ref: { blobId, mime, byteSize: bytes.length, width: size, height: size },
    });
  }
  // Temporary calibration art from batch 1, including its authored SVG anchor.
  const coverage = whiteNoon && whiteNoon.get('grass') !== 'off';
  const atlasId = id('atlas', 'coverage');
  if (coverage) {
    const response = await fetch(tuft);
    if (!response.ok) throw new Error('Could not load grass tuft');
    const bytes = new Uint8Array(await response.arrayBuffer());
    const blobId = sha256HexSync(bytes), mime = 'image/svg+xml';
    const asset = id('asset', 'tuft-a');
    blobs.set(blobId, { bytes, mime });
    project.assets.vectorSources.push({ id: asset, name: 'tuft-a.svg', ref: { blobId, mime, byteSize: bytes.length, width: 32, height: 30 } });
    project.assets.atlases.push(placeholderAtlas(atlasId, ['tuft-a'], [asset]));
  }
  // Reuse the plateau and step geometry. Only change surface art on this copy.
  for (const terrain of project.terrains) {
    const name = terrain.name === 'grass' ? 'grass' : terrain.name === 'dirt' ? 'meadow' : 'woods';
    terrain.ground = { asset: id('asset', name), repeat: 4 };
    terrain.cliffTexture = { asset: id('asset', 'limestone'), repeat: 2 };
    if (whiteNoon && terrain.name === 'stone') terrain.ground = { asset: id('asset', 'grass'), repeat: 4 };
    if (whiteNoon && terrain.name === 'water') {
      // Preview flow through existing world-space scroll, never a simulation velocity.
      terrain.ground = { asset: id('asset', water), repeat: 4 };
      if (water === 'river') terrain.ground.scroll = { x: 0.25, y: 0 };
      delete terrain.cliffTexture;
    }
    if (coverage && terrain.name === 'grass') {
      terrain.decor = { items: [{ frame: { atlasId, frame: 'tuft-a' }, weight: 1 }], perCell: 1, onSlopes: false };
    }
    delete terrain.top;
  }
  // An irregular meadow adjoining both the slope and the flats exposes
  // three-way corners in the proof camera. Grass and dirt are both land.
  const map = project.maps[0]!;
  const grassIndex = map.terrainPalette.indexOf(id('terrain', 'grass'));
  const meadowIndex = map.terrainPalette.indexOf(id('terrain', 'dirt'));
  for (let row = 6; row <= 15; row++) {
    const edge = [15, 16, 16, 17, 17, 18, 18, 19, 21, 22][row - 6]!;
    for (let col = 12; col <= edge; col++) {
      const cell = row * map.width + col;
      if (map.layers.terrain[cell] === grassIndex) map.layers.terrain[cell] = meadowIndex;
    }
  }
  const issues = checkProject(project);
  if (issues.length) throw new Error(JSON.stringify(issues));
}
