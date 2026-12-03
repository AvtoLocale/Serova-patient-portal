import type { ReactNode } from 'react';

type PageFrameProps = {
  /** The page's h1. Read by screen readers only; the intro says it on screen. */
  title: string;
  /** The intro. Its first sentence is set in ink, the rest muted. */
  intro?: { lead: string; rest?: string };
  /** A control that sits beside the intro, such as a view switch. */
  action?: ReactNode;
  children: ReactNode;
};

/**
 * The frame every top-level page shares: a hidden heading, one short intro
 * above a hairline, then open sections stacked down the page ground with even
 * space between them.
 */
export function PageFrame({ title, intro, action, children }: PageFrameProps) {
  return (
    <div className="page pt-12 pb-18 max-sm:pt-8 max-sm:pb-12">
      <h1 className="sr-only">{title}</h1>
      {(intro || action) && (
        <header className="mb-12 flex flex-wrap items-end justify-between gap-x-8 gap-y-4 border-b border-rule pb-12">
          {intro && (
            <p className="max-w-measure text-intro text-pretty">
              {intro.lead}
              {intro.rest && <span className="text-ink-muted"> {intro.rest}</span>}
            </p>
          )}
          {action}
        </header>
      )}
      <div className="flex flex-col gap-section *:min-w-0">{children}</div>
    </div>
  );
}
