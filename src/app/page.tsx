import { CareCalendar } from '@/components/home/CareCalendar';
import { CareTeam } from '@/components/home/CareTeam';
import { Feed } from '@/components/home/Feed';
import { Milestones } from '@/components/home/Milestones';
import { Stats } from '@/components/home/Stats';

// Overview, in the order it should be read: what's needed from me and what my
// team said, the few figures that matter, where I am in my treatment, how the
// case got here, then who looks after me. The measurements are on Results and the lab data is on
// Molecular profile.
//
// The blocks stack with no gap of their own: the stats row and the care team
// carry their own space above and below.
export default function OverviewPage() {
  return (
    <div className="page flex flex-col py-12 *:min-w-0 max-sm:py-8">
      <Feed />
      <Stats />
      <CareCalendar />
      <Milestones />
      <CareTeam />
    </div>
  );
}
