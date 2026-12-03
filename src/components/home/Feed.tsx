'use client';

import Link from 'next/link';
import { useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { cn } from '@/components/ui/cn';
import { button, textLink } from '@/components/ui/recipes';
import { clinicalUpdate, firstName, request } from '@/lib/case';
import { daysBetween, formatDay, relativeDay, today } from '@/lib/dates';
import { partOfDay, type PartOfDay } from '@/lib/overview';
import { hasDraft, nextStep } from '@/lib/request/state';
import { useRequestState } from '@/lib/request/store';

// A marker rail, then the content. The rail is a haloed dot with a line that
// starts at the dot and fades out below it, leading the eye to the next item.
const item =
  'group grid grid-cols-[28px_minmax(0,1fr)] gap-x-4 max-sm:grid-cols-[20px_minmax(0,1fr)] max-sm:gap-x-3';
const marks = {
  ink: '[--mark:var(--color-schedule)] [--mark-wash:color-mix(in_srgb,var(--color-schedule)_15%,transparent)]',
  urgent: '[--mark:var(--color-urgent)] [--mark-wash:var(--color-urgent-wash)]',
};

// A 488px text column and a 244px column of actions on the right. In one
// column, the actions drop under the text.
const row =
  'grid grid-cols-[minmax(0,488px)_244px] items-start gap-x-6 max-xl:grid-cols-1 max-xl:gap-y-3';
const actions = 'flex min-h-11 items-center justify-end gap-4 max-xl:justify-start';
const heading = 'text-intro leading-[calc(44/20)] text-balance max-sm:leading-[1.35]';
const sub = 'leading-[calc(22/15)] text-pretty text-ink-muted';

// Closed, the note shows its first lines and fades into the page. The fade is
// a mask, so it holds on any background. --full is measured on the note;
// max-height eases between the preview and that height, and --note-fade eases
// the mask with it.
const noteFade =
  'mask-[linear-gradient(to_bottom,#000_calc(100%-77px*var(--note-fade)),rgba(0,0,0,0.25)_calc(100%-19px*var(--note-fade)),transparent)]';

function dueLine(): string {
  const days = daysBetween(today, request.requested_by_date);
  const when = relativeDay(request.requested_by_date);
  if (days < 0) return `Was due ${when}`;
  return `Due ${when}`;
}

const kleiner = clinicalUpdate.author.split(' ').slice(-1)[0];

// The only read of the system clock in the app, and only for the hour. The
// server has no viewer, so it and the first client render say "Hello"; the
// greeting switches once the page is live. Returning to the tab rechecks it.
function subscribeToVisibility(onChange: () => void): () => void {
  document.addEventListener('visibilitychange', onChange);
  return () => document.removeEventListener('visibilitychange', onChange);
}

function usePartOfDay(): PartOfDay | null {
  return useSyncExternalStore(
    subscribeToVisibility,
    () => partOfDay(new Date().getHours()),
    () => null,
  );
}

function Rail({ pulse = false }: { pulse?: boolean }) {
  return (
    <span
      className="flex flex-col items-center pt-8 after:-mt-0.5 after:w-px after:flex-auto after:rounded-[1px] after:bg-[linear-gradient(to_bottom,var(--mark),transparent)] group-last:after:h-14 group-last:after:flex-none max-sm:pt-6"
      aria-hidden="true"
    >
      <span className="relative z-0 size-3 flex-none rounded-full bg-(--mark) shadow-[0_0_0_8px_var(--mark-wash)] max-sm:size-2.5 max-sm:shadow-[0_0_0_5px_var(--mark-wash)]">
        {pulse && (
          <span className="pointer-events-none absolute -inset-2 -z-10 animate-marker-pulse rounded-full border border-(--mark) motion-reduce:animate-none max-sm:-inset-[5px]" />
        )}
      </span>
    </span>
  );
}

/**
 * The top of Overview: the two things Gordon's team has sent him, most urgent
 * first.
 *
 * 1. The request. While it's open it is the only orange thing in the product.
 *    The reason for it lives on the request page, one click away.
 * 2. Dr. Kleiner's note, in the supplied wording. It shows its first lines
 *    and fades out. "Read note" opens the rest in place, so nothing is said
 *    twice. The results it talks about are one button away.
 */
export function Feed() {
  const state = useRequestState();
  const submission = state?.submission ?? null;
  const draft = state ? hasDraft(state) : false;
  const [noteOpen, setNoteOpen] = useState(false);
  const noteId = useId();
  const noteRef = useRef<HTMLParagraphElement>(null);
  const part = usePartOfDay();

  // Closed, the note is a fixed preview. --full is the whole note, so the
  // height can ease the full distance in both directions.
  useLayoutEffect(() => {
    const el = noteRef.current;
    if (!el) return;

    let width = -1;
    const measure = () => {
      if (!el.isConnected) return;
      const next = `${el.scrollHeight}px`;
      if (el.style.getPropertyValue('--full') === next) return;
      el.style.transition = 'none';
      el.style.setProperty('--full', next);
      void el.offsetHeight;
      el.style.transition = '';
    };

    measure();
    const observer = new ResizeObserver((entries) => {
      const nextWidth = Math.round(entries[0]?.contentRect.width ?? 0);
      if (nextWidth === width) return;
      width = nextWidth;
      measure();
    });
    observer.observe(el);
    document.fonts?.ready.then(measure);

    return () => observer.disconnect();
  }, []);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-page text-balance">
        {part ? `Good ${part}` : 'Hello'}, {firstName}
      </h1>

      {/* Hidden until stored state is read, so a returning patient never sees
          the open request flash before their submitted one. */}
      <ol
        className={cn('flex flex-col transition-opacity duration-420', state === null && 'opacity-0')}
        aria-busy={state === null}
      >
        <li className={cn(item, submission ? marks.ink : marks.urgent)}>
          <Rail pulse={!submission} />
          {submission ? (
            <div className={cn(row, 'py-4')}>
              <div className="flex min-w-0 flex-col">
                <h2 className={heading}>
                  {submission.path === 'upload'
                    ? 'Your scan report is awaiting review'
                    : 'You asked for help getting your scan report'}
                </h2>
                <p className={sub}>
                  Sent {formatDay(submission.submittedOn)}. {nextStep(submission)}
                </p>
              </div>
              <div className={actions}>
                <Link href="/request" className={textLink()}>
                  See what you sent
                </Link>
              </div>
            </div>
          ) : (
            <div className={cn(row, 'py-4')}>
              <div className="flex min-w-0 flex-col">
                <h2 className={heading}>
                  Send your latest scan report by{' '}
                  <span className="text-ink-muted">
                    {formatDay(request.requested_by_date, 'weekdayShort')}
                  </span>
                </h2>
                <p className={sub}>
                  Request from <span className="text-ink">{request.requested_by}</span>
                  {draft && '. Draft saved on this device.'}
                </p>
              </div>
              <div className={actions}>
                <span className="text-label whitespace-nowrap text-ink-muted">{dueLine()}</span>
                <Link href="/request" className={button('urgent')}>
                  {draft ? 'Continue' : 'Respond'}
                </Link>
              </div>
            </div>
          )}
        </li>

        <li className={cn(item, marks.ink)}>
          <Rail />
          <div className={row}>
            <div className="flex min-w-0 flex-col items-start pt-6">
              <p className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1">
                <Avatar>{kleiner?.charAt(0)}</Avatar>
                <span className="ml-2 text-control leading-[calc(24/14)]">Dr. {kleiner}</span>
                <span className="size-0.5 rounded-full bg-ink-muted" aria-hidden="true" />
                <span className="text-label text-ink-muted">{clinicalUpdate.role}</span>
              </p>
              <p
                id={noteId}
                ref={noteRef}
                className={cn(
                  'overflow-hidden text-body leading-[calc(24/15)] text-pretty text-ink-body',
                  'transition-[max-height,--note-fade] duration-420',
                  noteFade,
                  noteOpen ? 'max-h-(--full) [--note-fade:0]' : 'max-h-[77px] [--note-fade:1]',
                )}
              >
                {clinicalUpdate.body}
              </p>
              <button
                type="button"
                className={textLink('text-body leading-[calc(24/15)]')}
                aria-expanded={noteOpen}
                aria-controls={noteId}
                onClick={() => setNoteOpen((open) => !open)}
              >
                {noteOpen ? 'Show less' : 'Read note'}
              </button>
            </div>
            <div className={cn(actions, 'py-3 max-xl:py-0 max-xl:pt-1')}>
              <Link href="/results" className={button('quiet')}>
                Test results
              </Link>
            </div>
          </div>
        </li>
      </ol>
    </div>
  );
}
