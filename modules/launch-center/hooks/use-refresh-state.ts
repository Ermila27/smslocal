'use client';

import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';

/**
 * Hook for refreshing the academic setup state
 * Call this after any mutation (create term, update status, etc.)
 */
export function useRefreshAcademicState() {
  const queryClient = useQueryClient();
  
  const refreshStatus = useCallback(() => {
    // Invalidate React Query cache
    queryClient.invalidateQueries({ queryKey: ['academic'] });
    queryClient.invalidateQueries({ queryKey: ['launch-center'] });
    
    // Trigger the provider to re-fetch
    // We do this by dispatching a custom event that the provider listens to
    window.dispatchEvent(new CustomEvent('academic-state-refresh'));
  }, [queryClient]);
  
  return refreshStatus;
}

/**
 * Hook that wraps a mutation function and automatically refreshes state after success
 */
export function useMutationWithRefresh<T extends (...args: any[]) => Promise<any>>(
  mutationFn: T
): T {
  const refreshStatus = useRefreshAcademicState();
  
  return useCallback(async (...args: Parameters<T>) => {
    const result = await mutationFn(...args);
    if (result?.success) {
      // Small delay to ensure DB transaction is committed
      setTimeout(() => refreshStatus(), 100);
    }
    return result;
  }, [mutationFn, refreshStatus]) as T;
}

/**
 * Quick refresh for immediate state updates
 * Use this after year status transitions
 */
export function useQuickRefresh() {
  const queryClient = useQueryClient();
  
  const quickRefresh = useCallback(async () => {
    // Invalidate everything to force a clean slate
    await queryClient.invalidateQueries({ queryKey: ['academic'] });
    await queryClient.invalidateQueries({ queryKey: ['launch-center'] });
  }, [queryClient]);
  
  return quickRefresh;
}