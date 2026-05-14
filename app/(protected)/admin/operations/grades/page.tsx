import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getAcademicShellData } from '@/modules/academic/data/get-academic-context';
import { AcademicRepository } from '@/infrastructure/supabase/repositories/academic.repository';
import { AcademicService } from '@/modules/academic/service/academic.service';
import { ChevronRight, School, LayoutGrid } from 'lucide-react';

function withYear(path: string, yearId: string): string {
  return `${path}?year=${yearId}`;
}

export default async function OperationsGradesPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string }>;
}) {
  const { allYears, currentYear } = await getAcademicShellData();
  const { year: selectedYearId } = await searchParams;

  const yearId = selectedYearId || currentYear?.id;
  if (!yearId) redirect('/admin/operations');

  const isValid = allYears.some(y => y.id === yearId);
  if (!isValid) redirect('/admin/operations');

  const selectedYear = allYears.find(y => y.id === yearId)!;
  const repository = new AcademicRepository();
  const service = new AcademicService(repository);
  const [grades] = await Promise.all([service.getAllGrades()]);

  return (
    <div style={{ backgroundColor: 'var(--color-background)' }}>
      {/* Header */}
      <div className="border-b sticky top-0 z-10" style={{ backgroundColor: 'var(--color-card)', borderColor: 'var(--color-border)' }}>
        <div className="max-w-6xl mx-auto px-6 py-3">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-sm">
              <LayoutGrid className="h-3.5 w-3.5 text-slate-400" />
              <span className="text-slate-500">Operations</span>
              <ChevronRight className="h-3 w-3 text-slate-300" />
              <span className="font-medium" style={{ color: 'var(--color-foreground)' }}>Grades</span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-8">
        {/* Title */}
        <div className="mb-6 pb-4 border-b" style={{ borderColor: 'var(--color-border)' }}>
          <h1 className="text-base font-semibold" style={{ color: 'var(--color-foreground)' }}>Grade Registry</h1>
          <p className="text-xs text-slate-400 mt-1">{selectedYear.label}</p>
        </div>

        {/* Grade Grid */}
        {grades.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {grades.map((grade) => (
              <Link
                key={grade.id}
                href={withYear(`/admin/operations/grades/${grade.id}`, yearId)}
                className="flex items-center justify-between p-4 border rounded-lg transition-colors hover:border-slate-300 hover:bg-slate-50"
                style={{ borderColor: 'var(--color-border)' }}
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-md flex items-center justify-center" style={{ backgroundColor: 'rgba(99, 102, 241, 0.08)' }}>
                    <School className="h-3.5 w-3.5" style={{ color: 'var(--color-primary)' }} />
                  </div>
                  <div>
                    <p className="text-sm font-medium" style={{ color: 'var(--color-foreground)' }}>
                      {grade.level_name}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      {grade.education_level || 'Not specified'}
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
              </Link>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-16 text-center border rounded-lg" style={{ borderColor: 'var(--color-border)' }}>
            <div className="w-12 h-12 rounded-full flex items-center justify-center mb-3" style={{ backgroundColor: 'rgba(0, 0, 0, 0.05)' }}>
              <School className="h-5 w-5 text-slate-300" />
            </div>
            <p className="text-sm font-medium" style={{ color: 'var(--color-foreground)' }}>No grades configured</p>
            <p className="text-xs text-slate-400 mt-1">Set up grades in Academic Setup first</p>
            <Link
              href="/admin/academic/setup/grades"
              className="inline-block mt-3 text-xs font-medium transition-colors hover:underline"
              style={{ color: 'var(--color-primary)' }}
            >
              Configure grades →
            </Link>
          </div>
        )}

        {/* Footer Stats */}
        {grades.length > 0 && (
          <div className="mt-6 pt-4 border-t flex items-center gap-6" style={{ borderColor: 'var(--color-border)' }}>
            <div>
              <p className="text-[9px] font-medium uppercase tracking-wider text-slate-400">Total Levels</p>
              <p className="text-sm font-semibold" style={{ color: 'var(--color-foreground)' }}>{grades.length}</p>
            </div>
            <div className="w-px h-6 bg-slate-200" />
            <div>
              <p className="text-[9px] font-medium uppercase tracking-wider text-slate-400">Status</p>
              <p className="text-sm font-semibold text-emerald-600 flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Active
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}