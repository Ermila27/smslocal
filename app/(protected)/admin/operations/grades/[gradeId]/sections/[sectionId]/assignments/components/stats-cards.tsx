import type { SectionTeachingOverview } from '@/modules/assignments/types';

type Stats = SectionTeachingOverview['stats'];

interface Props {
  stats: Stats;
}

export function StatsCards({ stats }: Props) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
      <StatCard
        label="Total Subjects"
        value={stats.total_subjects}
      />
      <StatCard
        label="Assigned"
        value={stats.assigned_subjects}
      />
      <StatCard
        label="Missing"
        value={stats.missing_subjects}
        tone={stats.missing_subjects > 0 ? 'warning' : 'default'}
      />
      <StatCard
        label="Unique Teachers"
        value={stats.teachers_count}
      />
    </div>
  );
}

function StatCard({
  label,
  value,
  tone = 'default',
}: {
  label: string;
  value: number;
  tone?: 'default' | 'warning';
}) {
  return (
    <div className="border bg-white px-4 py-4 shadow-sm">
      <p className="text-xs font-medium uppercase text-slate-500">
        {label}
      </p>
      <p
        className={
          tone === 'warning'
            ? 'mt-2 text-2xl font-semibold text-amber-700'
            : 'mt-2 text-2xl font-semibold text-slate-950'
        }
      >
        {value}
      </p>
    </div>
  );
}
