'use client';

import { Suspense, useRef, useEffect, useState } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { useLaunchCenterStore } from '@/modules/launch-center/store/launch-center.store';
import { useAcademicSystem } from '@/modules/academic/hooks/use-academic-system';

// ─── CUSTOM HOOK FOR CLICK OUTSIDE ─────────────────────────────────────────────

function useClickOutside(ref: React.RefObject<HTMLElement>, handler: () => void) {
  useEffect(() => {
    const listener = (event: MouseEvent | TouchEvent) => {
      if (!ref.current || ref.current.contains(event.target as Node)) return;
      handler();
    };
    document.addEventListener('mousedown', listener);
    document.addEventListener('touchstart', listener);
    return () => {
      document.removeEventListener('mousedown', listener);
      document.removeEventListener('touchstart', listener);
    };
  }, [ref, handler]);
}

// ─── INNER (needs Suspense for useSearchParams) ───────────────────────────────

function YearContextSwitcherInner() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const { viewingYearId, setViewingYearId } = useLaunchCenterStore();
  const { allYears, workingYear, isLoading } = useAcademicSystem();

  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useClickOutside(dropdownRef, () => setIsOpen(false));

  // Close on escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center gap-2">
        <div className="w-4 h-4 animate-spin rounded-full border-2 border-gray-300 border-t-gray-600" />
        <span className="text-sm text-gray-500">Loading...</span>
      </div>
    );
  }

  if (!allYears.length) return null;

  const currentYear = allYears.find(y => y.id === (viewingYearId ?? workingYear?.id ?? ''));
  const currentLabel = currentYear?.label ?? 'Select year';

  function handleSelect(yearId: string) {
    if (!yearId || yearId === viewingYearId) {
      setIsOpen(false);
      return;
    }

    setViewingYearId(yearId);

    const params = new URLSearchParams(searchParams.toString());
    params.set('year', yearId);
    router.push(`${pathname}?${params.toString()}`);
    
    setIsOpen(false);
  }

  // Separate years
  const activeYears = allYears.filter(y => y.status !== 'ARCHIVED');
  const archivedYears = allYears.filter(y => y.status === 'ARCHIVED');

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Trigger Button - Stripe style */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="group flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-gray-700 hover:text-gray-900 bg-transparent hover:bg-gray-50 rounded-lg transition-all duration-150 cursor-pointer"
        aria-label="Switch academic year"
      >
        <span>{currentLabel}</span>
        <svg 
          className={`w-4 h-4 text-gray-400 transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`}
          fill="none" 
          viewBox="0 0 24 24" 
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Dropdown - Clean Stripe style */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-72 bg-white rounded-xl shadow-[0_10px_40px_-15px_rgba(0,0,0,0.2)] border border-gray-100 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-150">
          {/* Header */}
          <div className="px-4 pt-4 pb-2">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
              Academic Year
            </p>
          </div>

          {/* Active Years */}
          {activeYears.length > 0 && (
            <div className="px-2 pb-2">
              {activeYears.map((year) => (
                <button
                  key={year.id}
                  onClick={() => handleSelect(year.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 text-sm rounded-lg transition-all duration-150 cursor-pointer ${
                    (viewingYearId ?? workingYear?.id) === year.id
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {(viewingYearId ?? workingYear?.id) === year.id && (
                      <svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    )}
                    <span className={!year.is_current ? 'ml-6' : ''}>{year.label}</span>
                    {year.is_current && (
                      <span className="ml-2 text-[11px] px-1.5 py-0.5 bg-gray-100 text-gray-600 rounded-full">
                        Current
                      </span>
                    )}
                    {year.status === 'REGISTRATION' && (
                      <span className="ml-2 text-[11px] px-1.5 py-0.5 bg-green-50 text-green-700 rounded-full">
                        Open
                      </span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Archived Years Section */}
          {archivedYears.length > 0 && (
            <>
              <div className="mx-4 h-px bg-gray-100" />
              <div className="px-4 pt-3 pb-2">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
                  Archived
                </p>
              </div>
              <div className="px-2 pb-3">
                {archivedYears.map((year) => (
                  <button
                    key={year.id}
                    onClick={() => handleSelect(year.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2 text-sm rounded-lg transition-all duration-150 cursor-pointer ${
                      (viewingYearId ?? workingYear?.id) === year.id
                        ? 'bg-blue-50 text-blue-700'
                        : 'text-gray-500 hover:bg-gray-50'
                    }`}
                  >
                    {(viewingYearId ?? workingYear?.id) === year.id && (
                      <svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    )}
                    <span className={!((viewingYearId ?? workingYear?.id) === year.id) ? 'ml-7' : ''}>
                      {year.label}
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

// ─── PUBLIC EXPORT ─────────────────────────────────────────────────────────────

export function YearContextSwitcher() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 animate-spin rounded-full border-2 border-gray-300 border-t-gray-600" />
          <span className="text-sm text-gray-500">Loading...</span>
        </div>
      }
    >
      <YearContextSwitcherInner />
    </Suspense>
  );
}