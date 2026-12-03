import type { Metadata, Viewport } from 'next';
import { Martian_Mono, TASA_Orbiter } from 'next/font/google';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { ResetOnQuery } from '@/components/ResetOnQuery';
import './globals.css';

// One weight of each. The system has no bold.
const orbiter = TASA_Orbiter({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-orbiter',
  adjustFontFallback: false,
  display: 'swap',
});

const martian = Martian_Mono({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-martian',
  display: 'swap',
});

export const metadata: Metadata = {
  title: { default: 'Overview', template: '%s · Serova' },
  description: 'A patient portal prototype built on a fictional case.',
  robots: { index: false, follow: false },
};

// Light only. The browser chrome matches the page ground.
export const viewport: Viewport = {
  themeColor: '#f6f6f2',
  colorScheme: 'only light',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={`${orbiter.variable} ${martian.variable}`}>
      <body>
        <a
          href="#main"
          className="absolute -top-25 left-margin z-30 rounded-full bg-ink px-4 py-2.5 text-ground no-underline focus:top-3"
        >
          Skip to content
        </a>
        <Header />
        <main id="main">{children}</main>
        <Footer />
        <ResetOnQuery />
      </body>
    </html>
  );
}
