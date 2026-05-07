// modules/launch-center/hooks/use-launch-center.ts

'use client';

import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { getAcademicSetupStatusAction, type AcademicSetupData } from '@/modules/academic/actions';
import { useLaunchCenterStore } from '@/modules/launch-center/store/launch-center.store';
import { queryKeys } from '@/lib/query-keys';

export function useLaunchCenter() {
  const viewingYearId = useLaunchCenterStore((s) => s.viewingYearId);

  const query = useQuery<AcademicSetupData | null, Error>({
    queryKey: queryKeys.academic.setup(viewingYearId ?? undefined),

    // ────────────────────────────────────────────────────────────────────────
    // CRITICAL: read yearId from the queryKey context — NOT from the closure.
    // If we close over `viewingYearId`, a stale refetch of the OLD key would
    // call the action with the NEW yearId and store the result under the WRONG
    // key, leaving the new key permanently empty (infinite spinner).
    // ────────────────────────────────────────────────────────────────────────
    queryFn: async ({ queryKey }) => {
      const yearId = queryKey[2] === 'default' ? undefined : (queryKey[2] as string);
      const res = await getAcademicSetupStatusAction(yearId);
      if (!res.success) {
        const err = new Error(res.error?.message ?? 'Failed to load academic data');
        (err as any).code = res.error?.code;
        throw err;
      }
      return res.data ?? null;
    },

    // ────────────────────────────────────────────────────────────────────────
    // keepPreviousData: when the user switches years, keep the OLD data visible
    // while the NEW data fetches. No spinner flash — the dashboard stays fully
    // rendered. The new data silently swaps in when ready.
    // ────────────────────────────────────────────────────────────────────────
    placeholderData: keepPreviousData,

    staleTime: 5 * 60 * 1000,   // 5 min — navigation is instant, no re-fetch
    gcTime:    10 * 60 * 1000,  // keep unused keys in cache for 10 min

    retry: (failureCount, error: any) => {
      if (error?.code === '42501') return false; // RLS denial — don't retry
      return failureCount < 1; // one retry max
    },
  });

  return {
    data: query.data ?? null,

    // TRUE only on the very first load with no cached data.
    // Year switches are SILENT (keepPreviousData keeps old data visible).
    isLoading: query.isLoading && query.fetchStatus === 'fetching',

    // Exposed so the context bar can show a subtle "refreshing" indicator.
    isFetching: query.isFetching,

    error: query.error as Error | null,
  };
}
