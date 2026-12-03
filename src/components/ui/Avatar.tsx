import type { ReactNode } from 'react';
import { cn } from './cn';

const sizes = { sm: 'size-6', lg: 'size-[38px]' };

/** A person's initial in a circle. Decorative: the name sits beside it. */
export function Avatar({
  size = 'sm',
  className,
  children,
}: {
  size?: keyof typeof sizes;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-grid flex-none place-items-center rounded-full border border-rule bg-ground',
        'text-control leading-none text-ink select-none',
        sizes[size],
        className,
      )}
    >
      {children}
    </span>
  );
}
