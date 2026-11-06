import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system';
import { UniversalFileItem } from './file-types';

const STORAGE_FILENAME = 'folio_workspace_v2.json';
const WEB_STORAGE_KEY = 'FOLIO_WORKSPACE_V2_STATE';

function sanitizeForStorage(files: UniversalFileItem[]): UniversalFileItem[] {
  return files.map((f) => {
    // Strip transient binary ArrayBuffer before JSON serialization
    const { rawBuffer: _rawBuffer, ...serializable } = f;
    return serializable;
  });
}

export async function loadPersistedWorkspace(
  fallbackFiles: UniversalFileItem[]
): Promise<UniversalFileItem[]> {
  try {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        const raw = window.localStorage.getItem(WEB_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as UniversalFileItem[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed;
          }
        }
      }
      return fallbackFiles;
    }

    const storageFile = new FileSystem.File(
      FileSystem.Paths.document,
      STORAGE_FILENAME
    );
    if (!storageFile.exists) {
      return fallbackFiles;
    }

    const rawText = await storageFile.text();
    const parsed = JSON.parse(rawText) as UniversalFileItem[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    return fallbackFiles;
  } catch {
    return fallbackFiles;
  }
}

export async function savePersistedWorkspace(
  files: UniversalFileItem[]
): Promise<void> {
  try {
    const clean = sanitizeForStorage(files);
    const serialized = JSON.stringify(clean);

    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(WEB_STORAGE_KEY, serialized);
      }
      return;
    }

    const storageFile = new FileSystem.File(
      FileSystem.Paths.document,
      STORAGE_FILENAME
    );
    storageFile.write(serialized);
  } catch {
    // Ignore background write errors silently
  }
}

export async function resetPersistedWorkspace(
  defaultFiles: UniversalFileItem[]
): Promise<UniversalFileItem[]> {
  await savePersistedWorkspace(defaultFiles);
  return defaultFiles;
}

