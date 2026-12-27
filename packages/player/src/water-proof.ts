/** Opt-in, non-exportable presentation fixture. Private input travels only
 * through the local proof harness. Never load paths from URL parameters. */
import { proofInput } from './proof-input.ts';
import { neighborIndex } from '@loreengine/hexmath';
import type { HexDir } from '@loreengine/hexmath';
import { id } from '@loreengine/fixtures';
import type { Bank, RimRules, Sheet, WaterProfile } from '@loreengine/render';
import { checkProject, sha256HexSync } from '@loreengine/schema';
import type { Project } from '@loreengine/schema';
import { loadCoverage, rims, single, ripple } from './calibration.ts';

export function waterKind(scene: string) {
  if (['lake', 'still'].includes(scene)) return 'shallows';
  return ['bend', 'turn', 'straight', 'merge', 'split'].includes(scene) ? 'river' : 'ocean';
}

const front: Sheet = {
  frame: [256, 96], grid: [8, 4], count: 32, keyMs: 125, loopMs: 4000, repeat: [true, false], extent: [3, 1.6],
};
const ocean = {
  breaker: ['shore/ocean-break', { ...front, gain: .93 }],
  lace: ['shore/ocean-foam', { ...front, gain: .94 }],
  wash: ['shore/ocean-wash', { ...front, gain: .68 }],
  swell: ['surface/ocean-wave', { ...single, frame: [512,512], extent: [6,4], velocity: [0,-1], gain: .76 }],
  drift: ['surface/ocean-current', { ...single, velocity: [1,0], gain: .38, phaseMs: 375 }],
  ...rims,
} satisfies Parameters<typeof loadCoverage>[0];

