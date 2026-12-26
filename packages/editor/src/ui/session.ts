/**
 * The editor session: the document, its EditorState, persistence (IndexedDB
 * through @loreengine/storage, autosaved), and the baked art that the canvas
 * and every playtest draw from (DECISIONS N9).
 */
import { buildEmberfall, emberfallBlobs, id } from '@loreengine/fixtures';
import { bakeProjectArt, terrainProof } from '@loreengine/player';
import { SharedArt } from '@loreengine/render';
import type { PixiRenderer, RimRules } from '@loreengine/render';
import { sha256HexSync } from '@loreengine/schema';
import type { AssetRef, Project } from '@loreengine/schema';
import { writeBake } from '../core/assets.ts';
import { Storage, exportProjectFile, importProjectFile, referencedBlobIds } from '@loreengine/storage';
import { Autosaver, EditorDocument } from '../core/document.ts';
import { initialState } from '../core/state.ts';
import type { EditorState } from '../core/state.ts';

export type SessionListener = () => void;

export class EditorSession {
  state: EditorState;
  art: SharedArt | null = null;
  /** A playtest is running: the canvas ignores keys and the overlay has the screen. */
  playing = false;
  /**
   * The renderer every playtest borrows (D162). Made on the first Play and
   * kept for the session: PixiJS keeps a little for every renderer ever made.
   */
  playtestRenderer: PixiRenderer | null = null;
  /** What the status bar says about persistence. */
  storageStatus: string;
  private readonly listeners = new Set<SessionListener>();
  private readonly saver: Autosaver | null;
  private readonly fallbackBlobs = emberfallBlobs();
  /** Blobs imported while IndexedDB is unavailable: they last for this page only. */
  private readonly localBlobs = new Map<string, { bytes: Uint8Array; mime: string }>();

  private constructor(
    readonly doc: EditorDocument,
    readonly storage: Storage | null,
    status: string,
    readonly proofRules?: RimRules,
  ) {
    this.storageStatus = status;
    this.state = initialState(doc.project.startMapId);
    const storage_ = storage;
    this.saver = storage_
      ? new Autosaver(doc, async (project) => {
          await storage_.putProject(project);
          this.storageStatus = `Saved revision ${project.contentRevision}`;
          this.emit();
        })
      : null;
    doc.onChange(() => this.emit());
  }

  /** The proof never reads or writes the creator's autosave. An imported
   * archive must stand on its own, even when fixture bytes exist locally. */
  static async whiteNoon(params: URLSearchParams, file?: File): Promise<EditorSession> {
    const { proofRules, useDordogne, coastalPreview } = await terrainProof();
    const blobs = file ? new Map<string, { bytes: Uint8Array; mime: string }>() : emberfallBlobs();
    let project: Project;
    let rules = proofRules(params.get('rim'));
    const privateScene = !file && params.has('coast');
    if (file) {
      project = await importProjectFile(new Uint8Array(await file.arrayBuffer()), {
        getBlob: async key => blobs.get(key)?.bytes ?? null,
        putBlob: async (bytes, mime) => {
          const blobId = sha256HexSync(bytes);
          blobs.set(blobId, { bytes, mime });
          return { blobId, mime, byteSize: bytes.length };
        },
      });
      if (project.id !== id('project', 'white-noon')) throw new Error('Choose a White Noon proof export.');
      for (const key of referencedBlobIds(project)) if (!blobs.has(key)) throw new Error('Incomplete proof archive.');
    } else {
      project = buildEmberfall();
      // Private calibration assets are never included in an editor export.
      const settings = new URLSearchParams();
      settings.set('water', params.get('water') ?? 'shallows');
      if (privateScene) rules = await coastalPreview(project, blobs, params);
      else await useDordogne(project, blobs, settings);
    }
    const session = new EditorSession(new EditorDocument(project, () => crypto.randomUUID()), null,
      privateScene ? 'Private proof · preview only' : 'White Noon preview · export to keep changes', rules);
    session.privateScene = privateScene;
    for (const [key, blob] of blobs) session.localBlobs.set(key, blob);
    return session;
  }

