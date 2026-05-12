import { Suspense } from 'react';
import { SubjectsView } from './subjects-view';
import { Loader2 } from 'lucide-react';

export default function SubjectsPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center h-screen bg-slate-50">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-500 mx-auto mb-3" />
          <p className="text-sm text-slate-500">Loading subjects...</p>
        </div>
      </div>
    }>
      <SubjectsView />
    </Suspense>
  );
}