export async function waterProof(project: Project, blobs: Map<string, { bytes: Uint8Array; mime: string }>,
  params: URLSearchParams, rules: RimRules) {
  const scene = params.get('coast') ?? 'open';
  const construction = scene === 'courses';
  const cliff = scene === 'foot';
  const lake = waterKind(scene) === 'shallows';
  const river = waterKind(scene) === 'river';
  const freshWater = river || lake;
  const reaches = river ? proofReaches(scene, project.maps[0]!.width, project.maps[0]!.height) : [];
  const map = project.maps[0]!;
  const water = project.terrains.find(t => t.name === 'water')!.ground!.asset;
  const wet = new Set(reaches.flatMap(path => path.cells));
  const banks = new Map<string, Bank>([[id('asset', 'grass'), 'vegetation'], [id('asset', 'limestone'), 'rock']]);
  const bind = async (terrain: string, name: string, bank: Bank, face = false) => {
    const response = await proofInput('/calibration/bank/' + name + '.png');
    if (!response.ok) throw Error('Missing proof ground');
    const bytes = new Uint8Array(await response.arrayBuffer());
    const blobId = sha256HexSync(bytes), mime = 'image/png';
    const asset = id('asset', name);
    blobs.set(blobId, { bytes, mime });
    project.assets.images.push({ id: asset, name, ref: { blobId, mime, byteSize: bytes.length, width: 512, height: 512 } });
    project.terrains.find(t => t.name === terrain)![face ? 'cliffTexture' : 'ground'] = { asset, repeat: face ? 2 : 4 };
    banks.set(asset, bank);
  };
  const palette = (name: string) => map.terrainPalette.indexOf(id('terrain', name));
  // Substitute within the existing palette. No new traversal surfaces.
  for (const t of project.terrains) {
    if (t.name === 'rock') t.ground = { asset: id('asset', 'limestone'), repeat: 4 };
    if (t.name === 'water') delete t.ground!.scroll;
    if (t.name === 'dirt' || t.name === 'lava') t.ground = { asset: id('asset', 'grass'), repeat: 4 };
  }
  if (construction) {
    await bind('grass', 'boards-plus', 'wall');
    await bind('dirt', 'boards-minus', 'wall');
    await bind('stone', 'paving-plus', 'wall');
    await bind('rock', 'paving-minus', 'wall');
  } else if (!freshWater) {
    await bind('dirt', 'sand', 'sand');
    await bind('stone', 'quay', 'wall');
    if (cliff) await bind('grass', 'earth', 'earth', true);
  }
  // The foot study uses the existing plateau. Other scenes use the flats.
  // Change only a disposable copy. ON/OFF always share the same map bytes.
  for (let y = -7; y <= 7; y++) for (let x = -8; x <= 8; x++) {
    const cell = ((cliff ? 13 : 22) + y) * map.width + 24 + x;
    let name = 'water';
    if (construction && Math.abs(y) > 0) name = y < 0 ? (x < 0 ? 'grass' : 'dirt') : (x < 0 ? 'stone' : 'rock');
    if (cliff && map.layers.level[cell]) name = x < 0 ? 'rock' : 'grass';
    if (lake && (Math.hypot(x, y * 1.15) > 4 || (x === 1 && Math.abs(y) <= 1))) name = 'grass';
    if (river && !wet.has(cell)) name = 'grass';
    if (scene === 'point' && y <= Math.min(1 - Math.abs(x), 0)) name = 'dirt';
    if (scene === 'cove' && (Math.abs(x) > 2 + y * .4 || y <= -3)) name = 'dirt';
    if (scene === 'banks' && y <= -1) name = x < -2 ? 'rock' : x < 0 ? 'grass' : x < 3 ? 'stone' : 'dirt';
    if (scene === 'channel' && Math.abs(y) > (x > 1 ? 1 : 0)) name = 'dirt';
    map.layers.terrain[cell] = palette(name);
  }
  if (construction) rules.material = () => 'hard_edge';
  const issues = checkProject(project);
  if (issues.length) throw Error(JSON.stringify(issues));
  if (params.has('off') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const profile: WaterProfile = {
    water, map: map.id, shoreRepeat: freshWater ? 2 : 3, swell: freshWater ? [-1, 0] : [.32, -1],
    flow: river ? { reaches, repeat: current.extent[0] } : undefined,
    defaultBank: bank => banks.get(bank),
    override: (liquid, bank) => liquid === water && (params.has('noWash') || (params.has('disableSand') && bank === id('asset','sand'))) ? 'off' : undefined,
  };
  try {
    const atlas = await loadCoverage(freshWater ? fresh(scene) : ocean);
    rules.trial = { atlas, profile, water };
  } catch (error) {
    console.warn('Calibration unavailable, using the original surfaces', error);
  }
}

const margin: Sheet = { ...front, frame: [256,64], extent: [2,.55] };
const current: Sheet = { ...single, extent: [4,2], velocity: [1,0], gain: .86 };
const fresh = (scene: string) => ({
  margin: ['shore/fresh-wave', { ...margin, gain: .87 }],
  lace: ['shore/fresh-foam', { ...margin, gain: scene === 'still' ? .4 : .81 }],
  ...rims,
  ...(scene === 'lake' ? {
    swell: ['surface/fresh-wave', { ...single, extent: [3,2], velocity: [0,.5], gain: .65 }],
  } : {}),
  ...(scene === 'lake' || scene === 'still' ? {
    ripples: ['surface/ripple', ripple],
  } : {
    stream: ['surface/fresh-current', current],
  }),
} satisfies Parameters<typeof loadCoverage>[0]);

function proofReaches(scene: string, width: number, height: number) {
  const reach = (start: number, directions: HexDir[], end = false) => {
    const cells = [start];
    for (const d of directions) cells.push(neighborIndex(cells[cells.length - 1]!, d, width, height));
    return { cells, anchor: end ? 'end' as const : 'start' as const };
  };
  const junction = 22 * width + 24;
  const branch = (d: HexDir, end: boolean) => {
    const path = reach(junction, Array<HexDir>(7).fill(d), end);
    if (end) path.cells.reverse();
    return path;
  };
  if (scene === 'merge') return [branch(3,true), branch(5,true), branch(1,false)];
  if (scene === 'split') return [branch(4,true), branch(2,false), branch(6,false)];
  if (scene === 'straight') return [reach(junction - 7, Array<HexDir>(14).fill(1))];
  if (scene === 'turn') return [reach(junction - 7, [1,1,1,1,1,1,1,3,3,3,3,3])];
  return [reach(junction - 6 - width, [1,1,6,6,1,1,2,2,2,1,1,6,6,1,1])];
}
