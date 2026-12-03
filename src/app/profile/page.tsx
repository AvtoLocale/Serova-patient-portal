import type { Metadata } from 'next';
import { ProfileViews } from '@/components/profile/ProfileViews';

export const metadata: Metadata = { title: 'Molecular profile' };

export default function ProfilePage() {
  return <ProfileViews />;
}
