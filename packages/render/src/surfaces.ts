/** D205, §§6.6a–6.7. Whole surface images never enter the sprite atlas. */
import type { AssetRef, Project, SurfaceTexture } from '@loreengine/schema';
import { svgSize } from './bake.ts';

export interface SurfaceImages {
  pixels: Uint8Array;
  size: number;
  tileScale: number[];
  layers: Map<string, number>;
  colors: Map<string, string>;
}

export function surfaceSize(mime: string, width: number, height: number): number {
  if (width === height && width > 0) {
    if (mime === 'image/svg+xml') return 1024;
    if ((mime === 'image/png' || mime === 'image/webp') && (width === 512 || width === 1024)) return width;
  }
  throw new Error('Terrain requires a square SVG or a square 512 or 1024 px PNG or WebP.');
}

export function averageColor(rgba: Uint8ClampedArray): string {
  let r = 0, g = 0, b = 0;
  for (let i = 0; i < rgba.length; i += 4) {
    r += rgba[i]!;
    g += rgba[i + 1]!;
    b += rgba[i + 2]!;
  }
  return '#' + [r, g, b].map((sum) => Math.round(sum * 4 / rgba.length).toString(16).padStart(2, '0')).join('');
}

async function decode(ref: AssetRef, bytes: Uint8Array): Promise<HTMLCanvasElement> {
  const image = new Image();
  const url = URL.createObjectURL(new Blob([bytes.slice()], { type: ref.mime }));
  try {
    image.src = url;
    await image.decode();
    const { width, height } = ref.mime === 'image/svg+xml'
      ? svgSize(new TextDecoder().decode(bytes))
      : { width: image.naturalWidth, height: image.naturalHeight };
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = surfaceSize(ref.mime, width, height);
    canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Keep the derived color beside the uploaded image, leaving the authored project untouched. */
export function mapColor(surface: SurfaceTexture, images: SurfaceImages): string {
  return surface.mapColor ?? images.colors.get(surface.asset)!;
}

export async function loadSurfaces(
  project: Readonly<Project>, resolve: (ref: AssetRef) => Promise<Uint8Array | null>,
): Promise<SurfaceImages | null> {
  const layers = new Map<string, number>();
  let neutral = false;
  for (const terrain of project.terrains) {
    if (!terrain.top && !terrain.ground) neutral = true;
    for (const s of [terrain.ground, terrain.cliffTexture]) {
      if (s && !layers.has(s.asset)) layers.set(s.asset, layers.size);
    }
  }
  if (!layers.size && !neutral) return null;
  if (layers.size > 16) throw new Error('Use at most 16 distinct ground and cliff textures.');
  const refs = [...project.assets.vectorSources, ...project.assets.images];
  const colors = new Map<string, string>();
  const sources: HTMLCanvasElement[] = [];
  for (const id of layers.keys()) {
    const asset = refs.find((item) => item.id === id);
    const bytes = asset && await resolve(asset.ref);
    if (!asset || !bytes) throw new Error('Missing terrain texture ' + id);
    const canvas = await decode(asset.ref, bytes);
    sources.push(canvas);
    colors.set(id, averageColor(canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data));
  }
  // WebGL array layers must have the same dimensions. Preserve each native
  // raster when mixing 512 and 1024 by repeating a smaller tile four times.
  const size = Math.max(1, ...sources.map((source) => source.width));
  const stride = size * size * 4;
  const pixels = new Uint8Array(stride * Math.max(1, layers.size));
  sources.forEach((source, index) => {
    const w = source.width;
    const rgba = source.getContext('2d')!.getImageData(0, 0, w, w).data;
    if (w === size) pixels.set(rgba, index * stride);
    else {
      for (let y = 0; y < size; y++) {
        const start = (y % w) * w * 4;
        const line = rgba.subarray(start, start + w * 4);
        for (let x = 0; x < size; x += w) pixels.set(line, index * stride + (y * size + x) * 4);
      }
    }
  });
  return { pixels, size, layers, colors, tileScale: sources.map((s) => s.width / size) };
}
