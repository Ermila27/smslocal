import { redirect } from 'next/navigation';
import { getAcademicShellData } from '@/modules/academic/data/get-academic-context';
import { SubjectRepository } from '@/infrastructure/supabase/repositories/subject.repository';
import { SubjectService } from '@/modules/academic/service/subject.service';
import { GradeSubjectsView } from './grade-subjects-view';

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
  if (!yearId) redirect('/admin/operations');

  if (!allYears.some(y => y.id === yearId)) redirect('/admin/operations');

  const repository = new SubjectRepository();
  const service = new SubjectService(repository);

  const pageData = await service.getGradeSubjectsPageData(gradeId, yearId);
  if (!pageData) redirect(withYear('/admin/operations/grades', yearId));

  const selectedYear = allYears.find(y => y.id === yearId)!;

  return (
    <GradeSubjectsView
      gradeId={gradeId}
      yearId={yearId}
      selectedYearLabel={selectedYear.label}
      initialData={pageData}
    />
  );
}
