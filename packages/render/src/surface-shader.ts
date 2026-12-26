/** WebGL2 surface pass. One shader and one mip chain shared by all visible strips. */
import { BufferImageSource, GlProgram, Mesh, MeshGeometry, Shader, UniformGroup } from 'pixi.js';
import type { Project, ProjectSettings, SurfaceTexture } from '@loreengine/schema';
import type { WorldView } from '@loreengine/runtime/view';
import type { StripGeometry } from './terrain.ts';
import type { SurfaceImages } from './surfaces.ts';
import { mapColor } from './surfaces.ts';
import type { RimRules } from './cliff-rim.ts';
import { surfaceMesh } from './surface-mesh.ts';

import { coverageGLSL, layerGLSL } from './water-sampling.ts';
import type { CoverageAtlas } from './water-sampling.ts';

import { DENSITY, waterField } from './water-field.ts';
import type { WaterProfile } from './water-field.ts';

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

function waterGLSL(layers: CoverageAtlas['layers'], profile: WaterProfile) {
  const sample = (key: string, point: string) => layerGLSL(layers[key], point);
  const [x, y] = profile.swell;
  if (!(profile.shoreRepeat > 0 && profile.shoreRepeat <= 64)
    || (profile.flow && !(profile.flow.repeat > 0 && profile.flow.repeat <= 64))) throw Error('Invalid repeat');
  const fresh = !!layers.margin;
  if (!fresh && !layers.breaker) throw Error('Missing shore calibration');
  const width = (layers.margin ?? layers.breaker)!.extent[1] - (fresh ? 0 : .4);
  const offset = fresh ? 0 : .4;
  if (!Number.isFinite(Math.hypot(x, y)) || !(Math.hypot(x, y) > 0)) throw Error('Invalid swell');
  return `
  // One evaluation per receiving fragment. Land, cliff UVs and the
  // original terrain weights are independent of water coverage.
  if (floor(vA.x * .25) == uTrial.x && uTrial.y > 0.) {
    vec2 st = ((vPoint + 2.) * float(${DENSITY}) + .5) / vec2(textureSize(uField,0));
    vec4 shore = textureLod(uField, st, 0.);
    vec4 detail = textureLod(uField, st + vec2(0.,.5), 0.);
    vec2 circle = shore.xy * 2. - 1.;
    float d = shore.z * 1.6;
    float arc = atan(circle.y, circle.x) / 6.28318530718;
    float phaseWeight = min(1., length(circle));
    vec2 swell = normalize(vec2(${x},${y}));
    vec2 wavePoint = vec2(dot(vPoint,vec2(-swell.y,swell.x)), -dot(vPoint,swell));
    vec2 flowPoint = vec2(atan(detail.y * 2. - 1., detail.x * 2. - 1.) / 6.28318530718
      * float(${profile.flow?.repeat ?? 1}), detail.z * 2. - 1.);
    float current = ${sample('drift', 'vPoint')} + ${sample('ripples', 'vPoint')} + detail.w * ${sample('stream','flowPoint')};
    float wave = ${sample('swell', 'wavePoint')} * smoothstep(.35,1.52,d);
    float crest = 0.;
    if (d < float(${width}) && shore.w > 0.) {
      vec2 contact = vec2(arc * float(${profile.shoreRepeat}), d + float(${offset}));
      float breaker = detail.x * ${sample('breaker','contact')} + shore.w * ${sample('margin','contact')};
      float foam = shore.w * ${sample('lace','contact')};
      float wash = detail.y * ${sample('wash','contact')};
      crest = phaseWeight * (1. - (1. - breaker) * (1. - foam) * (1. - wash));
    }
    color.rgb = mix(color.rgb, vec3(.88,.99,1.), 1. - (1.-current)*(1.-wave)*(1.-crest));
  }`;
}

function fragmentSource(trial: RimRules['trial']) {
  const { atlas, profile, surface } = trial ?? {};
  const layers = atlas?.layers ?? {};
  const sample = (key: string, point: string) => layerGLSL(layers[key], point);
  return `#version 300 es
precision highp float;
uniform highp sampler2DArray uTiles;
uniform sampler2D uNoise;
uniform float uSeconds, uStrength, uSoftness;
in vec2 vPoint, vRimUV, vStrip;
uniform highp sampler2D uField;
uniform sampler2D uProof;
uniform vec2 uTrial;
in vec3 vWeights;
in vec4 vTint;
in float vInset;
flat in vec4 vA, vB, vC, vRimMaterial;
out vec4 finalColor;
${atlas ? coverageGLSL(atlas.width, atlas.height) : ''}
vec4 sampleTile(vec4 m) {
  if (m.x < 0.) return vec4(.5, .5, .5, 1.);
  vec2 uv = (vPoint - uSeconds * m.zw) * m.y;
  float layer = floor(m.x * .25);
  vec4 pigment = texture(uTiles, vec3(uv, layer));
  ${surface ? `if (layer == uTrial.x && uTrial.y > 0.) {
    float fx = ${sample(surface, 'vPoint')};
    pigment.rgb = mix(pigment.rgb, vec3(233.,251.,243.) / 255., fx);
  }` : ''}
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
      vec2 pointOnEdge = vec2(vStrip.x, vInset / width);
      float cover = kind == 1. ? ${sample('down','pointOnEdge')} : ${sample('up','pointOnEdge')};
      if (kind == 3.) {
        if (uTrial.y > 0.) color.rgb = mix(color.rgb, vec3(233.,251.,243.)/255.,
          .88 * ${sample('rock','pointOnEdge')} * ${sample('foam','pointOnEdge')});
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
  ${profile ? waterGLSL(layers, profile) : ''}
  finalColor = color * vTint;
}`;
}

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
  private field?: BufferImageSource;
  private dirty = true;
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
        resource: trial.atlas.pixels, width: trial.atlas.width, height: trial.atlas.height, format: 'r8unorm',
        alphaMode: 'no-premultiply-alpha', autoGenerateMipmaps: false, scaleMode: 'linear',
      });
      this.params.uniforms.uTrial.set([images.layers.get(trial.water) ?? -1, Number(!!trial.surface)]);
    }
    this.shader = new Shader({
      glProgram: GlProgram.from({ name: 'terrain', vertex, fragment: fragmentSource(trial) }),
      resources: { uField: this.noise, uTiles: this.tiles, uNoise: this.noise, uProof: this.proof ?? this.noise, params: this.params },
    });
  }

  invalidate(): void { this.dirty = true; }

  get textureCount() { return 2 + Number(!!this.proof) + Number(!!this.field); }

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
    const profile = this.rules?.trial?.profile;
    if (profile && this.dirty) {
      this.dirty = false;
      this.shader.resources.uField = this.noise;
      this.field?.destroy();
      this.field = undefined;
      const data = profile.map === mapId && project.settings.hexSize === 1 ? waterField(world, project, profile) : undefined;
      if (data) {
        this.field = new BufferImageSource({
          resource: data.pixels, width: data.width, height: data.height, format: 'rgba8unorm',
          alphaMode: 'no-premultiply-alpha', autoGenerateMipmaps: false, scaleMode: 'linear',
        });
        this.shader.resources.uField = this.field;
      }
      this.params.uniforms.uTrial[1] = Number(!!data);
    }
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
    this.field?.destroy();
  }
}
