/**
 * The LoreEngine editor (spec section 8): a client of the runtime that edits
 * the project document and playtests clones of it.
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './ui/App.tsx';
import { EditorSession } from './ui/session.ts';
import './ui/styles.css';

const root = createRoot(document.getElementById('app')!);
root.render(<p className="loading">Opening the project…</p>);
const params = new URLSearchParams(location.search);
async function startSession(): Promise<EditorSession> {
  if (params.get('fixture') !== 'white-noon') return EditorSession.open();
  if (!params.has('open')) return EditorSession.whiteNoon(params);
  return new Promise(resolve => {
    const choose = async (input: HTMLInputElement) => {
      const file = input.files?.[0];
      if (!file) return;
      input.disabled = true;
      try { resolve(await EditorSession.whiteNoon(params, file)); }
      catch (err) {
        input.value = '';
        input.disabled = false;
        const status = document.getElementById('proof-error');
        if (status) status.textContent = String(err);
      }
    };
    root.render(<div className="loading">
      <label>Open White Noon proof <input type="file" accept=".loreengine" onChange={e => void choose(e.currentTarget)} /></label>
      <p role="alert" id="proof-error" />
    </div>);
  });
}
const session = await startSession();
// Bake the art once; the canvas and every playtest borrow it (DECISIONS N9).
void session.bakeArt().catch((error) => console.warn('LoreEngine: the art bake failed; placeholder shapes stay.', error));
window.addEventListener('beforeunload', () => void session.saveNow());
root.render(
  <StrictMode>
    <App session={session} />
  </StrictMode>,
);
