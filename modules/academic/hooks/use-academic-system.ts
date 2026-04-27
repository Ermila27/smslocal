import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLaunchCenterStore } from '@/modules/launch-center/store/launch-center.store';
import { getAcademicSetupStatusAction } from '@/modules/academic/actions/smart-actions';
import { evaluateSystem } from '@/modules/academic/rules/truth.engine';
import type { AcademicYear } from '@/modules/academic/types/academic.types';
import type { EvaluatedSystem } from '@/modules/academic/rules/truth.engine';

export function useAcademicSystem() {
  const viewingYearId = useLaunchCenterStore((s) => s.viewingYearId);
  
  // SSR safety - don't render until mounted
  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => {
    setIsMounted(true);
  }, []);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['academic', 'setup-status', viewingYearId],
    queryFn: async () => {
      const result = await getAcademicSetupStatusAction(viewingYearId || undefined);
      if (!result.success || !result.data) {
        throw new Error(result.error?.message || 'Failed to load system setup status');
      }
      return result.data;
    },
    staleTime: 5 * 60 * 1000,
  });

  // SSR: Return consistent loading state
  if (!isMounted || !data) {
    return {
      isLoading: true,
      isError: false,
      error: null,
      isHydrated: false,
      system: null as unknown as EvaluatedSystem,
      allYears: [] as AcademicYear[],
      workingYear: null as AcademicYear | null,
      viewingYear: null as AcademicYear | null,
      activeYear: null as AcademicYear | null,
    };
  }

  const rawData = data as any;
  const allYears = (rawData.allYears || []) as AcademicYear[];
  const workingYear = (rawData.workingYear || null) as AcademicYear | null;
  const activeYear = allYears.find(y => y.status === 'ACTIVE') || null;

  // Resolve viewing context
  const viewingYear = viewingYearId 
    ? allYears.find(y => y.id === viewingYearId) || workingYear
    : workingYear;

  const systemState = evaluateSystem({
    year: viewingYear,
    system: { 
      allYears, 
      hasAnyYear: allYears.length > 0, 
      hasActiveYear: !!activeYear 
    },
    global: {
      gradesCount: rawData.stats?.gradesCount ?? 0,
      subjectsCount: rawData.stats?.subjectsCount ?? 0,
      schemesCount: rawData.stats?.schemesCount ?? 0,
      hasAnyGrades: (rawData.stats?.gradesCount ?? 0) > 0,
      hasAnySubjects: (rawData.stats?.subjectsCount ?? 0) > 0,
      hasAnySchemes: (rawData.stats?.schemesCount ?? 0) > 0,
    },
    yearFlags: {
      hasTerms: (rawData.stats?.termsCount ?? 0) > 0,
      hasMappings: (rawData.stats?.mappingsCount ?? 0) > 0,
      hasSections: (rawData.stats?.sectionsCount ?? 0) > 0,
      termsCount: rawData.stats?.termsCount ?? 0,
      mappingsCount: rawData.stats?.mappingsCount ?? 0,
      sectionsCount: rawData.stats?.sectionsCount ?? 0,
    }
  });

  return {
    isLoading: false,
    isError,
    error,
    isHydrated: true,
    system: systemState,
    allYears,
    workingYear,
    activeYear,
    viewingYear,
  };
}
