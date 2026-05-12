import {
  getSectionTeachingOverviewForCurrentTermAction,
  getTeacherOptionsForTermAction,
} from '@/modules/assignments/actions/assignment.actions';
import type { TeacherOption } from '@/modules/assignments/types';

import { redirect } from 'next/navigation';
import { getAcademicShellData } from '@/modules/academic/data/get-academic-context';
import { getGradeAction, getSectionAction } from '@/modules/academic/actions/academic.actions';

import { TeachingAssignmentClient } from './components/teaching-assignment-client';

function withYear(path: string, yearId: string): string {
  return `${path}?year=${yearId}`;
}

interface PageProps {
  params: Promise<{
    gradeId: string;
    sectionId: string;
  }>;
  searchParams: Promise<{ year?: string }>;
}

export default async function OperationsTeachingAssignmentPage(
  props: PageProps
) {
  const params = await props.params;
  const { year: selectedYearId } = await props.searchParams;
  const { allYears, currentYear } = await getAcademicShellData();

  const yearId = selectedYearId || currentYear?.id;
  if (!yearId) {
    redirect('/admin/operations');
  }

  const isValid = allYears.some(y => y.id === yearId);
  if (!isValid) {
    redirect('/admin/operations');
  }

  const gradeResult = await getGradeAction(params.gradeId);
  if (!gradeResult.success || !gradeResult.data) {
    redirect(withYear('/admin/operations/grades', yearId));
  }

  const sectionResult = await getSectionAction(params.sectionId);
  if (!sectionResult.success || !sectionResult.data) {
    redirect(withYear(`/admin/operations/grades/${params.gradeId}`, yearId));
  }

  const section = sectionResult.data;

  if (section.grade_id !== params.gradeId) {
    redirect(withYear(`/admin/operations/grades/${params.gradeId}`, yearId));
  }

  if (section.academic_year_id !== yearId) {
    redirect(withYear(`/admin/operations/grades/${params.gradeId}`, yearId));
  }

  const overviewResult =
    await getSectionTeachingOverviewForCurrentTermAction(
      params.sectionId
    );

  if (!overviewResult.success || !overviewResult.data) {
    return (
      <div className="min-h-screen bg-slate-50 p-6">
        <div className="max-w-2xl mx-auto mt-12">
          <div className="rounded-xl border bg-white p-8 text-center">
            <h2 className="text-lg font-semibold text-slate-900">
              Teaching Assignments
            </h2>
            <p className="text-sm text-slate-500 mt-2">
              {overviewResult.error?.code === 'NOT_FOUND'
                ? 'This section does not have any active terms configured. Please ensure the academic year has at least one active term.'
                : overviewResult.error?.message || 'Unable to load teaching assignments at this time.'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const teacherOptionsResult = await getTeacherOptionsForTermAction(
    overviewResult.data.term.id
  );

  return (
    <TeachingAssignmentClient
      overview={overviewResult.data}
      teachers={teacherOptionsResult.success ? (teacherOptionsResult.data as TeacherOption[]) : []}
    />
  );
}
