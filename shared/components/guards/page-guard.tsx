'use client';

import React from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAcademicSystem } from '@/modules/academic/hooks/use-academic-system';
import { Lock, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

/**
 * PageGuard - Simple route protection
 * 
 * Routes needing REGISTRATION phase:
 * - /admin/students/new
 * 
 * Routes needing ACTIVE phase:
 * - /admin/gradebook
 * - /admin/attendance
 */

import { MODULE_ROUTES } from '@/modules/academic/ui/module-ui-state';
import type { Resource } from '@/modules/academic/config/academic.config';

interface PageGuardProps {
  children: React.ReactNode;
  fallbackPath?: string;
}

export function PageGuard({ children, fallbackPath = '/admin/academic' }: PageGuardProps) {
  const router = useRouter();
  const pathname = usePathname();

  const { system: systemState } = useAcademicSystem();
  const phase = systemState?.phase || 'PLANNING';

  const accessCheck = React.useMemo(() => {
    // 1. Find which module this route belongs to
    const routeEntries = Object.entries(MODULE_ROUTES) as [Resource, string][];
    const moduleEntry = routeEntries.find(([_, path]) => pathname.startsWith(path));

    if (!moduleEntry || !systemState) return { allowed: true };

    const [moduleId] = moduleEntry;
    const evaluation = systemState.modules[moduleId];

    if (evaluation?.state === 'locked') {
      return {
        allowed: false,
        message: evaluation.reason || 'This section is not available in the current academic phase.'
      };
    }

    return { allowed: true };
  }, [pathname, systemState]);


  if (!accessCheck.allowed) {
    return (
      <div className="min-h-[500px] flex items-center justify-center p-6 bg-slate-50/30">
        <div className="max-w-md w-full animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="bg-white border-2 border-slate-900 shadow-[8px_8px_0px_0px_rgba(15,23,42,0.1)] overflow-hidden">
            <div className="bg-slate-900 px-6 py-4 flex items-center justify-between text-white">
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4 text-rose-400" />
                <span className="text-[10px] font-black uppercase tracking-[0.2em]">Access Denied</span>
              </div>
            </div>
            <div className="p-8">
              <h2 className="text-xl font-bold text-slate-900 uppercase tracking-tight leading-none mb-4">
                Access Restricted
              </h2>
              <p className="text-sm text-slate-500 leading-relaxed font-medium">
                {accessCheck.message}
              </p>
              <div className="mt-8 pt-6 border-t border-slate-100">
                <div className="flex items-center justify-between text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">
                  <span>Current Phase</span>
                  <span className="text-slate-900 border-b border-slate-200">{phase}</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Link href="/admin" className="px-4 py-3 border border-slate-200 text-slate-600 text-[10px] font-black uppercase text-center hover:bg-slate-50 transition-colors flex items-center justify-center gap-2">
                    <ArrowLeft className="h-3 w-3" /> Dashboard
                  </Link>
                  <Link href="/admin/academic" className="px-4 py-3 bg-slate-900 text-white text-[10px] font-black uppercase text-center hover:bg-slate-800 transition-colors flex items-center justify-center gap-2">
                    Academic <Lock className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}