import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system';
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

/**
 * Picked files live in a temporary cache the OS may clear. Copy them into the
 * app's document folder so the original stays viewable across launches.
 */
export async function persistImportedFile(uri: string, name: string, id: string): Promise<string> {
  if (Platform.OS === 'web') return uri;
  try {
    const dir = new FileSystem.Directory(FileSystem.Paths.document, 'imports');
    if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
    const safe = name.replace(/[^\w.\-]+/g, '_').slice(-80);
    const dest = new FileSystem.File(dir, `${id}-${safe}`);
    if (!dest.exists) await new FileSystem.File(uri).copy(dest);
    return dest.uri;
  } catch {
    return uri;
  }
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + CHUNK)));
  }
  return btoa(binary);
}

export async function readFileBase64(uri: string): Promise<string> {
  if (Platform.OS === 'web') {
    const res = await fetch(uri);
    return bytesToBase64(new Uint8Array(await res.arrayBuffer()));
  }
  return new FileSystem.File(uri).base64();
}
