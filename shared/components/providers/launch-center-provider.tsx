'use client';

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { YearContextSwitcher } from '@/modules/academic/components/year-context-switcher';
import { useLaunchCenter } from '@/modules/launch-center/hooks/use-launch-center';
import { useLaunchCenterStore } from '@/modules/launch-center/store/launch-center.store';

export function LaunchCenterProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data, isLoading } = useLaunchCenter();
  const router = useRouter();
  const searchParams = useSearchParams();

  const {
    setAllYears,
    setViewingYearId,
    viewingYearId,
    isHydrated,
    markHydrated,
  } = useLaunchCenterStore();

  // ─── HYDRATION: URL → Zustand → (push to URL if needed) ───────────────────
  // Priority chain on first data load:
  //   1. URL ?year=    (direct link, bookmark, browser back)
  //   2. localStorage  (persist from previous session — already in Zustand via persist middleware)
  //   3. DB currentYear (system default when no prior choice exists)
  //
  // After hydration, URL is always kept in sync by YearContextSwitcher.
  useEffect(() => {
    if (!data) return;

    // Always keep allYears in sync (silent on background refetch)
    setAllYears(data.system.allYears);

    // Skip if already hydrated (don't override user's active selection)
    if (!isHydrated) {
      const urlYearId = searchParams.get('year');

      if (urlYearId) {
        // URL is the truth — sync to Zustand
        setViewingYearId(urlYearId);
      } else if (!viewingYearId) {
        // No URL param, no persisted selection — fall back to DB
        const dbYear = data.workingYear?.id ?? data.currentYear?.id ?? null;
        if (dbYear) {
          setViewingYearId(dbYear);
          // Push to URL so it becomes shareable/bookmarkable
          router.replace(`?year=${dbYear}`, { scroll: false });
        }
      }

      markHydrated();
    }
  }, [data, searchParams, router, setAllYears, setViewingYearId, viewingYearId, isHydrated, markHydrated]);

  // ─── FIRST-LOAD GATE ──────────────────────────────────────────────────────
  if (isLoading && !isHydrated) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
          <p className="text-xs font-medium text-slate-400 uppercase tracking-widest">
            Initializing System
          </p>
        </div>
      </div>
    );
  }

  // ─── YEAR-REQUIRED ROUTE GUARD ────────────────────────────────────────────
  // Only show when years exist but none selected
  if (!viewingYearId && data?.system.allYears.length) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
        <div className="h-14 w-14 bg-amber-50 text-amber-500 rounded-full flex items-center justify-center mb-5 shadow-sm">
          <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </div>
        <h2 className="text-[15px] font-bold text-foreground mb-1 tracking-tight">
          Academic Year Required
        </h2>
        <p className="text-[12px] text-slate-500 max-w-xs mb-6 leading-relaxed">
          This section is year-specific. Use the selector below to choose a context.
        </p>
        <div className="bg-white px-4 py-3 rounded-lg border border-border shadow-sm flex items-center gap-3">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Year</span>
          <YearContextSwitcher />
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
