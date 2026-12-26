/** WebGL2 surface pass. One shader and one mip chain shared by all visible strips. */
import { BufferImageSource, GlProgram, Mesh, MeshGeometry, Shader, UniformGroup } from 'pixi.js';
import type { Project, ProjectSettings, SurfaceTexture } from '@loreengine/schema';
import type { WorldView } from '@loreengine/runtime/view';
import type { StripGeometry } from './terrain.ts';
import type { SurfaceImages } from './surfaces.ts';
import { mapColor } from './surfaces.ts';
import type { RimRules } from './cliff-rim.ts';
import { surfaceMesh } from './surface-mesh.ts';

const vertex = `#version 300 es
in vec2 aPosition, aUV, aRimUV, aStrip;
in vec3 aWeights;
in vec4 aShade, aRimMaterial;
in vec4 aMat0, aMat1, aMat2;
uniform mat3 uProjectionMatrix, uWorldTransformMatrix, uTransformMatrix;
uniform vec4 uColor, uWorldColorAlpha;
out vec2 vPoint, vRimUV, vStrip;
out vec3 vWeights;
out vec4 vTint;
out float vInset;
flat out vec4 vA, vB, vC, vRimMaterial;
void main() {
  vec3 pos = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix * vec3(aPosition, 1.);
  gl_Position = vec4(pos.xy, 0., 1.);
  vPoint = aUV;
  vRimUV = aRimUV;
  vStrip = aStrip;
  vWeights = aWeights;
  vTint = uWorldColorAlpha * uColor * vec4(aShade.rgb, 1.);
  vInset = aShade.w;
  vRimMaterial = aRimMaterial;
  vA = aMat0;
  vB = aMat1;
  vC = aMat2;
}`;

const fragment = `#version 300 es
precision highp float;
uniform highp sampler2DArray uTiles;
uniform sampler2D uNoise;
uniform float uSeconds, uStrength, uSoftness;
in vec2 vPoint, vRimUV, vStrip;
uniform sampler2D uProof;
uniform vec2 uTrial;
in vec3 vWeights;
in vec4 vTint;
in float vInset;
flat in vec4 vA, vB, vC, vRimMaterial;
out vec4 finalColor;
// Diagnostic R8 samples. Texel centers and LOD zero isolate frames without gutters.
float maskAt(vec2 origin, vec2 size, vec2 uv) {
  return textureLod(uProof, (origin + .5 + clamp(uv, 0., 1.) * (size - 1.)) / vec2(1024.,768.), 0.).r;
}
float frameAt(vec2 origin, vec2 size, vec2 uv, float frame) {
  vec2 cell = vec2(mod(frame, 4.), floor(mod(frame, 16.) / 4.));
  return maskAt(origin + size * cell, size, uv);
}
float loopAt(vec2 origin, vec2 size, vec2 uv) {
  float phase = fract(uSeconds * .25) * 16.;
  return mix(frameAt(origin, size, uv, floor(phase)), frameAt(origin, size, uv, floor(phase)+1.), fract(phase));
}
vec4 sampleTile(vec4 m) {
  if (m.x < 0.) return vec4(.5, .5, .5, 1.);
  vec2 uv = (vPoint - uSeconds * m.zw) * m.y;
  float layer = floor(m.x * .25);
  vec4 pigment = texture(uTiles, vec3(uv, layer));
  if (layer == uTrial.x && uTrial.y > 0.) {
    // Wrap before adding the world coordinate so each loop starts on
    // identical texel centers, even after long-running previews.
    float seconds = mod(uSeconds, 4.);
    float fx;
    if (uTrial.y == 1.) fx = .46 * loopAt(vec2(0.,256.), vec2(128.), fract(vPoint * .5));
    else if (uTrial.y == 2.) fx = .42 * maskAt(vec2(512.,256.), vec2(256.), fract((vPoint - vec2(seconds,0.)) * .25));
    else fx = .69 * maskAt(vec2(768.,256.), vec2(256.), fract((vPoint + vec2(0.,seconds)) * .25));
    pigment.rgb = mix(pigment.rgb, vec3(233.,251.,243.) / 255., fx);
  }
  return pigment;
}
void main() {
  vec3 w = vWeights;
  if (uStrength > 0. && max(w.x, max(w.y, w.z)) < 1.) {
    vec4 noise = texture(uNoise, vPoint / 8.) - .5;
    vec3 h = w + uStrength * vec3(noise[int(vA.x)&3], noise[int(vB.x)&3], noise[int(vC.x)&3]);
    // A zero-weight third cell must never bleed onto a shared edge.
    h = mix(vec3(-2.), h, greaterThan(w, vec3(0.)));
    float peak = max(h.x, max(h.y, h.z));
    vec3 adjusted = max(h - peak + max(uSoftness, .00001), 0.);
    w = adjusted / dot(adjusted, vec3(1.));
  }
  vec4 color = sampleTile(vA) * w.x;
  color += sampleTile(vB) * w.y + sampleTile(vC) * w.z;
  // Sample the cap and its feather in world space so both continue across
  // edges and row strips. Explicit gradients keep mip selection stable at the cut.
  vec2 dx = dFdx(vRimUV), dy = dFdy(vRimUV);
  // Inset is in hex radii. Even the softest edge ends inside the
  // half-bridge (0.2165 radii), leaving the flat inner hex untouched.
  if (vStrip.y > .5) {
    float kind = round(vStrip.y);
    float width = kind == 1. ? .32 : kind == 2. ? .14 : .26;
    if (vInset < width) {
      vec2 uv = vec2(fract(vStrip.x * .5), vInset / width);
      vec2 size = vec2(256.,64.);
      float cover = maskAt(vec2(512.,512. + 64. * (kind - 1.)), size, uv);
      if (kind == 3.) {
        if (uTrial.y > 0.) color.rgb = mix(color.rgb, vec3(233.,251.,243.)/255., .88 * cover * loopAt(vec2(0.), size, uv));
      } else {
        vec4 m = vRimMaterial;
        vec2 point = (vRimUV - uSeconds * m.zw) * m.y;
        vec4 donor = textureGrad(uTiles, vec3(point, floor(m.x * .25)), dx * m.y, dy * m.y);
        color = mix(color, donor, cover * (kind == 1. ? 1. : .85));
      }
    }
  } else if (vInset < .14) {
    float grain = textureGrad(uNoise, vRimUV / 6., dx / 6., dy / 6.).r;
    float reach = .035 + .065 * grain;
    float cover = 1. - smoothstep(reach - .035, reach + .04, vInset);
    vec4 m = vRimMaterial;
    vec2 uv = (vRimUV - uSeconds * m.zw) * m.y;
    vec4 overlap = textureGrad(uTiles, vec3(uv, floor(m.x * .25)), dx * m.y, dy * m.y);
    color = mix(color, overlap, .85 * cover);
  }
  finalColor = color * vTint;
}`;

