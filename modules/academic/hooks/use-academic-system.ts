// modules/academic/hooks/use-academic-system.ts

'use client';

import { useMemo } from 'react';
import type { AcademicYear } from '@/modules/academic/types/academic.types';

import { useLaunchCenter } from '@/modules/launch-center/hooks/use-launch-center';
import { useLaunchCenterStore } from '@/modules/launch-center/store/launch-center.store';
import { evaluateSystem } from '@/modules/academic/rules/truth.engine';
import type { EvaluatedSystem } from '@/modules/academic/rules/truth.engine';
import type { AcademicSetupData } from '@/modules/academic/actions/academic.actions';

export interface AcademicSystemData {
  isLoading: boolean;
  error: Error | null;
  system: EvaluatedSystem | null;
  allYears: AcademicYear[];
  workingYear: AcademicYear | null;
  viewingYear: AcademicYear | null;
  viewingYearId: string | null;
  currentYear: AcademicYear | null;
  global: AcademicSetupData['global'] | null;
  yearData: AcademicSetupData['year'] | null;
}

export function useAcademicSystem(): AcademicSystemData {
  const { data, isLoading, error } = useLaunchCenter();
  const viewingYearId = useLaunchCenterStore((s) => s.viewingYearId);

  const system = useMemo(() => {
    if (!data) return null;

    return evaluateSystem({
      year: data.workingYear,
      global: data.global,
      yearData: {
        termsCount:    data.year.termsCount,
        mappingsCount: data.year.mappingsCount,
        sectionsCount: data.year.sectionsCount,
      },
    });
  }, [data]);

  const viewingYear = useMemo(() => {
    if (!viewingYearId || !data?.system.allYears) return null;
    return data.system.allYears.find((y: AcademicYear) => y.id === viewingYearId) ?? null;
  }, [viewingYearId, data?.system.allYears]);

  return {
    isLoading,
    error,
    system,

    allYears: data?.system.allYears ?? [],
    workingYear: data?.workingYear ?? null,
    viewingYear,
    viewingYearId: viewingYearId ?? null,
    currentYear: data?.currentYear ?? null,

    global: data?.global ?? null,
    yearData: data?.year ?? null,
  };
}
