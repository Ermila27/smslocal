import { Suspense } from 'react';
import { AcademicYearsView } from './academic-years-view';
import { Loader2 } from 'lucide-react';

export default function AcademicYearsPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center h-screen bg-slate-50">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-500 mx-auto mb-3" />
          <p className="text-sm text-slate-500">Loading academic years...</p>
        </div>
      </div>
    }>
      <AcademicYearsView />
    </Suspense>
  );
}
