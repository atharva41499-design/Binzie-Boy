import type { AudioManifest, BrownieAudioClip, BrownieAudioSlot } from '../types';
import {
  AUDIO_SLOTS,
  buildLocalClipUrl,
  createEmptyManifest,
  normalizeManifest,
  sanitizeClipLabel,
  sanitizeTrimRange,
} from './audioManifestUtils';

interface StoredLocalAudioRecord {
  clip: BrownieAudioClip;
  bytes: ArrayBuffer;
}

const DB_NAME = 'brownie_voice_studio_v1';
const STORE_NAME = 'clips';
const DB_VERSION = 1;
const MAX_LOCAL_AUDIO_BYTES = 6 * 1024 * 1024;

export class LocalAudioStore {
  private memoryFallback = new Map<string, StoredLocalAudioRecord>();

  private openDb(): Promise<IDBDatabase | null> {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      return Promise.resolve(null);
    }

    return new Promise((resolve) => {
      try {
        const req = window.indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME, { keyPath: 'clip.id' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }

  private async readAllRecords(): Promise<StoredLocalAudioRecord[]> {
    const db = await this.openDb();
    if (!db) {
      return Array.from(this.memoryFallback.values());
    }

    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.getAll();
        req.onsuccess = () => {
          const rows = Array.isArray(req.result) ? (req.result as StoredLocalAudioRecord[]) : [];
          resolve(rows);
        };
        req.onerror = () => resolve(Array.from(this.memoryFallback.values()));
      } catch {
        resolve(Array.from(this.memoryFallback.values()));
      }
    });
  }

  public async loadManifest(): Promise<AudioManifest> {
    const records = await this.readAllRecords();
    const grouped: Partial<Record<BrownieAudioSlot, BrownieAudioClip[]>> = {};
    for (const slot of AUDIO_SLOTS) {
      grouped[slot] = [];
    }
    for (const rec of records) {
      const slot = rec?.clip?.slot;
      if (slot && grouped[slot]) {
        grouped[slot]!.push(rec.clip);
      }
    }
    for (const slot of AUDIO_SLOTS) {
      grouped[slot]!.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    }
    return normalizeManifest(grouped);
  }

  public async saveClip(params: {
    slot: BrownieAudioSlot;
    label?: string;
    ext: string;
    blob: Blob;
    trimStart: number;
    trimEnd: number | null;
  }): Promise<{ clip: BrownieAudioClip; manifest: AudioManifest }> {
    const bytes = await params.blob.arrayBuffer();
    if (bytes.byteLength === 0 || bytes.byteLength > MAX_LOCAL_AUDIO_BYTES) {
      throw new Error('Audio clip must be between 1 byte and 6 MB.');
    }

    const cleanExt = params.ext.toLowerCase().replace(/[^a-z0-9]/g, '') || 'webm';
    const id = `local_${params.slot}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const range = sanitizeTrimRange(params.trimStart, params.trimEnd);

    const clip: BrownieAudioClip = {
      id,
      slot: params.slot,
      label: sanitizeClipLabel(params.label, params.slot),
      url: buildLocalClipUrl(id),
      fileName: `${id}.${cleanExt}`,
      trimStart: range.trimStart,
      trimEnd: range.trimEnd,
      createdAt: new Date().toISOString(),
    };

    const record: StoredLocalAudioRecord = { clip, bytes };
    this.memoryFallback.set(id, record);

    const db = await this.openDb();
    if (db) {
      await new Promise<void>((resolve, reject) => {
        try {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          const store = tx.objectStore(STORE_NAME);
          store.put(record);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(new Error('Failed to store clip in browser storage'));
        } catch (err) {
          reject(err instanceof Error ? err : new Error('Browser audio storage failed'));
        }
      });
    }

    const manifest = await this.loadManifest();
    return { clip, manifest };
  }

  public async deleteClip(id: string): Promise<AudioManifest> {
    this.memoryFallback.delete(id);

    const db = await this.openDb();
    if (db) {
      await new Promise<void>((resolve) => {
        try {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          const store = tx.objectStore(STORE_NAME);
          store.delete(id);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch {
          resolve();
        }
      });
    }

    return this.loadManifest();
  }

  public async getClipBuffer(id: string): Promise<ArrayBuffer | null> {
    const db = await this.openDb();
    if (db) {
      const record = await new Promise<StoredLocalAudioRecord | null>((resolve) => {
        try {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const store = tx.objectStore(STORE_NAME);
          const req = store.get(id);
          req.onsuccess = () => resolve((req.result as StoredLocalAudioRecord | undefined) ?? null);
          req.onerror = () => resolve(null);
        } catch {
          resolve(null);
        }
      });
      if (record?.bytes) {
        return record.bytes.slice(0);
      }
    }

    const mem = this.memoryFallback.get(id);
    return mem ? mem.bytes.slice(0) : null;
  }

  public async clearAll(): Promise<AudioManifest> {
    this.memoryFallback.clear();
    const db = await this.openDb();
    if (db) {
      await new Promise<void>((resolve) => {
        try {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).clear();
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch {
          resolve();
        }
      });
    }
    return createEmptyManifest();
  }
}
