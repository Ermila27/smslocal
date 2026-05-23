import { cache } from 'react';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getAcademicShellData } from '@/modules/academic/data/get-academic-context';
import { AcademicRepository } from '@/infrastructure/supabase/repositories/academic.repository';
import { AcademicService } from '@/modules/academic/service/academic.service';
import {
  Users, GraduationCap,
  UserPlus, ChevronRight, ChevronLeft, School, Inbox, Calendar,
} from 'lucide-react';

const getCachedGrades = cache(async () => {
  const repository = new AcademicRepository();
  const service = new AcademicService(repository);
  return service.getAllGrades();
});

function withYear(path: string, yearId: string): string {
  return `${path}?year=${yearId}`;
}

const MODULES = [
  {
    id: 'grades',
    label: 'Grade Workspace',
    description: 'Manage sections and curriculum mapping',
    icon: School,
    getHref: (yearId: string) => `/admin/operations?year=${yearId}&module=grades`,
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

async function InlineGradesView({ yearId }: { yearId: string }) {
  const grades = await getCachedGrades();

  return (
    <>
      <div className="flex items-center gap-2 mb-6">
        <Link
          href={`/admin/operations?year=${yearId}`}
          className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-700 transition-colors"
        >
          <ChevronLeft className="h-3 w-3" />
          Back to Modules
        </Link>
        <span className="text-xs text-slate-300">/</span>
        <h2 className="text-xs font-medium text-slate-800">Grade Workspace</h2>
      </div>

      {grades.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {grades.map((grade) => (
            <Link
              key={grade.id}
              href={withYear(`/admin/operations/grades/${grade.id}`, yearId)}
              className="flex items-center justify-between p-4 rounded-lg border border-slate-200 bg-white hover:border-indigo-300 hover:shadow-sm transition-all group"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-indigo-50 flex items-center justify-center">
                  <School className="h-4 w-4 text-indigo-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-900">{grade.level_name}</p>
                  <p className="text-[10px] text-slate-400">{grade.education_level || 'Not specified'}</p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-slate-500 transition-colors" />
            </Link>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-16 text-center border rounded-lg border-slate-200">
          <School className="h-8 w-8 text-slate-300 mb-2" />
          <p className="text-sm font-medium text-slate-900">No grades configured</p>
          <p className="text-xs text-slate-400 mt-1">Set up grades in Academic Setup first</p>
          <Link
            href="/admin/academic/setup/grades"
            className="inline-block mt-3 text-xs font-medium text-indigo-600 hover:underline"
          >
            Configure grades →
          </Link>
        </div>
      )}
    </>
  );
}

export default async function OperationsPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string; module?: string }>;
}) {
  const { allYears, currentYear } = await getAcademicShellData();
  const { year: selectedYearId, module: selectedModule } = await searchParams;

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
    if (currentYear) {
      redirect(`/admin/operations?year=${currentYear.id}`);
    }
    // No active year — force user to pick one via the top-bar dropdown
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 mx-auto mb-4 rounded-full flex items-center justify-center bg-amber-50">
            <Calendar className="h-5 w-5 text-amber-600" />
          </div>
          <h2 className="text-sm font-medium text-slate-900">No active academic year</h2>
          <p className="text-xs text-slate-400 mt-1 max-w-sm">
            Select an academic year from the dropdown above to access operations.
          </p>
        </div>
      </div>
    );
  }

  const isValid = allYears.some(y => y.id === selectedYearId);
  if (!isValid) redirect('/admin/operations');

  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      {selectedModule === 'grades' ? (
        <InlineGradesView yearId={selectedYearId} />
      ) : (
        <>
          <h2 className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-3">Modules</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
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
        </>
      )}
    </div>
  );
}
