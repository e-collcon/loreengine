import { useEffect, useRef, useState } from 'react';
import type { AssetRef, SurfaceTexture, TerrainDef } from '@loreengine/schema';
import type { FieldSpec } from '../forms/model.ts';
import { SchemaForm } from '../forms/SchemaForm.tsx';
import type { FormContext } from '../forms/SchemaForm.tsx';
import type { EditorSession } from './session.ts';

function Tiling({ session, image, surface }: { session: EditorSession; image: AssetRef; surface: SurfaceTexture }) {
  const [src, setSrc] = useState('');
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let cancelled = false, url = '';
    setSrc('');
    void session.resolveAsset(image).then(bytes => {
      if (bytes && !cancelled) {
        url = URL.createObjectURL(new Blob([bytes.slice()], { type: image.mime }));
        setSrc(url);
      }
    });
    return () => { cancelled = true; if (url) URL.revokeObjectURL(url); };
  }, [session, image]);
  useEffect(() => {
    const el = box.current;
    if (!el || !surface.scroll || !(surface.repeat > 0)) return;
    const { x, y } = surface.scroll;
    if (!x && !y) return;
    let frame = 0;
    const move = (ms: number) => {
      const units = ms / 1000 / surface.repeat;
      el.style.backgroundPosition = (x * units % 1) * 64 + 'px ' + (y * units % 1) * 64 + 'px';
      frame = requestAnimationFrame(move);
    };
    frame = requestAnimationFrame(move);
    return () => { cancelAnimationFrame(frame); el.style.backgroundPosition = ''; };
  }, [src, surface.repeat, surface.scroll?.x, surface.scroll?.y]);
  return src ? <div ref={box} role="img" aria-label="3 × 3 surface preview" style={{
    width: 192, height: 192, backgroundImage: 'url(' + src + ')', backgroundSize: '64px 64px', backgroundRepeat: 'repeat',
  }} /> : <span className="muted">Preview unavailable</span>;
}

export function TerrainSurfaces({ session, terrain, draft, spec, ctx, set }: {
  session: EditorSession; terrain: TerrainDef; draft: TerrainDef[];
  spec: FieldSpec & { kind: 'object' }; ctx: FormContext; set: (t: TerrainDef) => void;
}) {
  const { assets, maps } = session.project;
  const sources = [...assets.images, ...assets.vectorSources].filter(({ ref }) =>
    (ref.width === undefined || ref.height === undefined || ref.width === ref.height) &&
    (ref.mime === 'image/svg+xml' || (['image/png', 'image/webp'].includes(ref.mime) &&
      (ref.width === undefined || ref.width === 512 || ref.width === 1024))));
  const lookup = new Map(draft.map(t => [t.id, t]));
  const mixed = maps.filter(map => {
    const palette = map.terrainPalette.map(id => lookup.get(id));
    if (!palette.some(t => t?.ground) || !palette.some(t => t?.top && !t.ground)) return false;
    const used = [...new Set(map.layers.terrain)].map(i => palette[i]);
    return used.some(t => t?.ground) && used.some(t => t?.top && !t.ground);
  });
  return <>
    {mixed.length > 0 && <p role="status">Mixed ground and per-hex art on {mixed.map(m => m.name).join(', ')}. Atlas edges stay hard.</p>}
    {(['ground', 'cliffTexture'] as const).map(key => {
      const surface = terrain[key];
      const image = sources.find(a => a.id === surface?.asset);
      const field = spec.fields.find(f => f.key === key)!;
      const label = key === 'ground' ? 'Ground' : 'Cliff texture';
      return <fieldset key={key}>
        <legend>{label}</legend>
        <select aria-label={label} value={surface?.asset ?? ''} onChange={e => {
          const next = { ...terrain }, asset = sources.find(a => a.id === e.currentTarget.value)?.id;
          if (asset) next[key] = { repeat: key === 'ground' ? 4 : 2, ...surface, asset };
          else delete next[key];
          set(next);
        }}>
          <option value="">Use frame or neutral surface</option>
          {sources.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        {surface && field.spec.kind === 'object' && <>
          {image && <Tiling session={session} image={image.ref} surface={surface} />}
          <SchemaForm spec={{ ...field.spec, fields: field.spec.fields.filter(f => f.key !== 'asset') }}
            value={surface} onChange={v => set({ ...terrain, [key]: v })} ctx={ctx} />
        </>}
      </fieldset>;
    })}
  </>;
}
