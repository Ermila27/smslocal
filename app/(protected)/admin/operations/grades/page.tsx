import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getAcademicShellData } from '@/modules/academic/data/get-academic-context';
import { AcademicService } from '@/modules/academic/service/academic.service';
import { AcademicRepository } from '@/infrastructure/supabase/repositories/academic.repository';
import { BookOpen, ChevronRight, School, ArrowLeft, LayoutGrid } from 'lucide-react';

const repository = new AcademicRepository();
const service = new AcademicService(repository);

function withYear(path: string, yearId: string): string {
  return `${path}?year=${yearId}`;
}

export default async function OperationsGradesPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string }>;
}) {
  const { allYears, currentYear } = await getAcademicShellData();
  const { year: selectedYearId } = await searchParams;

  const yearId = selectedYearId || currentYear?.id;
  if (!yearId) {
    redirect('/admin/operations');
  }

  const isValid = allYears.some(y => y.id === yearId);
  if (!isValid) {
    redirect('/admin/operations');
  }

  const selectedYear = allYears.find(y => y.id === yearId)!;
  const [grades] = await Promise.all([
    service.getAllGrades(),
  ]);

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="border-b border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center gap-4">
            <Link
              href={withYear('/admin/operations', yearId)}
              className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <nav className="flex items-center gap-2 text-sm text-slate-500">
              <LayoutGrid className="h-4 w-4" />
              <Link href={withYear('/admin/operations', yearId)} className="hover:text-slate-700">Operations</Link>
              <ChevronRight className="h-3 w-3" />
              <span className="text-slate-900 font-semibold">Grade Workspace</span>
            </nav>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-6">
        <div className="mb-6">
          <h1 className="text-xl font-semibold text-slate-900">Grade Workspace</h1>
          <p className="text-sm text-slate-500 mt-1">{selectedYear.label}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {grades.map((grade) => (
            <Link
              key={grade.id}
              href={withYear(`/admin/operations/grades/${grade.id}`, yearId)}
              className="block rounded-lg border border-slate-200 bg-white p-5 hover:border-indigo-200 hover:shadow-md transition-all group"
            >
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-indigo-50 flex items-center justify-center group-hover:bg-indigo-600 transition-colors">
                  <School className="h-5 w-5 text-indigo-600 group-hover:text-white transition-colors" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-slate-900 group-hover:text-indigo-700 transition-colors truncate">
                    {grade.level_name}
                  </h3>
                  <p className="text-xs text-slate-500 truncate">{grade.education_level || 'Not specified'}</p>
                </div>
                <ChevronRight className="h-4 w-4 text-slate-300 shrink-0 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </Link>
          ))}
        </div>

        {grades.length === 0 && (
          <div className="text-center py-16">
            <BookOpen className="h-12 w-12 text-slate-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-slate-900">No grades configured</h3>
            <p className="text-sm text-slate-500 mt-1">Set up grades in Academic Setup before using the workspace.</p>
            <Link
              href="/admin/academic/setup/grades"
              className="inline-flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-700 mt-4"
            >
              Go to Academic Setup
              <ChevronRight className="h-3 w-3" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
