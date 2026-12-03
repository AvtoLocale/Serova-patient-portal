import { extendTailwindMerge, type ClassNameValue } from 'tailwind-merge';

// tailwind-merge only knows Tailwind's default scales. Without these it reads
// `text-small` as a color and drops it next to `text-ink-muted`. Keep in step
// with the @theme block in globals.css.
const merge = extendTailwindMerge({
  extend: {
    theme: {
      color: [
        'ground', 'raised', 'sunken', 'lift', 'rule', 'rule-strong', 'guide',
        'ink', 'ink-body', 'ink-quiet', 'ink-muted', 'ink-faint', 'cell', 'cell-future',
        'blood', 'blood-band', 'blood-limit', 'immune', 'schedule',
        'urgent', 'urgent-ink', 'urgent-wash', 'error',
      ],
      text: [
        'page', 'number', 'figure', 'intro', 'lede', 'unit', 'body', 'control', 'small',
        'label',
      ],
      spacing: ['margin', 'header', 'section', 'card-x'],
      container: ['page', 'measure', 'form'],
      radius: ['card', 'md', 'sm', 'cell'],
      shadow: ['card', 'control'],
      ease: ['standard'],
      animate: ['fade-in', 'cell-in', 'step-in'],
      breakpoint: ['xs', 'sm', 'md', 'lg', 'xl', '2xl', 'wide'],
      'font-weight': ['normal'],
    },
  },
});

/** Joins class names, letting later utilities win over earlier ones. */
export function cn(...classes: ClassNameValue[]) {
  return merge(classes);
}
