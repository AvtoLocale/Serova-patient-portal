import type { ComponentProps, ReactNode } from 'react';
import { cn } from './cn';

/** A table of raw values that scrolls sideways on its own when it can't fit. */
export function DataTable({
  caption,
  className,
  children,
}: {
  caption?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className="overflow-x-auto [-webkit-overflow-scrolling:touch]">
      <table className={cn('text-small leading-normal tabular-nums', className)}>
        {caption && <caption className="pb-3 text-left text-ink-muted">{caption}</caption>}
        {children}
      </table>
    </div>
  );
}

// Header cells inside <thead> drop the rule and go quiet; row headers keep both.
const cell = (numeric?: boolean) =>
  cn(
    'border-t border-rule py-2.5 pr-4 pl-0 text-left align-top [thead_&]:border-t-0 [thead_&]:text-ink-muted',
    numeric && 'pr-0 pl-4 text-right whitespace-nowrap',
  );

type CellProps<T extends 'th' | 'td'> = ComponentProps<T> & {
  /** Right-aligned, for numbers and the dates above them. */
  numeric?: boolean;
};

export function Th({ numeric, className, ...props }: CellProps<'th'>) {
  return <th className={cn(cell(numeric), className)} {...props} />;
}

export function Td({ numeric, className, ...props }: CellProps<'td'>) {
  return <td className={cn(cell(numeric), className)} {...props} />;
}
