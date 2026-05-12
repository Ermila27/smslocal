import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getAcademicShellData } from '@/modules/academic/data/get-academic-context';
import { YearDetailsView } from './year-details-view';
import { Loader2 } from 'lucide-react';

export default async function YearDetailsPage({
  params,
}: {
  params: Promise<{ yearId: string }>;
}) {
  const { yearId } = await params;
  const { allYears } = await getAcademicShellData();

  const yearExists = allYears.some((y) => y.id === yearId);
  if (!yearExists) {
    redirect('/admin/academic/setup/years');
  }

  return (
    <Suspense fallback={
      <div className="flex items-center justify-center h-screen bg-slate-50">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-500 mx-auto mb-3" />
          <p className="text-sm text-slate-500">Loading year details...</p>
        </div>
      </div>
    }>
      <YearDetailsView />
    </Suspense>
  );
}
