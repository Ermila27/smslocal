import { redirect } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Trophy, ChevronRight, LayoutGrid } from 'lucide-react';
import { getAcademicShellData } from '@/modules/academic/data/get-academic-context';
import { AcademicRepository } from '@/infrastructure/supabase/repositories/academic.repository';
import { AcademicService } from '@/modules/academic/service/academic.service';
import { SupabaseGradingRepository } from '@/infrastructure/supabase/repositories/grading/grading.repository';
import { TeachingAssignmentRepository } from '@/infrastructure/supabase/repositories/assignment.repository';
import { AssessmentRepository } from '@/infrastructure/supabase/repositories/assessment.repository';
import { EnrollmentRepository } from '@/infrastructure/supabase/repositories/enrollment.repository';
import { GradingResultService } from '@/modules/grading/service/grading-result.service';
import { createSupabaseServerClient } from '@/infrastructure/supabase/server';
import { AuthService } from '@/modules/auth/service/auth.service';
import { Badge } from '@/shared/components/ui/badge';

const getGradingResultService = () => {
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

export default async function TermResultsPage({
  params,
  searchParams,
}: {
  params: Promise<{ gradeId: string; sectionId: string; termId: string }>;
  searchParams: Promise<{ year?: string }>;
}) {
  const { gradeId, sectionId, termId } = await params;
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

  const academicRepo = new AcademicRepository();
  const academicService = new AcademicService(academicRepo);
  const [grade, section, term] = await Promise.all([
    academicService.getGradeById(gradeId),
    academicService.getSectionById(sectionId),
    academicRepo.getTermById(termId),
  ]);

  if (!grade) redirect(`/admin/operations?year=${yearId}`);
  if (!section || !term) redirect(withYear(`/admin/operations/grades/${gradeId}`, yearId));
  if (section.grade_id !== gradeId || section.academic_year_id !== yearId) {
    redirect(withYear(`/admin/operations/grades/${gradeId}`, yearId));
  }
  if (term.academic_year_id !== yearId) {
    redirect(withYear(`/admin/operations/grades/${gradeId}`, yearId));
  }

  const service = getGradingResultService();
  let results: Awaited<ReturnType<typeof service.getTermResults>> = [];
  let fetchError: string | null = null;

  try {
    results = await service.getTermResults(sectionId, termId);
  } catch (e) {
    fetchError = e instanceof Error ? e.message : 'Failed to load results';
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
            <span className="text-slate-900 font-bold">Term {term.term_number} Results</span>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto p-6 space-y-6">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Term {term.term_number} Results</h1>
          <p className="text-sm text-slate-500 mt-1">
            {grade.level_name} — Section {section.label}
            <span className="mx-2">·</span>
            {selectedYear.label}
          </p>
        </div>

        {fetchError ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-center">
            <p className="text-sm text-amber-700">{fetchError}</p>
            <Link
              href={withYear(`/admin/operations/grades/${grade.id}/sections/${section.id}/review`, yearId)}
              className="mt-3 inline-block text-sm font-medium text-amber-800 underline"
            >
              Go to Readiness Review
            </Link>
          </div>
        ) : results.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
            <Trophy className="h-8 w-8 text-slate-300 mx-auto mb-3" />
            <p className="text-sm font-medium text-slate-500">No results found for this term.</p>
            <p className="text-xs text-slate-400 mt-1">
              Results are generated after finalization from the Readiness Review page.
            </p>
            <Link
              href={withYear(`/admin/operations/grades/${grade.id}/sections/${section.id}/review`, yearId)}
              className="mt-4 inline-block text-sm font-medium text-slate-600 underline"
            >
              Go to Readiness Review
            </Link>
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 overflow-hidden bg-white">
            <div className="flex items-center gap-2 bg-slate-50 px-4 py-2.5 border-b border-slate-200">
              <Trophy className="h-4 w-4 text-slate-600" />
              <h3 className="text-sm font-semibold text-slate-800">Finalized Results</h3>
              <Badge variant="success" className="ml-auto text-[10px]">
                {results.length} students
              </Badge>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-white border-b border-slate-200 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="px-4 py-2 w-12 text-center">#</th>
                    <th className="px-4 py-2">Student</th>
                    <th className="px-4 py-2 text-right">Average</th>
                    <th className="px-4 py-2 text-center">Subjects</th>
                    <th className="px-4 py-2 text-right">Finalized</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {results.map((r) => (
                    <tr key={r.enrollmentId} className="hover:bg-slate-50">
                      <td className="px-4 py-2 text-center text-slate-400 font-medium">{r.rank}</td>
                      <td className="px-4 py-2 text-slate-800 font-medium">{r.studentName}</td>
                      <td className="px-4 py-2 text-right font-semibold text-emerald-600">
                        {r.average.toFixed(2)}
                      </td>
                      <td className="px-4 py-2 text-center text-slate-500">{r.totalSubjects}</td>
                      <td className="px-4 py-2 text-right text-xs text-slate-400">
                        {new Date(r.finalizedAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
