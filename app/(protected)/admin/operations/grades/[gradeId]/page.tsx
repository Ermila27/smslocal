import { redirect } from 'next/navigation';
import { getAcademicShellData } from '@/modules/academic/data/get-academic-context';
import { AcademicRepository } from '@/infrastructure/supabase/repositories/academic.repository';
import { AcademicService } from '@/modules/academic/service/academic.service';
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
  if (!yearId) redirect('/admin/operations');

  if (!allYears.some(y => y.id === yearId)) redirect('/admin/operations');

  const repository = new AcademicRepository();
  const service = new AcademicService(repository);

  const [grade, sections] = await Promise.all([
    service.getGradeById(gradeId),
    service.getSectionsByGrade(gradeId, yearId),
  ]);

  if (!grade) redirect(withYear('/admin/operations/grades', yearId));

  const selectedYear = allYears.find(y => y.id === yearId)!;

  return (
    <OperationGradeView
      gradeId={gradeId}
      yearId={yearId}
      selectedYearLabel={selectedYear.label}
      initialGrade={grade}
      initialSections={sections}
    />
  );
}
