import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getAcademicShellData } from '@/modules/academic/data/get-academic-context';
import { AcademicRepository } from '@/infrastructure/supabase/repositories/academic.repository';
import { AcademicService } from '@/modules/academic/service/academic.service';
import { createSupabaseServerClient } from '@/infrastructure/supabase/server';
import { AuthService } from '@/modules/auth/service/auth.service';
import { SupabaseGradingRepository } from '@/infrastructure/supabase/repositories/grading/grading.repository';
import { TeachingAssignmentRepository } from '@/infrastructure/supabase/repositories/assignment.repository';
import { AssessmentRepository } from '@/infrastructure/supabase/repositories/assessment.repository';
import { EnrollmentRepository } from '@/infrastructure/supabase/repositories/enrollment.repository';
import { GradingResultService } from '@/modules/grading/service/grading-result.service';
import { handleError, type AppErrorResult } from '@/core/errors';
import { TermsView } from './terms-view';
import { ArrowLeft, LayoutGrid, ChevronRight, Layers } from 'lucide-react';
import type { SectionReviewResult } from '@/modules/grading/types/grading-review.types';
import type { TermReviewOverview } from '@/modules/grading/types/grading-review.types';

const academicRepo = new AcademicRepository();
const academicService = new AcademicService(academicRepo);

const getGradingService = () => {
  return new GradingResultService(
    new SupabaseGradingRepository(),
    new TeachingAssignmentRepository(),
    new AcademicRepository(),
    new AssessmentRepository(),
    new EnrollmentRepository(),
  );
};

function withYear(path: string, yearId: string): string {
  const [base, query] = path.split('?');
  const params = new URLSearchParams(query);
  params.set('year', yearId);
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
}

export default async function SectionTermsPage({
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
  if (!yearId) redirect('/admin/operations');
  if (!allYears.some(y => y.id === yearId)) redirect('/admin/operations');
  const selectedYear = allYears.find(y => y.id === yearId)!;

  const supabase = await createSupabaseServerClient();
  const authService = new AuthService(supabase);
  const currentUser = await authService.getCurrentUser();
  if (!currentUser || currentUser.role !== 'admin') {
    redirect('/login');
  }

  const [grade, section] = await Promise.all([
    academicService.getGradeById(gradeId),
    academicService.getSectionById(sectionId),
  ]);

  if (!grade) redirect(`/admin/operations?year=${yearId}`);
  if (!section) redirect(withYear(`/admin/operations/grades/${gradeId}`, yearId));
  if (section.grade_id !== gradeId || section.academic_year_id !== yearId) {
    redirect(withYear(`/admin/operations/grades/${gradeId}`, yearId));
  }

  let terms: TermReviewOverview[] = [];
  let fetchError: AppErrorResult | null = null;

  try {
    const gradingService = getGradingService();
    const review = await gradingService.reviewSection(sectionId);
    terms = review.terms;
  } catch (error) {
    fetchError = handleError(error);
  }

  return (
    <div className="bg-slate-50 min-h-screen">
      <div className="bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between sticky top-12 z-10">
        <div className="flex items-center gap-4">
          <Link
            href={withYear(`/admin/operations/grades/${grade.id}/sections/${section.id}`, yearId)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <LayoutGrid className="h-4 w-4" />
            <Link href={withYear('/admin/operations', yearId)} className="hover:text-slate-900">Operations</Link>
            <ChevronRight className="h-3 w-3" />
            <Link href={withYear(`/admin/operations/grades/${grade.id}`, yearId)} className="hover:text-slate-900">{grade.level_name}</Link>
            <ChevronRight className="h-3 w-3" />
            <Link href={withYear(`/admin/operations/grades/${grade.id}/sections/${section.id}`, yearId)} className="hover:text-slate-900">Section {section.label}</Link>
            <ChevronRight className="h-3 w-3" />
            <span className="text-slate-900 font-bold flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5" />
              Term Management
            </span>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto p-6">
        <TermsView
          terms={terms}
          error={fetchError}
          gradeName={grade.level_name}
          sectionLabel={section.label}
          selectedYearLabel={selectedYear.label}
          gradeId={gradeId}
          sectionId={section.id}
          yearId={yearId}
        />
      </div>
    </div>
  );
}
