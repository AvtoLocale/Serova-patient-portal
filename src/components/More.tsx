'use client';

import { useId, useState, type ReactNode, type TransitionEvent } from 'react';
import { cn } from './ui/cn';
import { disclosure } from './ui/recipes';

/**
 * One step of progressive disclosure: a quiet control and the layer it opens.
 * Layers nest, so a section reads as sentence, then chart, then raw values.
 *
 * The layer stays mounted so its height can ease open and closed, in both
 * directions, at the same pace as the Overview note. While closed it is inert,
 * so nothing inside it can be focused or read.
 */
export function More({
  show,
  hide,
  children,
  defaultOpen = false,
}: {
  /** Label while closed, written as what the patient will get. */
  show: string;
  /** Label while open. */
  hide: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  // Once fully open the layer stops clipping, so focus rings inside it show.
  const [settled, setSettled] = useState(defaultOpen);
  const id = useId();

  const toggle = () => {
    setOpen((value) => !value);
    setSettled(false);
  };

  const onTransitionEnd = (event: TransitionEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget || event.propertyName !== 'grid-template-rows') return;
    setSettled(open);
  };

  return (
    <div className="flex flex-col">
      <button
        type="button"
        className={disclosure()}
        aria-expanded={open}
        aria-controls={id}
        onClick={toggle}
      >
        <span>{open ? hide : show}</span>
      </button>
      <div
        id={id}
        className={cn(
          'grid transition-[grid-template-rows,opacity] duration-420',
          open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
        )}
        inert={!open}
        onTransitionEnd={onTransitionEnd}
      >
        <div className={cn('min-h-0', open && settled ? 'overflow-visible' : 'overflow-hidden')}>
          <div
            className={cn(
              'flex flex-col gap-8 pt-4 transition-transform duration-420',
              !open && '-translate-y-1.5',
            )}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
