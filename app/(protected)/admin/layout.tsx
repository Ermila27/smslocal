'use client';

import * as React from 'react';
import { useEffect, Suspense } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Toaster } from 'sonner';
import { LaunchCenterProvider } from '@/shared/components/providers/launch-center-provider';
import { useLaunchCenterStore } from '@/modules/launch-center/store/launch-center.store';
import { useAcademicSystem } from '@/modules/academic/hooks/use-academic-system';
import { RefreshCw } from 'lucide-react';

const YEAR_SPECIFIC_ROUTES = [
  '/admin/students/new',
  '/admin/academic/setup/terms',
];

const GLOBAL_ROUTES = [
  '/admin/academic/setup/years',
  '/admin/academic/structure/grades',
  '/admin/academic/setup/subjects',
  '/admin/academic/assessments/schemes',
  '/admin/academic/structure/sections',
  '/admin/academic/curriculum/grade-subjects',
  '/admin/academic',
  '/admin/staff',
  '/admin/students',
  '/admin/assignments',
];

function isYearSpecific(pathname: string): boolean {
  const normalized = pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  
  if (YEAR_SPECIFIC_ROUTES.includes(normalized)) return true;
  if (normalized.startsWith('/admin/students/') && !normalized.startsWith('/admin/students/new')) {
    const base = '/' + normalized.split('/').slice(0, 3).join('/');
    if (!GLOBAL_ROUTES.includes(base)) return true;
  }
  if (normalized.startsWith('/admin/academic/')) {
    for (const route of GLOBAL_ROUTES) {
      if (normalized === route || normalized.startsWith(route + '/')) return false;
    }
  }
  
  const adminBase = '/' + normalized.split('/').slice(0, 2).join('/');
  if (GLOBAL_ROUTES.includes(adminBase)) return false;
  
  return true;
}

function YearSyncHandler({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const setViewingYearId = useLaunchCenterStore((s) => s.setViewingYearId);

  const { isHydrated, isLoading, workingYear } = useAcademicSystem();
  const urlYearId = searchParams?.get('yearId');
  const routeNeedsYear = isYearSpecific(pathname);

  useEffect(() => {
    if (isHydrated && urlYearId && urlYearId !== useLaunchCenterStore.getState().viewingYearId) {
      setViewingYearId(urlYearId);
    }
  }, [isHydrated, urlYearId, setViewingYearId]);

  useEffect(() => {
    if (isHydrated && routeNeedsYear && !urlYearId && workingYear?.id) {
      router.replace(`?yearId=${workingYear.id}`, { scroll: false });
    }
  }, [isHydrated, routeNeedsYear, urlYearId, workingYear, router]);

  useEffect(() => {
    if (routeNeedsYear && isHydrated && !isLoading && !workingYear && !urlYearId) {
      router.push('/admin/academic');
    }
  }, [routeNeedsYear, isHydrated, isLoading, workingYear, urlYearId, router]);

  return (
    <LaunchCenterProvider>
      <Toaster
        position="bottom-right"
        expand={false}
        richColors
        closeButton
        toastOptions={{ style: { fontFamily: 'inherit' } }}
      />
      {children}
    </LaunchCenterProvider>
  );
}

function LoadingFallback() {
  return (
    <LaunchCenterProvider>
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <div className="flex items-center gap-3 text-slate-400">
          <RefreshCw className="h-5 w-5 animate-spin" />
          <span className="text-sm">Loading...</span>
        </div>
      </div>
    </LaunchCenterProvider>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <YearSyncHandler>{children}</YearSyncHandler>
    </Suspense>
  );
}

export { isYearSpecific };