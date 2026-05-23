import { ReactNode, Suspense } from 'react';
import { requireAuth } from '@/modules/auth/server/require-auth';
import { AuthRules } from '@/modules/auth/rules/auth.rules';
import { TeacherNav } from '@/shared/components/layout/teacher-nav';

export default async function TeacherLayout({ children }: { children: ReactNode }) {
  const staff = await requireAuth();

  AuthRules.protectRoute(staff.role, ['teacher']);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Suspense fallback={<div className="h-14 border-b bg-white" />}>
        <TeacherNav staff={staff} />
      </Suspense>
      <main className="flex-1">
        {children}
      </main>
    </div>
  );
}
