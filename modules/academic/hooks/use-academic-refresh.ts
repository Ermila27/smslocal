'use client';

import { useRouter } from 'next/navigation';
import { refreshAcademicState } from '@/modules/academic/actions/smart-actions';
import { useLaunchCenterRefresh } from '@/shared/components/providers/launch-center-provider';

/**
 * Robust refresh hook for the Academic module.
 * 
 * Synchronizes:
 * 1. Server Components (via router.refresh)
 * 2. Client Store (via Zustand internal refresh)
 * 3. React Query Cache (via provider invalidate)
 */
export function useAcademicRefresh() {
  const router = useRouter();
  const { refreshStatus } = useLaunchCenterRefresh();

  const refreshAction = async () => {
    console.log('[useAcademicRefresh] Triggering full system sync...');
    
    // 1. Refresh Server Data (Next.js App Router)
    router.refresh();
    
    // 2. Refresh Client Zustand Store (Smart Action)
    await refreshAcademicState();
    
    // 3. Invalidate React Query Cache
    refreshStatus();
  };

  return {
    refresh: refreshAction,
  };
}
