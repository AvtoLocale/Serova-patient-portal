import type { ComponentProps } from 'react';
import { cn } from './cn';

// One figure: a small label, the number and unit, then a line of context.
// Words that matter in the note are set in ink with `text-ink`.

export function Stat({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('flex min-w-0 flex-col justify-end gap-4', className)} {...props} />;
}

export function StatLabel({ className, ...props }: ComponentProps<'p'>) {
  return <p className={cn('text-label leading-tight text-ink-muted', className)} {...props} />;
}

/** The big number. Put a <StatUnit> inside it, after the value. */
export function StatValue({ className, ...props }: ComponentProps<'p'>) {
  return (
    <p
      className={cn('flex flex-wrap items-baseline gap-x-1 text-number tabular-nums', className)}
      {...props}
    />
  );
}

export function StatUnit({ className, ...props }: ComponentProps<'span'>) {
  return <span className={cn('text-unit text-ink-muted', className)} {...props} />;
}

export function StatNote({ className, ...props }: ComponentProps<'p'>) {
  return (
    <p
      className={cn('text-body leading-[calc(22/15)] text-pretty text-ink-muted', className)}
      {...props}
    />
  );
}
