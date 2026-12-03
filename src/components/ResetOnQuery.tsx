'use client';

import { useEffect } from 'react';
import { requestStore } from '@/lib/request/store';

/**
 * Opening any page with ?reset=1 restores the initial case, then removes the
 * parameter so a later refresh doesn't wipe a new draft.
 */
export function ResetOnQuery() {
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has('reset')) return;
    void requestStore.reset();
    url.searchParams.delete('reset');
    window.history.replaceState(window.history.state, '', url);
  }, []);

  return null;
}