  privateScene = false;

  async exportProof(): Promise<Uint8Array> {
    if (this.privateScene) throw Error('Private proof assets cannot be exported.');
    if (!this.proofRules) throw new Error('Open the White Noon proof first.');
    const copy = structuredClone(this.project);
    const baked = await bakeProjectArt(copy, this.resolveAsset, this.storeBlob);
    copy.assets.atlases = baked.atlases;
    const archive = await exportProjectFile(copy, {
      getBlob: async key => this.localBlobs.get(key)?.bytes ?? null,
      putBlob: this.storeBlob,
    });
    if (archive.missing.length) throw new Error('Missing proof assets. Export cancelled.');
    return archive.bytes;
  }

  /** Open the last project in IndexedDB, or start from Emberfall. */
  static async open(): Promise<EditorSession> {
    const newId = (): string => crypto.randomUUID();
    let storage: Storage | null = null;
    let project: Project | null = null;
    let status = 'Not saved: IndexedDB is not available';
    try {
      storage = await Storage.open();
      const list = await storage.listProjects();
      if (list.length > 0) project = await storage.getProject(list[0]!.id);
      status = project ? `Opened revision ${project.contentRevision}` : 'New project from Emberfall';
    } catch (error) {
      console.warn('LoreEngine: storage unavailable', error);
      storage = null;
    }
    if (!project) project = buildEmberfall();
    const session = new EditorSession(new EditorDocument(project, newId), storage, status);
    if (storage) {
      // The fixture's art and sounds, so the project's asset refs resolve from storage.
      for (const { bytes, mime } of session.fallbackBlobs.values()) await storage.putBlob(bytes, mime);
      if (status.startsWith('New')) await storage.putProject(project);
    }
    return session;
  }

  get project(): Project {
    return this.doc.project;
  }

  readonly resolveAsset = async (ref: AssetRef): Promise<Uint8Array | null> => {
    const stored = this.storage ? await this.storage.getBlob(ref.blobId).catch(() => null) : null;
    return stored ?? this.localBlobs.get(ref.blobId)?.bytes ?? this.fallbackBlobs.get(ref.blobId)?.bytes ?? null;
  };

  /** Keep a file's bytes and return its asset reference (content-addressed: the id is its SHA-256). */
  readonly storeBlob = async (bytes: Uint8Array, mime: string, extra: Pick<AssetRef, 'width' | 'height' | 'durationMs'> = {}): Promise<AssetRef> => {
    if (this.storage) return this.storage.putBlob(bytes, mime, extra);
    const blobId = sha256HexSync(bytes);
    this.localBlobs.set(blobId, { bytes, mime });
    return { blobId, mime, byteSize: bytes.length, ...extra };
  };

  /**
   * Bake the project's art; the canvas and playtests borrow it. With `write`,
   * the page images are stored and the baked atlases replace the project's
   * (the asset panel's Bake); otherwise the bake lives in memory only.
   */
  async bakeArt(write = false): Promise<SharedArt | null> {
    const baked = await bakeProjectArt(this.project, this.resolveAsset, write ? (bytes, mime, extra) => this.storeBlob(bytes, mime, extra) : undefined);
    if (write) writeBake(this.doc, baked.atlases);
    if (baked.atlases.length === 0) return null;
    // Swap first, so the canvas re-borrows the new pages; free the old ones once it has drawn with them.
    const old = this.art;
    this.art = new SharedArt(baked.atlases, baked.pages);
    this.emit();
    if (old) requestAnimationFrame(() => requestAnimationFrame(() => old.destroy()));
    return this.art;
  }

  subscribe(listener: SessionListener): () => void {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  }

  /** Bumped on every emit: what React's external-store snapshot compares. */
  changes = 0;

  emit(): void {
    this.changes++;
    for (const listener of this.listeners) listener();
  }

  setState(patch: Partial<EditorState>): void {
    this.state = { ...this.state, ...patch };
    this.emit();
  }

  /** Save now (before a reload, or on demand). */
  async saveNow(): Promise<void> {
    await this.saver?.flush();
  }
}
