import { requireAuth } from '@/modules/auth/server/require-auth';
import { AuthRules } from '@/modules/auth/rules/auth.rules';
import { getMarkEntryContext } from '@/modules/grading/data/get-mark-entry-context';
import { MarkEntryClient } from './client';
import { ArrowLeft, AlertCircle } from 'lucide-react';
import Link from 'next/link';

export default async function GradingEntryPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ componentId?: string; termId?: string }>;
}) {
  const staff = await requireAuth();

  AuthRules.protectRoute(staff.role, ['teacher']);

  try {
    const { id } = await params;
    const { componentId, termId } = await searchParams;
    const context = await getMarkEntryContext(id, componentId, termId);

    return (
      <div className="p-8 max-w-[1600px] mx-auto space-y-8">
        {/* Header */}
        <header className="flex items-center justify-between">
          <div>
            <Link 
              href="/teacher/grading"
              className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-primary mb-4 transition-colors"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Link>
            <h1 className="text-3xl font-bold tracking-tight">
              {context.subjectName}
            </h1>
            <p className="text-muted-foreground mt-1 text-lg">
              {context.gradeName} — Section <span className="font-semibold text-foreground">{context.sectionLabel}</span>
            </p>
          </div>
        </header>

        {/* The Client UI wrapper */}
        <MarkEntryClient context={context} currentTeacherId={staff.staffId} />
      </div>
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'An unexpected error occurred.';
    return (
      <div className="p-8 max-w-4xl mx-auto">
         <div className="bg-destructive/10 text-destructive border border-destructive/20 rounded-xl p-8 flex flex-col items-center justify-center text-center space-y-4 mt-12">
            <AlertCircle className="w-16 h-16 opacity-80 mb-2" />
            <h2 className="text-2xl font-bold">Unable to Load Grading Workspace</h2>
            <p className="max-w-lg text-lg opacity-90">{message}</p>
            <Link href="/teacher/grading" className="px-6 py-2.5 bg-background text-foreground border rounded-lg hover:bg-muted font-medium mt-6 transition-colors">
              Return to Dashboard
            </Link>
         </div>
      </div>
    );
  }
}
