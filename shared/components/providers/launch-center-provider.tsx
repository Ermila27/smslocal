'use client';

import { createContext, useContext, useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getAcademicSetupStatusAction } from '@/modules/academic/actions/smart-actions';
import { useLaunchCenterStore } from '@/modules/launch-center/store/launch-center.store';

interface LaunchCenterContextValue {
  refreshStatus: () => void;
  isLoading: boolean;
}

const LaunchCenterContext = createContext<LaunchCenterContextValue>({
  refreshStatus: () => { },
  isLoading: false,
});

export function useLaunchCenterRefresh() {
  return useContext(LaunchCenterContext);
}

export function LaunchCenterProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const viewingYearId = useLaunchCenterStore((s) => s.viewingYearId);

  const { isLoading, refetch } = useQuery({
    queryKey: ['academic', 'setup-status', viewingYearId],
    queryFn: async () => {
      const result = await getAcademicSetupStatusAction(viewingYearId || undefined);
      if (!result.success || !result.data) {
        throw new Error(result.error?.message || 'Failed to load system setup status');
      }
      return result.data;
    },
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const refreshStatus = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ['academic', 'setup-status'] });
    await refetch();
  }, [queryClient, refetch]);

  return (
    <LaunchCenterContext.Provider value={{ refreshStatus, isLoading }}>
      {children}
    </LaunchCenterContext.Provider>
  );
}