import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getAcademicShellData } from '@/modules/academic/data/get-academic-context';
import { Users, Plus, ArrowLeft, ChevronRight, LayoutGrid } from 'lucide-react';

function withYear(path: string, yearId: string): string {
  return `${path}?year=${yearId}`;
}

export default async function OperationsEnrollmentsPage({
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
              <span className="text-slate-900 font-semibold">Student Enrollment</span>
            </nav>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-6">
        <div className="mb-6">
          <h1 className="text-xl font-semibold text-slate-900">Student Enrollment</h1>
          <p className="text-sm text-slate-500 mt-1">{selectedYear.label}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Link
            href={withYear('/admin/operations/enrollments/new', yearId)}
            className="block rounded-lg border border-slate-200 bg-white p-5 hover:border-indigo-200 hover:shadow-md transition-all group"
          >
            <div className="flex items-center gap-3 mb-3">
              <div className="h-10 w-10 rounded-lg bg-indigo-50 flex items-center justify-center group-hover:bg-indigo-600 transition-colors">
                <Plus className="h-5 w-5 text-indigo-600 group-hover:text-white transition-colors" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-900 group-hover:text-indigo-700 transition-colors text-sm">New Enrollment</h3>
                <span className="text-[10px] font-medium text-emerald-600 uppercase tracking-wider">Active</span>
              </div>
            </div>
            <p className="text-xs text-slate-500">Register a student into a section for this academic year</p>
            <div className="mt-3 flex items-center text-xs font-medium text-indigo-600 group-hover:text-indigo-700">
              <span>Open</span>
              <ChevronRight className="h-3 w-3 ml-1 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </Link>
        </div>

        <div className="mt-8 bg-white rounded-lg border border-slate-200 p-8 text-center">
          <Users className="h-12 w-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-slate-900 mb-2">Enrollment Management</h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Enroll students into sections, view enrollment history, and manage student placement.
            Use the New Enrollment form to get started.
          </p>
        </div>
      </div>
    </div>
  );
}
