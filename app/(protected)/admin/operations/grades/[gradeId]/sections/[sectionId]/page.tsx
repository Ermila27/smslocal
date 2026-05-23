import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getAcademicShellData } from '@/modules/academic/data/get-academic-context';
import { AcademicRepository } from '@/infrastructure/supabase/repositories/academic.repository';
import { AcademicService } from '@/modules/academic/service/academic.service';
import { EnrollmentRepository } from '@/infrastructure/supabase/repositories/enrollment.repository';
import { EnrollmentService } from '@/modules/enrollment/service/enrollment.service';
import {
  ArrowLeft, LayoutGrid, ChevronRight, Layers, Users, Calendar,
  UserPlus, ExternalLink, ClipboardCheck,
} from 'lucide-react';

const academicRepo = new AcademicRepository();
const academicService = new AcademicService(academicRepo);
const enrollmentRepo = new EnrollmentRepository();
const enrollmentService = new EnrollmentService(enrollmentRepo, academicRepo);

function withYear(path: string, yearId: string): string {
  const [base, query] = path.split('?');
  const params = new URLSearchParams(query);
  params.set('year', yearId);
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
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
  if (!yearId) redirect('/admin/operations');

  if (!allYears.some(y => y.id === yearId)) redirect('/admin/operations');

  const selectedYear = allYears.find(y => y.id === yearId)!;

  const [grade, section, enrolledStudents] = await Promise.all([
    academicService.getGradeById(gradeId),
    academicService.getSectionById(sectionId),
    enrollmentService.getEnrollmentsBySection(sectionId),
  ]);

  if (!grade) redirect(`/admin/operations?year=${yearId}`);
  if (!section) redirect(withYear(`/admin/operations/grades/${gradeId}`, yearId));
  if (section.grade_id !== gradeId || section.academic_year_id !== yearId) {
    redirect(withYear(`/admin/operations/grades/${gradeId}`, yearId));
  }

  return (
    <div className="bg-slate-50">
      <div className="bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between sticky top-12 z-10">
        <div className="flex items-center gap-4">
          <Link
            href={withYear(`/admin/operations/grades/${grade.id}`, yearId)}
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
            <span className="text-slate-900 font-bold">Section {section.label}</span>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto p-6 space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-8">
          <div className="flex items-start justify-between mb-8">
            <div className="flex items-center gap-5">
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-indigo-50">
                <Layers className="h-7 w-7 text-indigo-600" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-900">
                  {grade.level_name} — Section {section.label}
                </h1>
                <div className="flex items-center gap-3 mt-2 text-sm text-slate-500">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" />
                    {selectedYear.label}
                  </span>
                  <span className="text-slate-300">·</span>
                  <span className="flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5" />
                    Capacity: {section.max_capacity ?? '—'}
                  </span>
                  <span className="text-slate-300">·</span>
                  <span className="flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5" />
                    Enrolled: {enrolledStudents.length}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Link
                href={withYear(`/admin/operations/enrollments/new?section=${section.id}`, yearId)}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Enroll Student
              </Link>
              <Link
                href={withYear(`/admin/operations/grades/${grade.id}/sections/${section.id}/review`, yearId)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <ClipboardCheck className="h-3.5 w-3.5" />
                Review Readiness
              </Link>
                <Link
                  href={withYear(`/admin/operations/grades/${grade.id}/sections/${section.id}/assignments`, yearId)}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Subject Teachers
                </Link>
                <Link
                  href={withYear(`/admin/operations/grades/${grade.id}/sections/${section.id}/terms`, yearId)}
                  className="inline-flex items-center gap-2 rounded-lg border border-indigo-200 px-4 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 transition-colors"
                >
                  <Layers className="h-3.5 w-3.5" />
                  Term Management
                </Link>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-slate-700">
                Enrolled Students
                <span className="ml-2 text-slate-400 font-normal">{enrolledStudents.length} student{enrolledStudents.length !== 1 ? 's' : ''}</span>
              </h2>
            </div>

            {enrolledStudents.length > 0 ? (
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                      <th className="px-4 py-3">Student ID</th>
                      <th className="px-4 py-3">First Name</th>
                      <th className="px-4 py-3">Father Name</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Enrolled At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {enrolledStudents.map((e) => (
                      <tr key={e.enrollment_id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-3 text-slate-500 font-mono text-xs">{e.student_identifier}</td>
                        <td className="px-4 py-3 font-medium text-slate-900">{e.student_first_name}</td>
                        <td className="px-4 py-3 text-slate-700">{e.student_father_name}</td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 border border-emerald-200">
                            {e.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-500">
                          {e.enrolled_at ? new Date(e.enrolled_at).toLocaleDateString() : '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="rounded-lg border border-slate-200 bg-slate-50 py-12 text-center">
                <Users className="h-8 w-8 text-slate-300 mx-auto mb-3" />
                <p className="text-sm font-medium text-slate-500">No students enrolled</p>
                <p className="text-xs text-slate-400 mt-1 mb-4">This section has no students yet.</p>
                <Link
                  href={withYear(`/admin/operations/enrollments/new?section=${section.id}`, yearId)}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Enroll First Student
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
