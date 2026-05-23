import { requireAuth } from '@/modules/auth/server/require-auth';
import { AuthRules } from '@/modules/auth/rules/auth.rules';
import { getTeacherWorkload } from '@/modules/assignments/data/get-teacher-workload';
import Link from 'next/link';
import { BookOpen, Users, ArrowRight, GraduationCap, AlertCircle } from 'lucide-react';

export default async function TeacherGradingPage() {
  const staff = await requireAuth();

  AuthRules.protectRoute(staff.role, ['teacher']);

  let assignments: Awaited<ReturnType<typeof getTeacherWorkload>> = [];
  let fetchError: string | null = null;

  try {
    assignments = await getTeacherWorkload(staff.staffId);
  } catch (e) {
    fetchError = e instanceof Error ? e.message : 'Failed to load grading data';
  }

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <header className="mb-10">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 bg-primary/10 rounded-lg">
            <GraduationCap className="w-6 h-6 text-primary" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Grading Workspace</h1>
        </div>
        <p className="text-muted-foreground text-lg">
          Welcome back, {staff.fullName}. Select a class to manage student assessments and grades.
        </p>
      </header>

      {fetchError ? (
        <div className="mt-12 p-16 border-2 border-dashed rounded-2xl text-center bg-amber-50 border-amber-200">
          <AlertCircle className="w-12 h-12 text-amber-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold mb-2 text-amber-800">Academic Year Not Active</h3>
          <p className="text-amber-600 max-w-md mx-auto">{fetchError}</p>
        </div>
      ) : assignments.length === 0 ? (
        <div className="mt-12 p-16 border-2 border-dashed rounded-2xl text-center bg-muted/30">
          <BookOpen className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-20" />
          <h3 className="text-xl font-semibold mb-2">No Active Assignments</h3>
          <p className="text-muted-foreground max-w-md mx-auto">
            You don&apos;t have any active teaching assignments for the current academic term. 
            If this is an error, please contact the Registrar&apos;s office.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {assignments.map((assignment) => (
            <Link
              key={assignment.id}
              href={`/teacher/grading/${assignment.id}`}
              className="group relative flex flex-col bg-card hover:bg-accent/5 border rounded-2xl p-6 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 active:scale-[0.98] border-border/50 overflow-hidden"
            >
              <div className="absolute top-0 right-0 p-4 opacity-[0.03] group-hover:opacity-[0.08] transition-opacity">
                <BookOpen className="w-24 h-24 rotate-12" />
              </div>

              <div className="flex justify-between items-start mb-6">
                <div className="space-y-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-primary/70">
                    {assignment.subject_code || 'Subject'}
                  </span>
                  <h3 className="text-xl font-bold leading-tight group-hover:text-primary transition-colors">
                    {assignment.subject_name}
                  </h3>
                </div>
                <div className="px-3 py-1 bg-primary/5 border border-primary/10 rounded-full text-xs font-medium text-primary">
                  Active
                </div>
              </div>

              <div className="mt-auto space-y-4">
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1.5 bg-muted/50 px-2.5 py-1 rounded-md">
                    <GraduationCap className="w-4 h-4" />
                    <span className="font-medium text-foreground">
                      Grade {assignment.grade_name}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 bg-muted/50 px-2.5 py-1 rounded-md">
                    <Users className="w-4 h-4" />
                    <span className="font-medium text-foreground">
                      Section {assignment.section_label}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-border/50">
                  <span className="text-sm font-medium text-muted-foreground group-hover:text-primary transition-colors">
                    Enter Marks
                  </span>
                  <div className="p-1.5 rounded-full bg-primary/0 group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
