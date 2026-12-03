import type { Metadata } from 'next';
import { RequestFlow } from '@/components/request/RequestFlow';

export const metadata: Metadata = { title: 'Send your scan report' };

// A narrow, focused column under the header.
export default function RequestPage() {
  return (
    <div className="mx-auto w-full max-w-[calc(var(--container-form)_+_2_*_var(--spacing-margin))] px-margin pt-12 pb-18 max-sm:pt-8 max-sm:pb-12">
      <RequestFlow />
    </div>
  );
}
