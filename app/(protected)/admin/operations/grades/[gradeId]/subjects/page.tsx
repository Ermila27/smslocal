import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getAcademicShellData } from '@/modules/academic/data/get-academic-context';
import { getGradeAction } from '@/modules/academic/actions/academic.actions';
import { GradeSubjectsView } from './grade-subjects-view';
import { Loader2 } from 'lucide-react';

function withYear(path: string, yearId: string): string {
  return `${path}?year=${yearId}`;
}

export default async function OperationsGradeSubjectsPage({
  params,
  searchParams,
}: {
  params: Promise<{ gradeId: string }>;
  searchParams: Promise<{ year?: string }>;
}) {
  const { gradeId } = await params;
  const { year } = await searchParams;
  const { allYears, currentYear } = await getAcademicShellData();

  const yearId = year || currentYear?.id;
  if (!yearId) {
    redirect('/admin/operations');
  }

  const isValid = allYears.some(y => y.id === yearId);
  if (!isValid) {
    redirect('/admin/operations');
  }

  const gradeResult = await getGradeAction(gradeId);
  if (!gradeResult.success || !gradeResult.data) {
    redirect(withYear('/admin/operations/grades', yearId));
  }

  return (
    <Suspense fallback={
      <div className="flex items-center justify-center h-screen bg-slate-50">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-500 mx-auto mb-3" />
          <p className="text-sm text-slate-500">Loading curriculum details...</p>
        </div>
      </div>
    }>
      <GradeSubjectsView />
    </Suspense>
  );
}
