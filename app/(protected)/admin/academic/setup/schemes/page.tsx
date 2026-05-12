import Link from 'next/link';
import { AssessmentService } from '@/modules/academic/service/assessment.service';
import { AssessmentRepository } from '@/infrastructure/supabase/repositories/assessment.repository';
import { Plus, ChevronRight, LayoutGrid, ClipboardList } from 'lucide-react';

const repository = new AssessmentRepository();
const service = new AssessmentService(repository);

export default async function SetupSchemesPage() {
  const schemes = await service.getAllSchemes();

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-12 z-10 bg-white border-b border-slate-200">
        <div className="flex items-center justify-between px-6 py-3">
         
          <Link href="/admin/academic/setup/schemes/new">
            <button className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-md transition-colors cursor-pointer">
              <Plus className="h-3.5 w-3.5" />
              New Scheme
            </button>
          </Link>
        </div>
      </header>

      <main className="p-6">
        <div className="max-w-4xl mx-auto">
          {schemes.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16">
              <ClipboardList className="h-12 w-12 text-slate-200 mb-3" />
              <p className="text-slate-500 font-medium">No assessment schemes</p>
              <p className="text-slate-400 text-sm mt-1">Create your first assessment scheme</p>
            </div>
          ) : (
            <div className="grid gap-3">
              {schemes.map((scheme) => (
                <Link
                  key={scheme.id}
                  href={`/admin/academic/setup/schemes/${scheme.id}`}
                  className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-5 py-4 hover:border-indigo-200 hover:shadow-sm transition-all group"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-indigo-50 flex items-center justify-center">
                      <ClipboardList className="h-5 w-5 text-indigo-600" />
                    </div>
                    <div>
                      <p className="font-medium text-slate-900">{scheme.name}</p>
                      <p className="text-xs text-slate-500">{scheme.is_active ? 'Active' : 'Inactive'}</p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-300 group-hover:translate-x-0.5 transition-transform" />
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
