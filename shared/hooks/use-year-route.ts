/**
 * useYearRoute - Centralized year context for routes
 * 
 * Handles:
 * - Get yearId from URL
 * - Validate required year (for year-specific routes)
 * - Provide selected year data
 * - Redirect to fallback if invalid
 */

import { useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { getAllAcademicYearsAction } from '@/modules/academic/actions';
import { queryKeys } from '@/lib/query-keys';
import { AcademicYear } from '@/modules/academic/types/academic.types';

interface UseYearRouteOptions {
  /** Route requires yearId (will redirect if missing) */
  required?: boolean;
  /** Fallback path if validation fails */
  fallbackPath?: string;
}

interface UseYearRouteResult {
  yearId: string | null;
  year: AcademicYear | null;
  years: AcademicYear[];
  isLoading: boolean;
  needsRedirect: boolean;
}

export function useYearRoute(options: UseYearRouteOptions = {}): UseYearRouteResult {
  const { required = true, fallbackPath = '/admin/academic/setup/years' } = options;
  const router = useRouter();
  
  // Get yearId from URL
  const searchParams = typeof window !== 'undefined'
    ? new URLSearchParams(window.location.search)
    : null;
  const urlYearId = searchParams?.get('yearId') || null;
  
  // Load all years
  const { data: years = [], isLoading } = useQuery({
    queryKey: queryKeys.academic.years,
    queryFn: getAllAcademicYearsAction,
    select: (result) => {
      if (result.success && Array.isArray(result.data)) {
        return result.data as AcademicYear[];
      }
      return [];
    },
  });
  
  // Find selected year
  const year = useMemo(() => {
    if (!urlYearId) return null;
    return years.find(y => y.id === urlYearId) || null;
  }, [years, urlYearId]);
  
  // Determine if redirect needed
  const needsRedirect = required && !year && !isLoading && years.length > 0;
  
  // Redirect effect
  useEffect(() => {
    if (!required) return; // Not required, don't redirect
    if (isLoading) return; // Still loading
    if (years.length === 0) {
      // No years at all - go create one
      router.replace(fallbackPath);
      return;
    }
    if (!urlYearId && years.length > 0) {
      // Has years but no yearId selected
      router.replace(fallbackPath);
    }
  }, [required, isLoading, years.length, urlYearId, router, fallbackPath]);
  
  return {
    yearId: urlYearId,
    year,
    years,
    isLoading,
    needsRedirect,
  };
}

/**
 * Helper to build year-specific route
 */
export function withYearId(path: string, yearId?: string | null): string {
  if (!yearId) return path;
  return `${path}?yearId=${yearId}`;
}