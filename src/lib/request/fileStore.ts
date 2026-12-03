// Keeps the chosen file's bytes in IndexedDB so a draft can honestly say
// "attached" after a refresh. localStorage can't hold a file.
//
// Every function reports failure instead of throwing. If the bytes can't be
// kept or found, the form asks for the file again and never claims otherwise.

import { del, get, set } from 'idb-keyval';

const KEY = 'serova.request.file';

export async function saveFile(file: File): Promise<boolean> {
  try {
    await set(KEY, file);
    return true;
  } catch {
    return false;
  }
}

export async function loadFile(): Promise<File | null> {
  try {
    const stored: unknown = await get(KEY);
    return stored instanceof Blob && stored.size > 0 ? (stored as File) : null;
  } catch {
    return null;
  }
}

export async function clearFile(): Promise<void> {
  try {
    await del(KEY);
  } catch {
    // Nothing to clear, or storage is unavailable. Either way there is no file.
  }
}
