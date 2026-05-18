'use client';

import { useSearchParams, usePathname, useRouter } from 'next/navigation';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from '@/shared/components/ui/select';
import type { AcademicYear, AcademicPhase } from '../types/academic.types';
import { ACADEMIC_STATUS_CONFIG } from '../config/academic-status.config';
import { cn } from '@/lib/utils';

interface AcademicTopBarProps {
  allYears: AcademicYear[];
  currentYearId: string | null;
}

export function AcademicTopBar({ allYears, currentYearId }: AcademicTopBarProps) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  const selectedYearId = searchParams.get('year');
  const selectedYear = allYears.find(y => y.id === selectedYearId) ?? null;
  const phase = (selectedYear?.status as AcademicPhase) ?? null;

  const handleYearChange = (yearId: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('year', yearId);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const phaseMeta = phase ? ACADEMIC_STATUS_CONFIG[phase] : null;

  return (
    <div className="border-b border-gray-200 bg-white">
      <div className="max-w-7xl mx-auto px-6 py-3">
        <div className="flex items-center gap-4">
          
          {/* Year Selector */}
          <Select value={selectedYearId ?? ''} onValueChange={handleYearChange}>
            <SelectTrigger className="min-w-[200px] w-auto px-3 py-2 bg-white border border-gray-300 rounded-md hover:border-gray-400 transition-colors cursor-pointer shadow-none focus:ring-0 focus:border-gray-400">
              <div className="flex items-center gap-2">
                {phaseMeta && (
                  <span className={cn("h-2 w-2 rounded-full", phaseMeta.dot)} />
                )}
                <span className="text-sm text-gray-900">
                  {selectedYear?.label ?? 'Select academic year'}
                </span>
              </div>
            </SelectTrigger>
            <SelectContent 
              align="start" 
              className="w-[280px] bg-white border border-gray-200 rounded-md shadow-lg p-1"
            >
              {allYears.map((year) => {
                const ym = ACADEMIC_STATUS_CONFIG[year.status as keyof typeof ACADEMIC_STATUS_CONFIG];
                return (
                  <SelectItem
                    key={year.id}
                    value={year.id}
                    className="rounded px-3 py-2 focus:bg-gray-50 cursor-pointer transition-colors data-[highlighted]:bg-gray-50"
                  >
                    <div className="flex items-center justify-between w-full gap-3">
                      <div className="flex items-center gap-2">
                        {ym && (
                          <span className={cn("h-2 w-2 rounded-full", ym.dot)} />
                        )}
                        <span className="text-sm text-gray-900">{year.label}</span>
                      </div>
                      {year.is_current && (
                        <span className="text-[10px] font-medium text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">
                          Current
                        </span>
                      )}
                    </div>
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>

          {/* Status Badge */}
          {phaseMeta && (
            <div className={cn(
              "flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium",
              phaseMeta.bg, phaseMeta.text
            )}>
              <span className={cn("h-1.5 w-1.5 rounded-full", phaseMeta.dot)} />
              {phaseMeta.label}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}