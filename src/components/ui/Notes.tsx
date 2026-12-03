import type { ReactNode } from 'react';
import { cn } from './cn';

/** Method notes under a table: short muted lines, each led by a dash. */
export function Notes({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <ul
      className={cn(
        'flex max-w-[64ch] flex-col gap-2 text-small leading-normal text-ink-muted',
        '*:relative *:pl-4.5',
        '*:before:absolute *:before:top-[0.72em] *:before:left-0 *:before:h-px *:before:w-2 *:before:bg-ink-faint',
        className,
      )}
    >
      {children}
    </ul>
  );
}
