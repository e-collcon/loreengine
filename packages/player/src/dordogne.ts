/** V02-01 proof. Keep the checked-in v0.1 project and its atlas unchanged. */
import { dordogneArt, id } from '@loreengine/fixtures';
import { SCHEMA_MINOR, checkProject, sha256HexSync } from '@loreengine/schema';
import type { Project } from '@loreengine/schema';

export async function useDordogne(project: Project, blobs: Map<string, { bytes: Uint8Array; mime: string }>) {
  project.name = 'Dordogne terrain proof';
  project.schemaMinor = SCHEMA_MINOR;
  const { sources } = await dordogneArt();
  for (const [name, url] of Object.entries(sources)) {
    const response = await fetch(url);
    if (!response.ok) throw new Error('Could not load ' + name);
    const bytes = new Uint8Array(await response.arrayBuffer());
    const blobId = sha256HexSync(bytes);
    const raster = name === 'grass' || name === 'limestone';
    const size = raster ? 512 : 1024;
    const mime = raster ? 'image/png' : 'image/svg+xml';
    blobs.set(blobId, { bytes, mime });
    project.assets[raster ? 'images' : 'vectorSources'].push({
      id: id('asset', name), name, ref: { blobId, mime, byteSize: bytes.length, width: size, height: size },
    });
  }
  // Reuse the plateau and step geometry. Only change surface art on this copy.
  for (const terrain of project.terrains) {
    const name = terrain.name === 'grass' ? 'grass' : terrain.name === 'dirt' ? 'meadow' : 'woods';
    terrain.ground = { asset: id('asset', name), repeat: 4 };
    terrain.cliffTexture = { asset: id('asset', 'limestone'), repeat: 2 };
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
