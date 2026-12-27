/** Private proof adapters. Only the isolated browser harness serves these URLs. */
import { proofInput } from './proof-input.ts';
import { id } from '@loreengine/fixtures';
import { dimensions, layout } from '@loreengine/render';
import type { Sheet, RimRules } from '@loreengine/render';

type Sources = Record<string, [string, Sheet]>;
export async function loadCoverage(sources: Sources) {
  const atlas = layout(Object.fromEntries(Object.entries(sources).map(([k, [, sheet]]) => [k, sheet])));
  for (const [key, [path, sheet]] of Object.entries(sources)) {
    const [x, y] = atlas.layers[key]!.origin;
    const [width, height] = dimensions(sheet);
    const response = await proofInput('/calibration/exports/' + path + '.png');
    if (!response.ok) throw new Error(path);
    const bitmap = await createImageBitmap(await response.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;
    try {
      if (bitmap.width !== width || bitmap.height !== height) throw new Error(path + ' dimensions');
      ctx.drawImage(bitmap, 0, 0);
    } finally { bitmap.close(); }
    const pixels = ctx.getImageData(0, 0, width, height).data;
    for (let i = 0; i < width * height; i++) {
      const v = pixels[i * 4]!;
      if (pixels[i * 4 + 1] !== v || pixels[i * 4 + 2] !== v || pixels[i * 4 + 3] !== 255) throw new Error(path + ' coverage');
      atlas.pixels[(y + Math.floor(i / width)) * atlas.width + x + i % width] = v;
    }
  }
  return atlas;
}

export const ripple: Sheet = {
  frame: [128, 128], grid: [4, 4], count: 16, keyMs: 250, loopMs: 4000, repeat: [true, true], extent: [2, 2], gain: .46,
};
export const single: Sheet = {
  frame: [256, 256], grid: [1, 1], count: 1, keyMs: 4000, loopMs: 4000, repeat: [true, true], extent: [4, 4],
};
const strip: Sheet = { ...single, frame: [256, 64], extent: [2, 1], repeat: [true, false] };
export const rims: Sources = {
  down: ['rim/ground_over_cliff', strip], up: ['rim/cliff_over_ground', strip],
};
export async function calibration(params: URLSearchParams): Promise<NonNullable<RimRules['trial']>> {
  const atlas = await loadCoverage({
    foam: ['fx/foam', { ...strip, grid: [4, 4], count: 16, keyMs: 250 }],
    ripple: ['fx/ripple', ripple],
    current: ['fx/current', { ...single, velocity: [1, 0], gain: .42 }],
    wave: ['fx/waves', { ...single, velocity: [0, -1], gain: .69 }],
    ...rims, rock: ['shore/rocky', strip],
  });
  const profile = params.get('water');
  const water = id('asset', profile === 'river' || profile === 'ocean' ? profile : 'shallows');
  return {
    atlas, water,
    surface: matchMedia('(prefers-reduced-motion: reduce)').matches ? undefined
      : profile === 'river' ? 'current' : profile === 'ocean' ? 'wave' : 'ripple',
    rockyBank: bank => bank === id('asset', 'scree') ? true : undefined,
    shoreOverride: () => params.has('noWash') ? false : undefined,
  };
}
