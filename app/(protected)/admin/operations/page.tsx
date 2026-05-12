import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getAcademicShellData } from '@/modules/academic/data/get-academic-context';
import { AcademicService } from '@/modules/academic/service/academic.service';
import { AcademicRepository } from '@/infrastructure/supabase/repositories/academic.repository';
import { LayoutGrid, BookOpen, Users, GraduationCap, ClipboardCheck, ChevronRight, School, UserPlus } from 'lucide-react';

const repository = new AcademicRepository();
const service = new AcademicService(repository);

function withYear(path: string, yearId: string): string {
  return `${path}?year=${yearId}`;
}

function phaseBadgeColor(phase: string | null): string {
  switch (phase) {
    case 'PLANNING': return 'bg-slate-100 text-slate-700';
    case 'REGISTRATION': return 'bg-blue-50 text-blue-700';
    case 'ACTIVE': return 'bg-emerald-50 text-emerald-700';
    case 'FINALIZED': return 'bg-amber-50 text-amber-700';
    case 'ARCHIVED': return 'bg-slate-100 text-slate-500';
    default: return 'bg-slate-100 text-slate-600';
  }
}

interface ModuleCard {
  id: string;
  label: string;
  description: string;
  icon: React.ElementType;
  href: string | null;
  status: 'active' | 'coming_soon';
}

const MODULES: ModuleCard[] = [
  {
    id: 'grades',
    label: 'Grade Workspace',
    description: 'Manage sections, curriculum mapping, and teaching assignments',
    icon: School,
    href: null,
    status: 'active',
  },
  {
    id: 'enrollment',
    label: 'Student Enrollment',
    description: 'Register students, assign to sections, manage transfers',
    icon: UserPlus,
    href: null,
    status: 'coming_soon',
  },
  {
    id: 'teaching',
    label: 'Teaching & Staff',
    description: 'Assign teachers, manage workloads, view schedules',
    icon: ClipboardCheck,
    href: null,
    status: 'coming_soon',
  },
  {
    id: 'marks',
    label: 'Marks & Grading',
    description: 'Record assessments, compute averages, generate reports',
    icon: GraduationCap,
    href: null,
    status: 'coming_soon',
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
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center max-w-md px-6">
          <LayoutGrid size={24} className="text-indigo-600 mx-auto mb-4" />
          <h1 className="text-xl font-semibold text-slate-900">Operations Workspace</h1>
          <p className="text-sm text-slate-500 mt-2">
            No academic years configured yet. Create your first year to get started.
          </p>
          <Link
            href="/admin/academic/setup/years"
            className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 transition-colors mt-6"
          >
            Create Academic Year
          </Link>
        </div>
      </div>
    );
  }

  // No year selected → force picker, never auto-redirect
  if (!selectedYearId) {
    return (
      <div className="min-h-screen bg-slate-50 p-6">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-2xl font-semibold text-slate-900 mb-2">Operations Workspace</h1>
          <p className="text-sm text-slate-500 mb-6">Select an academic year to begin</p>
          <div className="grid gap-3">
            {allYears.map((year) => (
              <Link
                key={year.id}
                href={`/admin/operations?year=${year.id}`}
                className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-5 py-4 transition-all hover:border-slate-300 hover:shadow-sm group"
              >
                <div className="flex items-center gap-4">
                  <div className="flex flex-col">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-slate-900">{year.label}</span>
                      {year.is_current && (
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">Current</span>
                      )}
                    </div>
                    <span className={`inline-flex mt-1 text-[10px] font-medium ${phaseBadgeColor(year.status)}`}>
                      {year.status ?? 'Unknown'}
                    </span>
                  </div>
                </div>
                <ChevronRight size={16} className="text-slate-300 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const isValid = allYears.some(y => y.id === selectedYearId);
  if (!isValid) {
    redirect('/admin/operations');
  }

  const selectedYear = allYears.find(y => y.id === selectedYearId)!;
  const [grades] = await Promise.all([
    service.getAllGrades(),
  ]);

  // For the grades module, build the actual href
  const modules = MODULES.map(m => {
    if (m.id === 'grades') {
      return { ...m, href: withYear('/admin/operations/grades', selectedYearId) };
    }
    if (m.id === 'enrollment') {
      return { ...m, href: withYear('/admin/operations/enrollments', selectedYearId), status: 'active' as const };
    }
    return m;
  });

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="border-b border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-5">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-slate-900">{selectedYear.label}</h1>
              <div className="flex items-center gap-2 mt-1">
                {selectedYear.status && (
                  <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${phaseBadgeColor(selectedYear.status)}`}>
                    <span className="h-1.5 w-1.5 rounded-full bg-current opacity-40" />
                    {selectedYear.status}
                  </span>
                )}
                {selectedYear.is_current && (
                  <span className="inline-flex items-center gap-1 text-xs text-emerald-600 font-medium">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Current
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-6">
        <div className="mb-6">
          <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider">Operational Modules</h2>
          <p className="text-xs text-slate-400 mt-0.5">Select a module to manage for {selectedYear.label}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {modules.map((mod) => {
            const Icon = mod.icon;
            const isActive = mod.status === 'active' && mod.href;

            if (!isActive) {
              return (
                <div
                  key={mod.id}
                  className="block rounded-lg border border-slate-200 bg-white p-5 opacity-50 cursor-not-allowed"
                >
                  <div className="flex items-center gap-3 mb-3">
                    <div className="h-10 w-10 rounded-lg bg-slate-100 flex items-center justify-center">
                      <Icon className="h-5 w-5 text-slate-400" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-500 text-sm">{mod.label}</h3>
                      <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">Coming Soon</span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-400">{mod.description}</p>
                </div>
              );
            }

            return (
              <Link
                key={mod.id}
                href={mod.href!}
                className="block rounded-lg border border-slate-200 bg-white p-5 hover:border-indigo-200 hover:shadow-md transition-all group"
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="h-10 w-10 rounded-lg bg-indigo-50 flex items-center justify-center group-hover:bg-indigo-600 transition-colors">
                    <Icon className="h-5 w-5 text-indigo-600 group-hover:text-white transition-colors" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900 group-hover:text-indigo-700 transition-colors text-sm">{mod.label}</h3>
                    <span className="text-[10px] font-medium text-emerald-600 uppercase tracking-wider">Active</span>
                  </div>
                </div>
                <p className="text-xs text-slate-500">{mod.description}</p>
                <div className="mt-3 flex items-center text-xs font-medium text-indigo-600 group-hover:text-indigo-700">
                  <span>Open</span>
                  <ChevronRight className="h-3 w-3 ml-1 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>

        {grades.length > 0 && (
          <div className="mt-8">
            <div className="border-t border-slate-200 pt-6">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Quick Access — Grades</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                {grades.map((grade) => (
                  <Link
                    key={grade.id}
                    href={withYear(`/admin/operations/grades/${grade.id}`, selectedYearId)}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:border-indigo-200 hover:bg-indigo-50/30 transition-all text-sm text-slate-700 hover:text-indigo-700"
                  >
                    <BookOpen className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span className="truncate">{grade.level_name}</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
