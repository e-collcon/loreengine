/** Isolated r01 sample, not an asset importer. Temporary GPU staging only.
 * No source sheet, profile metadata or URL is written to a project. */
import { id } from '@loreengine/fixtures';
import type { RimRules } from '@loreengine/render';

export async function calibration(params: URLSearchParams): Promise<NonNullable<RimRules['trial']>> {
  const masks = new Uint8Array(1024 * 768);
  const put = async (path: string, x: number, y: number, width: number, height: number) => {
    const response = await fetch('/calibration/exports/' + path + '.png');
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
      masks[(y + Math.floor(i / width)) * 1024 + x + i % width] = v;
    }
  };
  await Promise.all([
    put('fx/foam', 0, 0, 1024, 256), put('fx/ripple', 0, 256, 512, 512),
    put('fx/current', 512, 256, 256, 256), put('fx/waves', 768, 256, 256, 256),
    put('rim/ground_over_cliff', 512, 512, 256, 64), put('rim/cliff_over_ground', 512, 576, 256, 64),
    put('shore/rocky', 512, 640, 256, 64),
  ]);
  const profile = params.get('water');
  const water = id('asset', profile === 'river' || profile === 'ocean' ? profile : 'shallows');
  return {
    masks, water,
    motion: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : profile === 'river' ? 2 : profile === 'ocean' ? 3 : 1,
    rockyBank: bank => bank === id('asset', 'scree') ? true : undefined,
    shoreOverride: () => params.has('noWash') ? false : undefined,
  };
}
