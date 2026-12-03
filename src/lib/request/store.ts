'use client';

// Persists the request in localStorage and shares it across components and tabs.
// This stands in for a server: submission is simulated and nothing is sent.

import { useSyncExternalStore } from 'react';
import { today } from '../dates';
import { clearFile } from './fileStore';
import {
  initialState,
  parseState,
  submit as submitState,
  type DraftErrors,
  type RequestState,
} from './state';

const KEY = 'serova.request.v1';
const listeners = new Set<() => void>();

// Parsed state is cached against the raw string so useSyncExternalStore gets a
// stable reference. `memory` takes over if localStorage is unavailable.
let cachedRaw: string | null | undefined;
let cachedState: RequestState = initialState;
let memory: string | null = null;
let storageWorks = true;

function readRaw(): string | null {
  if (!storageWorks) return memory;
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    storageWorks = false;
    return memory;
  }
}

function writeRaw(raw: string | null): void {
  memory = raw;
  if (!storageWorks) return;
  try {
    if (raw === null) window.localStorage.removeItem(KEY);
    else window.localStorage.setItem(KEY, raw);
  } catch {
    storageWorks = false;
  }
}

function getSnapshot(): RequestState {
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedState = parseState(raw);
  }
  return cachedState;
}

function emit(): void {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY || event.key === null) listener();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

export const requestStore = {
  get: getSnapshot,

  update(change: (state: RequestState) => RequestState): void {
    const next = change(getSnapshot());
    writeRaw(JSON.stringify(next));
    emit();
  },

  /** Submits the active path, dated with the record's as_of day. */
  submit(): { submitted: boolean; errors: DraftErrors } {
    const result = submitState(getSnapshot(), today);
    if (result.submitted) {
      writeRaw(JSON.stringify(result.state));
      emit();
    }
    return { submitted: result.submitted, errors: result.errors };
  },

  /** Restores the initial case: open request, no draft, no stored file. */
  async reset(): Promise<void> {
    writeRaw(null);
    emit();
    await clearFile();
  },
};

/**
 * The current request state, or null until the browser's stored state has been
 * read. Rendering null first keeps the prerendered HTML and the first client
 * render identical.
 */
export function useRequestState(): RequestState | null {
  return useSyncExternalStore(subscribe, getSnapshot, () => null);
}
