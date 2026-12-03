'use client';

import Link from 'next/link';
import { textLink } from '@/components/ui/recipes';
import { hasDraft } from '@/lib/request/state';
import { useRequestState } from '@/lib/request/store';

const status = {
  open: 'Report requested.',
  upload: 'Report sent, awaiting review.',
  help: 'Help requested to get the report.',
};

/**
 * The scan whose report has been requested. The line says where the request
 * stands; the scan itself stays without findings whatever was sent. While the
 * request is open, the row links to it.
 */
export function RequestedScan() {
  const state = useRequestState();
  const submission = state?.submission ?? null;
  const open = state !== null && submission === null;

  return (
    <span className="flex flex-col items-start">
      <span>{status[submission?.path ?? 'open']} No findings yet.</span>
      <span className="mt-0.5 text-small text-pretty text-ink-muted">
        Findings appear here once your clinical team has reviewed the report.
      </span>
      {open && (
        <Link href="/request" className={textLink('mt-2')}>
          {state && hasDraft(state) ? 'Continue your response' : 'Respond'}
        </Link>
      )}
    </span>
  );
}
