'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Tracks an element's width so charts can be drawn at real pixel sizes.
 * Text in a scaled viewBox shrinks on phones; text drawn at measured width doesn't.
 */
export function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(Math.round(entry.contentRect.width));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return [ref, width] as const;
}

/** UTC timestamps for the first day of each month inside a range. */
export function monthStarts(from: number, to: number): number[] {
  const starts: number[] = [];
  const cursor = new Date(from);
  let time = Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 1);
  while (time <= to) {
    starts.push(time);
    const next = new Date(time);
    time = Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 1);
  }
  return starts;
}

export const monthLabel = (time: number): string =>
  new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: 'UTC' }).format(time);
