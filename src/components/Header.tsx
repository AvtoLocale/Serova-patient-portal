'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { patient } from '@/lib/case';
import { useRequestState } from '@/lib/request/store';
import { Logo } from './Logo';
import { Avatar } from './ui/Avatar';
import { segment, segmented } from './ui/recipes';

// Three places. The scan-report request is a task that starts on Overview,
// so it has no entry here.
const links = [
  { href: '/', label: 'Overview' },
  { href: '/results', label: 'Results' },
  { href: '/profile', label: 'Molecular profile' },
];

const initial = patient.name.trim().charAt(0).toUpperCase();

export function Header() {
  const pathname = usePathname();

  // A dot on Overview while the request is open, so it's visible from any
  // page. It reflects real state: it goes once a response is sent.
  const request = useRequestState();
  const requestOpen = request !== null && request.submission === null;

  return (
    <header className="sticky top-0 z-20 h-header bg-ground/88 backdrop-blur-[16px] backdrop-saturate-120">
      {/* Logo left, nav centered, initial right. On narrow phones the nav takes
          the free space, and on the narrowest the decorative initial goes so
          all three labels fit. */}
      <div className="page grid h-full grid-cols-[1fr_auto_1fr] items-center gap-x-4 max-sm:grid-cols-[auto_minmax(0,1fr)_auto] max-sm:gap-x-3 max-xs:grid-cols-[auto_minmax(0,1fr)]">
        {/* The wordmark gives way to the mark so the nav stays centered. */}
        <Link
          href="/"
          aria-label="Serova, overview"
          className="flex justify-self-start text-ink max-lg:w-6 max-lg:overflow-hidden"
        >
          <Logo className="h-6 w-auto max-lg:flex-none" />
        </Link>

        <nav
          aria-label="Main"
          className={segmented(
            'justify-self-center max-sm:max-w-full max-sm:scrollbar-none max-sm:overflow-x-auto max-xs:justify-self-end',
          )}
        >
          {links.map((link) => {
            const current =
              link.href === '/' ? pathname === '/' : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={current ? 'page' : undefined}
                className={segment(current, 'relative max-sm:px-3 max-xs:px-2.5')}
              >
                {link.label}
                {link.href === '/' && requestOpen && (
                  // Sits at the top-right of the label, inside the pill's padding.
                  <span className="absolute top-1.5 right-[11px] size-1 rounded-full bg-urgent max-sm:right-[7px] max-xs:right-[5px]">
                    <span className="sr-only">, one request open</span>
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* The patient's initial. Decorative: this is a single-patient portal. */}
        <Avatar className="justify-self-end max-xs:hidden">
          {initial}
        </Avatar>
      </div>
    </header>
  );
}
