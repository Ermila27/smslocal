import Link from 'next/link';
import { AssessmentService } from '@/modules/academic/service/assessment.service';
import { AssessmentRepository } from '@/infrastructure/supabase/repositories/assessment.repository';
import { CreateSchemeDialog } from './create-scheme-dialog';
import { ClipboardList, Settings2, ArrowUpRight } from 'lucide-react';

const repository = new AssessmentRepository();
const service = new AssessmentService(repository);

export default async function SetupSchemesPage() {
  const schemes = await service.getAllSchemes();

  return (
    <div>
      {/* 1. Precise Header */}
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded bg-slate-900 flex items-center justify-center shadow-sm">
              <Settings2 className="h-4 w-4 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-slate-900 tracking-tight">Assessment Schemes</h1>
              <p className="text-[11px] text-slate-500 font-medium">Configure grading weights and evaluation rules.</p>
            </div>
          </div>
          
          <CreateSchemeDialog />
        </div>
      </header>

      <main className="max-w-5xl mx-auto p-6">
        {/* 2. Count */}
        <div className="flex justify-end mb-4 px-1">
          <div className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
            {schemes.length} Total Schemes
          </div>
        </div>

        {/* 3. The Registry Table (Industry Standard UI) */}
        <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-sm">
          {schemes.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 bg-slate-50/30">
              <div className="h-12 w-12 rounded-full bg-white border border-slate-200 flex items-center justify-center mb-4 shadow-sm">
                <ClipboardList className="h-6 w-6 text-slate-300" />
              </div>
              <p className="text-sm font-semibold text-slate-900">No active schemes</p>
              <p className="text-xs text-slate-400 mt-1">Schemes define how students are graded per term.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {/* Table Header Labeling */}
              <div className="grid grid-cols-12 px-6 py-2.5 bg-slate-50/50 border-b border-slate-100 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                <div className="col-span-6">Scheme Name</div>
                <div className="col-span-3 text-center">Status</div>
                <div className="col-span-3 text-right">Settings</div>
              </div>

              {schemes.map((scheme) => (
                <Link
                  key={scheme.id}
                  href={`/admin/academic/setup/schemes/${scheme.id}`}
                  className="grid grid-cols-12 items-center px-6 py-4 hover:bg-slate-50/50 transition-all group cursor-pointer"
                >
                  <div className="col-span-6 flex items-center gap-4">
                    <div className="h-9 w-9 rounded-lg border border-slate-200 bg-white flex items-center justify-center group-hover:border-slate-300 transition-colors shadow-sm">
                      <ClipboardList className="h-4 w-4 text-slate-600" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900 group-hover:text-black transition-colors">
                        {scheme.name}
                      </p>
                      <p className="text-[10px] font-mono text-slate-400 uppercase tracking-tighter">REF: {scheme.id.split('-')[0]}</p>
                    </div>
                  </div>

                  <div className="col-span-3 flex justify-center">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border transition-colors ${
                      scheme.is_active 
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-100' 
                        : 'bg-slate-100 text-slate-500 border-slate-200'
                    }`}>
                      <span className={`h-1 w-1 rounded-full ${scheme.is_active ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                      {scheme.is_active ? 'ACTIVE' : 'INACTIVE'}
                    </span>
                  </div>

                  <div className="col-span-3 flex justify-end">
                    <div className="flex items-center gap-2 text-slate-400 group-hover:text-slate-900 transition-colors text-[11px] font-bold">
                        <span>View Details</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* 4. Help Hint */}
        <div className="mt-8 flex items-start gap-4 p-4 rounded-xl border border-blue-100 bg-blue-50/30">
            <div className="h-8 w-8 rounded-lg bg-white border border-blue-100 flex items-center justify-center shrink-0">
                <Settings2 className="h-4 w-4 text-blue-600" />
            </div>
            <div>
                <p className="text-xs font-bold text-blue-900 uppercase tracking-tight">System Notice</p>
                <p className="text-xs text-blue-700/80 mt-0.5 leading-relaxed font-medium">
                    Assessment schemes are blueprint structures for grading. Once a scheme is assigned to a live class, structural changes are restricted to maintain historical data integrity.
                </p>
            </div>
        </div>
      </main>
    </div>
  );
}