import type { ReactNode } from 'react';
import { cn } from '@/components/ui/cn';

type PanelProps = {
  id?: string;
  title?: string;
  /** Keep the heading for screen readers only, when the content names itself on screen. */
  hideTitle?: boolean;
  /** Quiet text or a control on the right of the heading. */
  action?: ReactNode;
  children: ReactNode;
  className?: string;
};

/**
 * An open section on the page ground: a heading, then its content. Charts and
 * data inside it go in a white card; the section itself has no surface.
 */
export function Panel({ id, title, hideTitle, action, children, className }: PanelProps) {
  const titleId = title && id ? `${id}-title` : undefined;
  return (
    <section
      id={id}
      className={cn('min-w-0 scroll-mt-[calc(var(--spacing-header)_+_16px)]', className)}
      aria-labelledby={titleId}
    >
      {hideTitle && title ? (
        <h2 id={titleId} className="sr-only">
          {title}
        </h2>
      ) : (
        (title || action) && (
          <header className="mb-6 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
            {title && (
              <h2 id={titleId} className="text-title text-balance">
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
