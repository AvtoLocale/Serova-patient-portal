import { Avatar } from '@/components/ui/Avatar';
import { careTeam } from '@/lib/case';

// The surname's initial, so the two Vances share a "V".
const initial = (name: string) => name.trim().split(/\s+/).slice(-1)[0]?.charAt(0) ?? '';

/** Who looks after Gordon, from the record's care team. */
export function CareTeam() {
  return (
    <section className="flex flex-col gap-4 py-12" aria-labelledby="team-title">
      <h2 id="team-title" className="text-control leading-[calc(24/14)]">
        Your care team
      </h2>
      {/* One row, each person split from the next by a hairline. */}
      <ul className="flex flex-wrap items-center gap-x-8 gap-y-4 max-2xl:flex-col max-2xl:items-start">
        {careTeam.map((person) => (
          <li
            key={person.name}
            className="flex min-w-0 items-center gap-4 border-rule not-last:border-r not-last:pr-12 max-2xl:not-last:border-r-0 max-2xl:not-last:pr-0"
          >
            <Avatar size="lg">{initial(person.name)}</Avatar>
            <span className="flex min-w-0 flex-col">
              <span className="text-control leading-[calc(24/14)]">{person.name}</span>
              <span className="text-label leading-[1.35] text-ink-muted">
                {person.role}
                {'organization' in person && person.organization ? `, ${person.organization}` : ''}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
