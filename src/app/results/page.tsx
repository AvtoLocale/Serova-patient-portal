import type { Metadata } from 'next';
import { BloodPanel, ImmunePanel, ScansPanel } from '@/components/results/sections';
import { PageFrame } from '@/components/shell/PageFrame';
import { blood } from '@/lib/case';
import { formatDay } from '@/lib/dates';

export const metadata: Metadata = { title: 'Results' };

const latest = blood.results[blood.results.length - 1]!;

export default function ResultsPage() {
  return (
    <PageFrame
      title="Your results"
      intro={{
        lead: `Your monitoring tests up to ${formatDay(latest.date)}.`,
        rest: "Your team reads them together with your scans and your treating team's assessment. On their own, they can't show how the cancer is responding.",
      }}
    >
      <BloodPanel />
      <ImmunePanel />
      <ScansPanel />
    </PageFrame>
  );
}
