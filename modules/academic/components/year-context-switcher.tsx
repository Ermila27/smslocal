'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useLaunchCenterStore } from '@/modules/launch-center/store/launch-center.store';
import { useAcademicSystem } from '@/modules/academic/hooks/use-academic-system';
import { cn } from '@/lib/utils';
import { ChevronDown, Check, Loader2 } from 'lucide-react';
import { AcademicYear } from '@/modules/academic/types/academic.types';

const phaseConfig: Record<string, { label: string; dot: string }> = {
  PLANNING:     { label: 'Planning',     dot: 'bg-slate-300' },
  REGISTRATION: { label: 'Registration', dot: 'bg-blue-500' },
  ACTIVE:       { label: 'Active',       dot: 'bg-emerald-500' },
  FINALIZED:    { label: 'Finalized',    dot: 'bg-amber-500' },
  ARCHIVED:     { label: 'Archived',     dot: 'bg-slate-500' },
  SETUP:        { label: 'Setup',        dot: 'bg-slate-300' },
  INTAKE:       { label: 'Intake',       dot: 'bg-blue-500' },
  OPERATIONS:   { label: 'Operations',   dot: 'bg-emerald-500' },
};

export function YearContextSwitcher() {
  const router = useRouter();
  const { allYears, viewingYear, isLoading, isHydrated } = useAcademicSystem();
  const setViewingYearId = useLaunchCenterStore((s) => s.setViewingYearId);
  
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleSelect = (year: AcademicYear) => {
    if (year.id === viewingYear?.id) {
      setOpen(false);
      return;
    }
    setOpen(false);
    setViewingYearId(year.id);
    router.replace(`?yearId=${year.id}`, { scroll: false });
  };

  const currentPhase = viewingYear ? (phaseConfig[viewingYear.status] || phaseConfig.PLANNING) : null;

  if (!isHydrated || isLoading) {
    return (
      <div className="h-9 w-48 bg-slate-100 animate-pulse rounded border border-slate-200" />
    );
  }

  if (allYears.length === 0) {
    return null;
  }

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      <button
        onClick={() => setOpen((o) => !o)}
        className={cn(
          'group flex items-center justify-between gap-3 px-3 py-1.5 rounded border text-[13px] transition-all duration-200',
          'bg-white border-[var(--color-border)] hover:border-[var(--color-primary)] active:bg-slate-50',
          open 
            ? 'ring-2 ring-[var(--color-primary)]/10 border-[var(--color-primary)] shadow-sm' 
            : 'shadow-sm shadow-black/5'
         )}
      >
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className={cn('h-1.5 w-1.5 rounded-full shadow-[0_0_8px_currentColor]', currentPhase?.dot.replace('bg-', 'text-') || 'text-slate-300')} />
          <span className="font-bold text-[var(--color-foreground)] tracking-tight truncate">
            {viewingYear?.label ?? 'Select Year'}
          </span>
        </div>

        <div className="flex items-center gap-2 ml-2 border-l border-slate-100 pl-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              {viewingYear?.status || '...'}
            </span>
            <ChevronDown className={cn('h-3.5 w-3.5 text-slate-400 transition-transform duration-200', open && 'rotate-180')} />
        </div>
      </button>

      {open && (
        <div className="absolute top-[calc(100%+6px)] right-0 w-80 bg-white border border-[var(--color-border)] rounded-lg shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-100">
          <div className="px-3 py-2 bg-slate-50/50 border-b border-[var(--color-border)] flex items-center justify-between">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Select Academic Year</span>
          </div>
          
          <div className="p-1 max-h-72 overflow-y-auto">
            {allYears.map((year) => {
              const phase = phaseConfig[year.status] || phaseConfig.PLANNING;
              const isSelected = viewingYear?.id === year.id;
              
              return (
                <button
                  key={year.id}
                  onClick={() => handleSelect(year)}
                  className={cn(
                    'w-full flex items-center justify-between px-4 py-3 rounded-md transition-all text-left group mb-0.5 last:mb-0',
                    isSelected ? 'bg-[var(--color-sidebar-active-bg)] border border-[var(--color-primary)]/10' : 'hover:bg-slate-50 border border-transparent'
                  )}
                >
                  <div className="flex flex-col gap-0.5">
                    <div className="flex items-center gap-2">
                        <span className={cn('text-[14px] font-bold tracking-tight', isSelected ? 'text-[var(--color-primary)]' : 'text-slate-900')}>
                            {year.label}
                        </span>
                        {isSelected && (
                            <div className="w-1.5 h-1.5 rounded-full bg-[var(--color-primary)] animate-pulse" />
                        )}
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                        <div className={cn('h-1 w-3 rounded-full', phase.dot)} />
                        <span className={cn("text-[10px] font-bold uppercase tracking-widest", isSelected ? 'text-[var(--color-primary)] opacity-60' : 'text-slate-400')}>
                          {phase.label}
                        </span>
                    </div>
                  </div>
                  
                  {isSelected && (
                    <div className="h-6 w-6 rounded-full bg-white border border-[var(--color-primary)]/20 flex items-center justify-center shadow-sm">
                      <Check className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}