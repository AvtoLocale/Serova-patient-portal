import type { ReactNode } from 'react';
import { cn } from '@/components/ui/cn';

type PanelProps = {
  id?: string;
  title?: string;
  /** Keep the heading for screen readers only, when the content names itself on screen. */
  hideTitle?: boolean;
  /** Quiet text or a control on the right of the heading. */
  action?: ReactNode;
  /** Supporting copy 8px under the heading, with 48px before the content. */
  lede?: ReactNode;
  children: ReactNode;
  className?: string;
};

/**
 * An open section on the page ground: a heading, then its content. Charts and
 * data inside it go in a white card; the section itself has no surface.
 */
export function Panel({ id, title, hideTitle, action, lede, children, className }: PanelProps) {
  const titleId = title && id ? `${id}-title` : undefined;
  return (
    <section
      id={id}
      className={cn(
        'min-w-0 scroll-mt-[calc(var(--spacing-header)_+_16px)]',
        lede != null && 'flex flex-col gap-12',
        className,
      )}
      aria-labelledby={titleId}
    >
      {hideTitle && title ? (
        <h2 id={titleId} className="sr-only">
          {title}
        </h2>
      ) : lede != null ? (
        <header className="flex flex-col items-start gap-2">
          {title && (
            <h2 id={titleId} className="text-intro text-balance">
              {title}
            </h2>
          )}
          <p className="max-w-measure leading-[calc(20/15)] text-pretty text-ink-muted">{lede}</p>
        </header>
      ) : (
        (title || action) && (
          <header className="mb-6 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
            {title && (
              <h2 id={titleId} className="text-intro text-balance">
                {title}
              </h2>
            )}
            {action}
          </header>
        )
      )}
      {children}
    </section>
  );
}
