import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getAcademicShellData } from '@/modules/academic/data/get-academic-context';
import { getGradeAction, getSectionAction } from '@/modules/academic/actions/academic.actions';
import type { Grade, Section } from '@/modules/academic/types/academic.types';
import { SectionDetailsView } from './section-details-view';
import { Loader2 } from 'lucide-react';

function withYear(path: string, yearId: string): string {
  return `${path}?year=${yearId}`;
}

export default async function OperationsSectionDetailsPage({
  params,
  searchParams,
}: {
  params: Promise<{ gradeId: string; sectionId: string }>;
  searchParams: Promise<{ year?: string }>;
}) {
  const { gradeId, sectionId } = await params;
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

  const selectedYear = allYears.find(y => y.id === yearId)!;

  const [gradeResult, sectionResult] = await Promise.all([
    getGradeAction(gradeId),
    getSectionAction(sectionId),
  ]);

  if (!gradeResult.success || !gradeResult.data) {
    redirect(withYear('/admin/operations/grades', yearId));
  }

  if (!sectionResult.success || !sectionResult.data) {
    redirect(withYear(`/admin/operations/grades/${gradeId}`, yearId));
  }

  const grade = gradeResult.data as Grade;
  const section = sectionResult.data as Section;

  if (section.grade_id !== gradeId) {
    redirect(withYear(`/admin/operations/grades/${gradeId}`, yearId));
  }

  if (section.academic_year_id !== yearId) {
    redirect(withYear(`/admin/operations/grades/${gradeId}`, yearId));
  }

  return (
    <Suspense fallback={
      <div className="flex items-center justify-center h-screen bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
      </div>
    }>
      <SectionDetailsView
        grade={grade}
        section={section}
        selectedYearLabel={selectedYear.label}
      />
    </Suspense>
  );
}
