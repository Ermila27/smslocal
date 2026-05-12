import { Suspense } from 'react';
import { getAcademicShellData } from '@/modules/academic/data/get-academic-context';
import { AcademicTopBar } from '@/modules/academic/components/academic-top-bar';

function AcademicTopBarFallback() {
  return <div className="h-11 border-b bg-background" />;
}

export default async function OperationsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { allYears, currentYear } = await getAcademicShellData();

  if (allYears.length === 0) {
    return <>{children}</>;
  }

  return (
    <div className="flex flex-col min-h-screen">
      <Suspense fallback={<AcademicTopBarFallback />}>
        <AcademicTopBar
          allYears={allYears}
          currentYearId={currentYear?.id ?? null}
        />
      </Suspense>
      <main className="flex-1">
        {children}
      </main>
    </div>
  );
}
