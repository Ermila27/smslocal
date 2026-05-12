'use client';

import { useSearchParams, usePathname, useRouter } from 'next/navigation';
import { 
  CalendarDays, 
  ChevronDown, 
  CheckCircle2, 
  Clock, 
  Archive, 
  ShieldCheck,
  Zap
} from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select';
import type { AcademicYear, AcademicPhase } from '../types/academic.types';
import { cn } from '@/lib/utils';

interface AcademicTopBarProps {
  allYears: AcademicYear[];
  currentYearId: string | null;
}

const PHASE_CONFIG: Record<AcademicPhase, { label: string; color: string; icon: any; bg: string; border: string }> = {
  PLANNING: { 
    label: 'Planning', 
    color: 'text-blue-700', 
    icon: Clock, 
    bg: 'bg-blue-50',
    border: 'border-blue-100'
  },
  REGISTRATION: { 
    label: 'Registration', 
    color: 'text-indigo-700', 
    icon: Zap, 
    bg: 'bg-indigo-50',
    border: 'border-indigo-100'
  },
  ACTIVE: { 
    label: 'Live & Active', 
    color: 'text-emerald-700', 
    icon: CheckCircle2, 
    bg: 'bg-emerald-50',
    border: 'border-emerald-100'
  },
  FINALIZED: { 
    label: 'Finalized', 
    color: 'text-amber-700', 
    icon: ShieldCheck, 
    bg: 'bg-amber-50',
    border: 'border-amber-100'
  },
  ARCHIVED: { 
    label: 'Archived', 
    color: 'text-slate-600', 
    icon: Archive, 
    bg: 'bg-slate-100',
    border: 'border-slate-200'
  },
};

export function AcademicTopBar({ allYears, currentYearId }: AcademicTopBarProps) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  const selectedYearId = searchParams.get('year');
  const selectedYear = allYears.find(y => y.id === selectedYearId) ?? null;
  const phase = (selectedYear?.status as AcademicPhase) ?? null;
  const isCurrentYear = selectedYearId === currentYearId;

  const handleYearChange = (yearId: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('year', yearId);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const phaseMeta = phase ? PHASE_CONFIG[phase] : null;
  const StatusIcon = phaseMeta?.icon;

  return (
    <div className="sticky top-0 z-[100] w-full border-b shadow-[0_1px_3px_rgba(0,0,0,0.05)]" style={{ backgroundColor: 'var(--color-card)', borderColor: 'var(--color-border)' }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-12">
          
          {/* Left: Year Switcher */}
          <div className="flex items-center gap-4">
            <Select value={selectedYearId ?? ''} onValueChange={handleYearChange}>
              <SelectTrigger 
                className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg border bg-slate-50/50 hover:bg-slate-100 transition-all cursor-pointer h-9 shadow-none focus:ring-0 group"
                style={{ borderColor: 'var(--color-border)' }}
              >
                <div className="flex items-center gap-2">
                  <CalendarDays className="h-4 w-4 transition-transform group-hover:scale-110" style={{ color: 'var(--color-primary)' }} />
                  <div className="flex flex-col items-start leading-tight">
                    <span className="text-[9px] font-bold uppercase tracking-wider" style={{ color: 'var(--color-sidebar-text)' }}>Academic Session</span>
                    <div className="flex items-center gap-1">
                      <span className="text-sm font-bold tracking-tight" style={{ color: 'var(--color-foreground)' }}>
                        {selectedYear?.label ?? 'Select Session'}
                      </span>
                      <ChevronDown className="h-3 w-3 text-slate-400" />
                    </div>
                  </div>
                </div>
              </SelectTrigger>
              <SelectContent align="start" className="w-[280px] rounded-xl shadow-2xl overflow-hidden p-1 bg-white z-[110]" style={{ borderColor: 'var(--color-border)' }}>
                <div className="px-3 py-2.5 text-[10px] font-black uppercase tracking-widest border-b mb-1" style={{ color: 'var(--color-sidebar-text)', borderColor: 'var(--color-border)' }}>
                  Institutional Calendar
                </div>
                {allYears.map((year) => (
                  <SelectItem 
                    key={year.id} 
                    value={year.id}
                    className="rounded-lg py-2.5 px-3 focus:bg-indigo-50/50 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center justify-between w-full">
                      <div className="flex flex-col">
                        <span className="font-bold text-sm tracking-tight" style={{ color: 'var(--color-foreground)' }}>{year.label}</span>
                        <span className="text-[10px] font-medium uppercase tracking-tight" style={{ color: 'var(--color-sidebar-text)' }}>{year.status}</span>
                      </div>
                      {year.is_current && (
                        <span className="text-[9px] font-black uppercase tracking-tighter text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
                          Active
                        </span>
                      )}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Phase Badge */}
            {phaseMeta && (
              <div className={cn(
                "hidden sm:flex items-center gap-2 px-3 py-1 rounded-full border text-[10px] font-black transition-all shadow-sm",
                phaseMeta.bg,
                phaseMeta.color,
                phaseMeta.border
              )}>
                <StatusIcon className="h-3.5 w-3.5" />
                <span className="uppercase tracking-widest">{phaseMeta.label}</span>
              </div>
            )}
          </div>

          {/* Right: Context Indicators */}
          <div className="flex items-center gap-3">
            {!isCurrentYear && currentYearId && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 shadow-sm transition-all hover:bg-amber-100">
                <Archive className="h-3.5 w-3.5" />
                <span className="text-[10px] font-black uppercase tracking-widest">Archive</span>
              </div>
            )}

            {isCurrentYear && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200/60 shadow-sm transition-all hover:bg-emerald-100">
                <div className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </div>
                <span className="text-[10px] font-black uppercase tracking-widest">Live</span>
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}