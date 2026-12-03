import { cn } from './cn';

// Class recipes for the controls and surfaces, so a <button> and a <Link>
// can share one look. Pass extra classes last; they win.

const buttonTones = {
  ink: 'border-transparent bg-ink text-ground hover:opacity-86',
  /** A step toward sending. Slate, so orange stays on the final send. */
  slate: 'border-rule bg-schedule text-ground shadow-control hover:opacity-86',
  /** The one action an open request asks for. */
  urgent: 'border-rule bg-urgent text-urgent-ink shadow-control hover:opacity-86',
  quiet: 'border-rule-strong bg-transparent text-ink-quiet hover:border-ink',
};

export function button(tone: keyof typeof buttonTones = 'ink', className?: string) {
  return cn(
    'inline-flex min-h-11 w-fit items-center justify-center gap-2 rounded-full border px-6',
    'text-control leading-none whitespace-nowrap no-underline',
    'transition-[opacity,border-color,transform] active:scale-[0.985]',
    'disabled:cursor-not-allowed disabled:opacity-40 aria-disabled:cursor-not-allowed aria-disabled:opacity-40',
    buttonTones[tone],
    className,
  );
}

/** Pills are always neutral. On this dashboard up and down are not good or bad. */
export function pill(className?: string) {
  return cn(
    'inline-flex w-fit items-center gap-1.5 rounded-full border border-rule-strong px-3 py-1',
    'text-small leading-[1.4] whitespace-nowrap text-ink-muted',
    className,
  );
}

/** A sunken pill track holding segments: the header nav and the profile view switch. */
export function segmented(className?: string) {
  return cn('flex w-fit items-center rounded-full border border-rule bg-sunken p-1', className);
}

/** One segment. The chosen one is a white pill raised out of the track. */
export function segment(selected: boolean, className?: string) {
  return cn(
    'inline-flex h-8 flex-none items-center rounded-full border px-4 text-control leading-none whitespace-nowrap',
    'no-underline transition-[background,color]',
    selected
      ? 'border-rule bg-raised text-ink shadow-control'
      : 'border-transparent text-ink-muted hover:text-ink',
    className,
  );
}

export function textLink(className?: string) {
  return cn(
    'inline-flex w-fit items-center gap-1.5 text-ink-body underline decoration-1 underline-offset-[0.2em]',
    'transition-colors hover:text-ink',
    className,
  );
}

/** The control that opens the next layer of a section: a chevron, then an underlined label. */
export function disclosure(className?: string) {
  return cn(
    'inline-flex w-fit items-center gap-2.5 py-1.5 text-left text-ink',
    'before:size-[9px] before:flex-none before:-translate-y-0.5 before:rotate-45',
    'before:border-r before:border-b before:border-current before:transition-transform',
    'aria-expanded:before:translate-y-[3px] aria-expanded:before:-rotate-135',
    '[&>span]:underline [&>span]:decoration-rule-strong [&>span]:decoration-1 [&>span]:underline-offset-[0.25em]',
    'hover:[&>span]:decoration-current',
    className,
  );
}

const cardSizes = {
  default: 'py-6 max-sm:py-5',
  /** A results card, with room above and below its chart. */
  roomy: 'py-8 max-sm:py-5',
  form: 'py-8 max-sm:px-5 max-sm:py-6',
};

/**
 * The white card. Kept for charts and data; sections themselves are open.
 *
 * A bleeding card reaches the page's full width, past the margin the text
 * keeps. Its border and padding together equal that margin, so what's inside
 * lines up with the text. Only once there is room outside the page for it.
 */
export function card(
  { size = 'default', bleed = false }: { size?: keyof typeof cardSizes; bleed?: boolean } = {},
  className?: string,
) {
  return cn(
    // 32px corners are too much on a phone-width card, so they halve there.
    'overflow-clip rounded-card border border-rule bg-raised px-card-x shadow-card max-sm:rounded-md',
    cardSizes[size],
    bleed && 'wide:-mx-margin wide:px-[calc(var(--spacing-margin)_-_1px)]',
    className,
  );
}
