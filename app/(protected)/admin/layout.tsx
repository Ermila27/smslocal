import { ReactNode, Suspense } from 'react';
import { requireAuth } from '@/modules/auth/server/require-auth';
import { AuthRules } from '@/modules/auth/rules/auth.rules';
import { AdminNav } from '@/shared/components/layout/admin-nav';

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const staff = await requireAuth();

  // Enforce admin role
  AuthRules.protectRoute(staff.role, ['admin']);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Suspense fallback={<div className="h-12 border-b bg-white" />}>
        <AdminNav staff={staff} />
      </Suspense>
      <main className="flex-1">
        {children}
      </main>
    </div>
  );
}
