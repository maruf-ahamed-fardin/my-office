import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system';
import { bytesToBase64 } from './bytes';
import { UniversalFileItem } from './file-types';

/* Keeps the user's original file bytes so it can be rendered exactly as-is. */

export type OriginalKind = 'pdf' | 'docx' | 'pptx';

export function originalKindOf(file: UniversalFileItem): OriginalKind | null {
  if (!file.rawUri) return null;
  const ext = file.extension.toUpperCase();
  if (ext === 'PDF') return 'pdf';
  if (ext === 'DOCX') return 'docx';
  if (ext === 'PPTX') return 'pptx';
  return null;
}

/* ---------- Web: originals live in IndexedDB (picked blob: URLs die on reload) ---------- */

const IDB_PREFIX = 'idb:';
const IDB_NAME = 'folio-originals';
const IDB_STORE = 'files';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(IDB_STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbRequest<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const req = run(db.transaction(IDB_STORE, mode).objectStore(IDB_STORE));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}

/* ---------- Native: originals live in <documents>/imports ---------- */

function importsDir() {
  return new FileSystem.Directory(FileSystem.Paths.document, 'imports');
}

/**
 * Picked files live in a temporary cache the OS may clear. Copy them somewhere
 * permanent so the original stays viewable across launches.
 */
export async function persistImportedFile(uri: string, name: string, id: string, bytes?: ArrayBuffer): Promise<string> {
  if (Platform.OS === 'web') {
    if (!bytes || typeof indexedDB === 'undefined') return uri;
    try {
      await idbRequest('readwrite', (s) => s.put(bytes, id));
      return `${IDB_PREFIX}${id}`;
    } catch {
      return uri; // storage full / private mode: works for this session only
    }
  }
  try {
    const dir = importsDir();
    if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
    const safe = name.replace(/[^\w.\-]+/g, '_').slice(-80);
    const dest = new FileSystem.File(dir, `${id}-${safe}`);
    if (!dest.exists) await new FileSystem.File(uri).copy(dest);
    return dest.uri;
  } catch {
    return uri;
  }
}

/** Frees the stored copy when a file is removed for good. */
export async function deleteImportedFile(uri?: string): Promise<void> {
  if (!uri) return;
  try {
    if (uri.startsWith(IDB_PREFIX)) {
      await idbRequest('readwrite', (s) => s.delete(uri.slice(IDB_PREFIX.length)));
    } else if (Platform.OS !== 'web' && uri.includes('/imports/')) {
      const f = new FileSystem.File(uri);
      if (f.exists) f.delete();
    }
  } catch {
    // best effort
  }
}

export async function readFileBase64(uri: string): Promise<string> {
  if (uri.startsWith(IDB_PREFIX)) {
    const bytes = await idbRequest<ArrayBuffer | undefined>('readonly', (s) => s.get(uri.slice(IDB_PREFIX.length)));
    if (!bytes) throw new Error('Original file not found');
    return bytesToBase64(new Uint8Array(bytes));
  }
  if (Platform.OS === 'web') {
    const res = await fetch(uri);
    return bytesToBase64(new Uint8Array(await res.arrayBuffer()));
  }
  let file = new FileSystem.File(uri);
  if (!file.exists) {
    // iOS moves the app's container on updates, so a saved absolute path can go stale;
    // the copy is still in the current documents folder under the same name.
    const moved = new FileSystem.File(importsDir(), uri.split('/').pop() || '');
    if (moved.exists) file = moved;
  }
  return file.base64();
}
