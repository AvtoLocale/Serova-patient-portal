'use client';

import { useState } from 'react';
import { formatDay, today } from '@/lib/dates';
import { requestStore } from '@/lib/request/store';
import { textLink } from './ui/recipes';

const samples = ['scan-report.pdf', 'earlier-report.pdf', 'unsupported.txt'];

export function Footer() {
  const [done, setDone] = useState(false);

  const reset = async () => {
    await requestStore.reset();
    setDone(true);
    window.setTimeout(() => setDone(false), 4000);
  };

  return (
    <footer className="page mt-auto">
      {/* The hairline sits inside the page margin, so it lines up with the content. */}
      <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-3 border-t border-rule pt-6 pb-12">
        <p className="max-w-[64ch] flex-[1_1_28rem] text-small text-ink-muted">
          This is a fictional case made for a design exercise. Dates are shown as of{' '}
          {formatDay(today, 'full')}. Nothing you submit here is sent anywhere.
        </p>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5 text-small">
          <span className="text-ink-muted">Files to try:</span>
          {samples.map((name) => (
            <a key={name} href={`/samples/${name}`} download className={textLink()}>
              {name}
            </a>
          ))}
          <button type="button" className={textLink('min-h-8')} onClick={reset}>
            Reset demo
          </button>
          <span role="status" className="text-ink-muted">
            {done ? 'The case is back to its starting point.' : ''}
          </span>
        </div>
      </div>
    </footer>
  );
}
