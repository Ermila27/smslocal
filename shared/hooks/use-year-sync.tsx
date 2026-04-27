'use client';

import { useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useLaunchCenterStore } from '@/modules/launch-center/store/launch-center.store';

export function useYearSync() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const setViewingYearId = useLaunchCenterStore((s) => s.setViewingYearId);
  
  const isInitialized = useRef(false);

  useEffect(() => {
    if (!isInitialized.current) {
      isInitialized.current = true;
      
      const urlYearId = searchParams.get('yearId');
      
      if (urlYearId) {
        setViewingYearId(urlYearId);
      }
    }
  }, [searchParams, setViewingYearId]);

  const syncYearToUrl = (yearId: string) => {
    setViewingYearId(yearId);
    router.replace(`?yearId=${yearId}`, { scroll: false });
  };

  return {
    syncYearToUrl,
  };
}

export function YearSyncProvider({ children }: { children: React.ReactNode }) {
  useYearSync();
  return <>{children}</>;
}