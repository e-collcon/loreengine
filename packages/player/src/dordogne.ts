/** V02-01 proof. Keep the checked-in v0.1 project and its atlas unchanged. */
import { proofInput } from './proof-input.ts';
import { dordogneArt, id, placeholderAtlas } from '@loreengine/fixtures';
import { SCHEMA_MINOR, checkProject, sha256HexSync } from '@loreengine/schema';
import type { RimRules } from '@loreengine/render';
import type { Project } from '@loreengine/schema';

// Sample associations live in the proof only. The historic camera keeps its
// approved limestone treatment even if the grass calibration default changes.
export function proofRules(rim: string | null, historic = false): RimRules {
  const limestone = id('asset', 'limestone'), grass = id('asset', 'grass');
  return {
    material: ground => {
      if (ground === grass) return 'ground_over_cliff';
      if (['woods', 'meadow', 'sand'].some(name => id('asset', name) === ground)) return 'cliff_over_ground';
      return undefined;
    },
    pair: (ground, cliff) => {
      if (ground === id('asset', 'flagstone')) return 'hard_edge';
      if (cliff !== limestone) return undefined;
      if (rim === 'hard') return 'hard_edge';
      if (ground === grass && (historic || rim === 'rock')) return 'cliff_over_ground';
      return undefined;
    },
  };
}

export async function useDordogne(project: Project, blobs: Map<string, { bytes: Uint8Array; mime: string }>, whiteNoon?: URLSearchParams) {
  if (whiteNoon) project.id = id('project', 'white-noon');
  project.name = whiteNoon ? 'White Noon terrain proof' : 'Dordogne terrain proof';
  project.schemaMinor = SCHEMA_MINOR;
  const { sources, waters, tuft, oldRock } = await dordogneArt();
  const profile = whiteNoon?.get('water');
  const water = profile === 'river' || profile === 'ocean' ? profile : 'shallows';
  const probe = whiteNoon?.get('probe');
  const sample = probe === 'sand' || probe === 'flagstone' ? probe : 'grass';
  const art: Record<string, string> = whiteNoon ? { ...sources, [water]: waters[water] } : sources;
  const benchmark = whiteNoon?.has('benchmark');
  if (benchmark) Object.assign(art, waters, { oldRock });
  if (probe) {
    art[water] = '/calibration/exports/ground/pigment.png';
    if (sample !== 'grass') art[sample] = '/calibration/source/base/' + sample + '.png';
    if (probe === 'ocean') art['scree'] = '/calibration/source/base/scree.png';
  }
  for (const [name, url] of Object.entries(art)) {
    const response = await proofInput(url);
    if (!response.ok) throw new Error('Could not load ' + name);
    const bytes = new Uint8Array(await response.arrayBuffer());
    const blobId = sha256HexSync(bytes);
    const raster = name !== 'meadow' && name !== 'woods' && name !== 'oldRock';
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
    if (whiteNoon && terrain.name === 'stone') terrain.ground = { asset: id('asset', sample), repeat: 4 };
    if (probe === 'ocean' && terrain.name === 'dirt') terrain.ground = { asset: id('asset', 'scree'), repeat: 4 };
    if (whiteNoon && terrain.name === 'water') {
      // Preview flow through existing world-space scroll, never a simulation velocity.
      terrain.ground = { asset: id('asset', water), repeat: 4 };
      if (!probe && water === 'river') terrain.ground.scroll = { x: 0.25, y: 0 };
      delete terrain.cliffTexture;
    }
    if (coverage && terrain.name === 'grass') {
      terrain.decor = { items: [{ frame: { atlasId, frame: 'tuft-a' }, weight: 1 }], perCell: 1, onSlopes: false };
    }
    if (benchmark) {
      // Six distinct grounds and two cliffs. These associations are load samples.
      if (terrain.name === 'stone') terrain.ground = { asset: id('asset', 'woods'), repeat: 4 };
      if (terrain.name === 'lava') terrain.ground = { asset: id('asset', 'river'), repeat: 4, scroll: { x: 0.25, y: 0 } };
      if (terrain.name === 'rock') {
        terrain.ground = { asset: id('asset', 'ocean'), repeat: 4 };
        terrain.cliffTexture = { asset: id('asset', 'oldRock'), repeat: 2 };
      }
      if (terrain.decor) terrain.decor.perCell = 3;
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

export async function coastalPreview(project: Project, blobs: Map<string, { bytes: Uint8Array; mime: string }>, params: URLSearchParams) {
  const { waterProof, waterKind } = await import('./water-proof.ts');
  const settings = new URLSearchParams('grass=off&water=' + waterKind(params.get('coast') ?? ''));
  await useDordogne(project, blobs, settings);
  const rules = proofRules(null);
  await waterProof(project, blobs, params, rules);
  return rules;
}
