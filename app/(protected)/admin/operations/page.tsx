import { cache } from 'react';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getAcademicShellData } from '@/modules/academic/data/get-academic-context';
import { AcademicRepository } from '@/infrastructure/supabase/repositories/academic.repository';
import { AcademicService } from '@/modules/academic/service/academic.service';
import {
  Users, GraduationCap,
  UserPlus, ChevronRight, School, Calendar,
  Inbox,
} from 'lucide-react';

const getCachedGrades = cache(async () => {
  const repository = new AcademicRepository();
  const service = new AcademicService(repository);
  return service.getAllGrades();
});

function withYear(path: string, yearId: string): string {
  return `${path}?year=${yearId}`;
}

const PHASE_CONFIG: Record<string, { label: string; bg: string; text: string }> = {
  PLANNING:     { label: 'Planning', bg: 'bg-slate-100', text: 'text-slate-600' },
  REGISTRATION: { label: 'Registration', bg: 'bg-blue-50', text: 'text-blue-700' },
  ACTIVE:       { label: 'Active', bg: 'bg-emerald-50', text: 'text-emerald-700' },
  FINALIZED:    { label: 'Finalized', bg: 'bg-amber-50', text: 'text-amber-700' },
  ARCHIVED:     { label: 'Archived', bg: 'bg-slate-100', text: 'text-slate-500' },
};

const MODULES = [
  {
    id: 'grades',
    label: 'Grade Workspace',
    description: 'Manage sections and curriculum mapping',
    icon: School,
    getHref: (yearId: string) => withYear('/admin/operations/grades', yearId),
    status: 'active' as const,
  },
  {
    id: 'enrollment',
    label: 'Student Enrollment',
    description: 'Register students and assign sections',
    icon: UserPlus,
    getHref: (yearId: string) => withYear('/admin/operations/enrollments', yearId),
    status: 'active' as const,
  },
  {
    id: 'teaching',
    label: 'Teaching Staff',
    description: 'Staff workload and scheduling',
    icon: Users,
    status: 'coming_soon' as const,
  },
  {
    id: 'marks',
    label: 'Grading Engine',
    description: 'Assessment and report generation',
    icon: GraduationCap,
    status: 'coming_soon' as const,
  },
];

export default async function OperationsPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string }>;
}) {
  const { allYears, currentYear } = await getAcademicShellData();
  const { year: selectedYearId } = await searchParams;

  if (allYears.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 mx-auto mb-4 rounded-full flex items-center justify-center bg-indigo-50">
            <Inbox className="h-5 w-5 text-indigo-600" />
          </div>
          <h2 className="text-sm font-medium text-slate-900">No academic years</h2>
          <p className="text-xs text-slate-400 mt-1">Create a year to get started</p>
          <Link
            href="/admin/academic/setup/years"
            className="inline-block mt-4 text-xs font-medium text-indigo-600 hover:underline transition-colors"
          >
            Create year →
          </Link>
        </div>
      </div>
    );
  }

  if (!selectedYearId) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-12">
        <div className="mb-8">
          <h1 className="text-base font-semibold text-slate-900">Operations</h1>
          <p className="text-xs text-slate-400 mt-1">Select an academic year</p>
        </div>

        <div className="space-y-2">
          {allYears.map((year) => {
            const phase = PHASE_CONFIG[year.status || 'PLANNING'];
            return (
              <Link
                key={year.id}
                href={`/admin/operations?year=${year.id}`}
                className="flex items-center justify-between p-4 rounded-lg border border-slate-200 bg-white hover:border-indigo-600 transition-colors group"
              >
                <div className="flex items-center gap-3">
                  <Calendar className="h-4 w-4 text-slate-400" />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-slate-900">{year.label}</span>
                      {year.is_current && (
                        <span className="text-[9px] font-medium px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700">Current</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={`text-[9px] font-medium px-1.5 py-0.5 rounded ${phase.bg} ${phase.text}`}>
                        {phase.label}
                      </span>
                    </div>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-slate-300 transition-transform group-hover:translate-x-0.5" />
              </Link>
            );
          })}
        </div>
      </div>
    );
  }

  const isValid = allYears.some(y => y.id === selectedYearId);
  if (!isValid) redirect('/admin/operations');

  const grades = await getCachedGrades();

  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        <div className="lg:col-span-2">
          <h2 className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-3">Modules</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {MODULES.map((mod) => {
              const Icon = mod.icon;
              const isActive = mod.status === 'active' && 'getHref' in mod;

              if (!isActive) {
                return (
                  <div
                    key={mod.id}
                    className="p-4 rounded-lg border border-slate-200 bg-white opacity-50"
                  >
                    <Icon className="h-4 w-4 text-slate-400 mb-2" />
                    <h3 className="text-sm font-medium text-slate-900">{mod.label}</h3>
                    <p className="text-xs text-slate-400 mt-1">{mod.description}</p>
                  </div>
                );
              }

              return (
                <Link
                  key={mod.id}
                  href={mod.getHref!(selectedYearId)}
                  className="p-4 rounded-lg border border-slate-200 bg-white hover:border-slate-300 transition-colors group"
                >
                  <Icon className="h-4 w-4 mb-2 text-indigo-600" />
                  <h3 className="text-sm font-medium text-slate-900">{mod.label}</h3>
                  <p className="text-xs text-slate-400 mt-1">{mod.description}</p>
                  <div className="mt-2 text-[10px] font-medium text-indigo-600">
                    Open →
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        <div>
          <h2 className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-3">Quick Access</h2>
          <div className="border border-slate-200 rounded-lg overflow-hidden bg-white">
            <div className="divide-y divide-slate-200">
              {grades.length > 0 ? (
                grades.map((grade) => (
                  <Link
                    key={grade.id}
                    href={withYear(`/admin/operations/grades/${grade.id}`, selectedYearId)}
                    className="flex items-center justify-between px-4 py-2.5 hover:bg-slate-50 transition-colors"
                  >
                    <span className="text-sm text-slate-900">{grade.level_name}</span>
                    <ChevronRight className="h-3 w-3 text-slate-300" />
                  </Link>
                ))
              ) : (
                <div className="px-4 py-6 text-center">
                  <p className="text-xs text-slate-400">No grades</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