function noiseSource(): BufferImageSource {
  const resource = new Uint8Array(64 * 64 * 4);
  let seed = 205;
  for (let i = 0; i < resource.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    resource[i] = seed >>> 24;
  }
  return new BufferImageSource({ resource, width: 64, height: 64, format: 'rgba8unorm',
    alphaMode: 'no-premultiply-alpha', addressMode: 'repeat', autoGenerateMipmaps: true });
}

export class SurfaceShader {
  private readonly proof?: BufferImageSource;
  private readonly tiles: BufferImageSource;
  private readonly noise = noiseSource();
  private readonly shader: Shader;
  private readonly params = new UniformGroup({
    uTrial: { value: new Float32Array([-1, 0]), type: 'vec2<f32>' },
    uSeconds: { value: 0, type: 'f32' },
    uStrength: { value: 0.35, type: 'f32' },
    uSoftness: { value: 0.25, type: 'f32' },
  });

  constructor(private readonly images: SurfaceImages, private readonly rules?: RimRules) {
    this.tiles = new BufferImageSource({
      resource: images.pixels, width: images.size, height: images.size, format: 'rgba8unorm',
      arrayLayerCount: Math.max(1, images.layers.size), viewDimension: '2d-array',
      addressMode: 'repeat', autoGenerateMipmaps: true, mipmapFilter: 'linear',
    });
    const trial = rules?.trial;
    if (trial) {
      this.proof = new BufferImageSource({
        resource: trial.masks, width: 1024, height: 768, format: 'r8unorm',
        alphaMode: 'no-premultiply-alpha', autoGenerateMipmaps: false, scaleMode: 'linear',
      });
      this.params.uniforms.uTrial.set([images.layers.get(trial.water) ?? -1, trial.motion]);
    }
    this.shader = new Shader({
      glProgram: GlProgram.from({ name: 'terrain', vertex, fragment }),
      resources: { uTiles: this.tiles, uNoise: this.noise, uProof: this.proof ?? this.noise, params: this.params },
    });
  }

  get layerCount(): number { return this.images.layers.size; }

  groundColor(surface: SurfaceTexture): string {
    return mapColor(surface, this.images);
  }

  update(seconds: number, blend: ProjectSettings['terrainBlend']): void {
    this.params.uniforms.uSeconds = seconds;
    this.params.uniforms.uStrength = blend?.noise ?? 0.35;
    this.params.uniforms.uSoftness = blend?.softness ?? 0.25;
  }

  mesh(strip: StripGeometry, project: Readonly<Project>, world: WorldView, mapId: string) {
    const map = project.maps.find((m) => m.id === mapId)!;
    const data = surfaceMesh(strip, project, world, this.images, map.terrainPalette, this.rules);
    const geometry = new MeshGeometry({
      positions: new Float32Array(data.positions), uvs: new Float32Array(data.coords),
      indices: new Uint32Array(data.indices),
    });
    geometry.addAttribute('aWeights', { buffer: new Float32Array(data.weights), format: 'float32x3' });
    geometry.addAttribute('aShade', { buffer: new Float32Array(data.colors), format: 'float32x4' });
    geometry.addAttribute('aStrip', { buffer: new Float32Array(data.strips), format: 'float32x2' });
    geometry.addAttribute('aRimUV', { buffer: new Float32Array(data.rimCoords), format: 'float32x2' });
    geometry.addAttribute('aRimMaterial', { buffer: new Float32Array(data.rimMaterials), format: 'float32x4' });
    data.materials.forEach((values, i) => {
      geometry.addAttribute('aMat' + i, { buffer: new Float32Array(values), format: 'float32x4' });
    });
    return new Mesh({ geometry, shader: this.shader });
  }

  destroy(): void {
    this.shader.destroy();
    this.tiles.destroy();
    this.noise.destroy();
    this.proof?.destroy();
  }
}
