import { redirect } from 'next/navigation';
import { getAcademicShellData } from '@/modules/academic/data/get-academic-context';
import { getGradeAction } from '@/modules/academic/actions/academic.actions';
import { OperationGradeView } from './operation-grade-view';

function withYear(path: string, yearId: string): string {
  return `${path}?year=${yearId}`;
}

export default async function OperationGradePage({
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

  const selectedYear = allYears.find(y => y.id === yearId)!;

  return (
    <OperationGradeView
      gradeId={gradeId}
      yearId={yearId}
      selectedYearLabel={selectedYear.label}
    />
  );
}
