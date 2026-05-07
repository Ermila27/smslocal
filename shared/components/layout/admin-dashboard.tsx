'use client';

import React from 'react';
import { useAcademicSystem } from '@/modules/academic/hooks/use-academic-system';
import { getModuleState } from '@/modules/academic/ui/module-ui-state';
import type { EvaluatedSystem } from '@/modules/academic/rules/truth.engine';
import { cn } from '@/lib/utils';
import { 
  Calendar, ShieldCheck, ArrowRight, Activity,
  ChevronRight, Search, Database, Globe, Layers
} from 'lucide-react';
import { SmartGuidance } from '@/shared/components/layout/SmartGuidance';
import Link from 'next/link';

export function AdminDashboard() {
  const { 
    allYears, 
    currentYear,
    workingYear, 
    isLoading, 
    system
  } = useAcademicSystem();

  // Get core module states for dashboard
  const coreResources: import('@/modules/academic/config/academic.config').Resource[] = [
    'grades', 'subjects', 'schemes', 'terms', 'mappings'
  ];
  
  // Only compute module states if system is available
  const coreModules = system 
    ? coreResources.map(res => ({
        ...getModuleState(system, res),
        moduleId: res
      }))
    : coreResources.map(res => ({
        moduleId: res,
        state: 'locked' as const,
        ctaDisabled: true
      }));

  // ONLY show loading if we don't have data yet
  if (isLoading) return (
    <div className="p-8 flex items-center justify-center min-h-[400px]">
      <div className="flex flex-col items-center gap-3">
        <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
        <span className="text-sm font-medium text-slate-500">Initializing System...</span>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 max-w-full text-slate-900 p-8 bg-[#f6f9fc] min-h-screen antialiased">
      
      {/* Professional Header */}
      <div className="flex items-center justify-between pb-2">
        <div>
          <div className="flex items-center gap-2 mb-1">
             
             <h1 className="text-2xl font-semibold tracking-tight text-[#1a1f36]">System Registry</h1>
          </div>
          <div className="flex items-center gap-3 text-[13px] text-slate-500">
            <span className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-emerald-500" /> Production Environment
            </span>
            <span className="text-slate-300">|</span>
            <span>{allYears.length} Academic Cycles</span>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="relative group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-indigo-600 transition-colors" />
            <input 
              className="pl-10 pr-4 py-2 bg-white border border-[#e3e8ee] rounded-md text-sm outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 transition-all w-64 placeholder:text-slate-400 shadow-sm" 
              placeholder="Search parameters..." 
            />
          </div>
          <Link href="/academic" className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-md flex items-center gap-2 hover:bg-indigo-700 transition-all shadow-sm active:scale-[0.98]">
            <Database className="h-4 w-4" /> Academic Control
          </Link>
        </div>
      </div>

      {/* Metric Cards - Stripe Style (Low Shadow, Clear Borders) */}
      <div className="grid grid-cols-4 gap-5">
        <KPIBox 
            label="Active Cycle" 
            val={currentYear?.label || 'None'} 
            status={currentYear ? 'Operational' : 'Offline'} 
            isPositive={!!currentYear}
        />
        <KPIBox 
            label="System Primary" 
            val={workingYear?.label || 'Unknown'} 
            status="Linked" 
            isNeutral
        />
        <KPIBox 
            label="Core Enrollment" 
            val="--" 
            status="Students" 
            isNeutral
        />
        <KPIBox 
            label="Service Uptime" 
            val="99.9%" 
            status="Live" 
            isPositive
        />
      </div>


      <div className="grid grid-cols-12 gap-8 pt-2">
        {/* Main Registry Table */}
        <div className="col-span-12 lg:col-span-8 bg-white border border-[#e3e8ee] rounded-xl shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-[#e3e8ee] flex justify-between items-center">
            <div className="flex items-center gap-2">
                 <Layers className="h-4 w-4 text-indigo-600" />
                 <span className="text-sm font-semibold text-[#1a1f36]">Academic Year Registry</span>
            </div>
            <span className="text-[11px] font-medium text-slate-400 bg-slate-50 px-2 py-1 rounded border border-slate-100">v1.0.42</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
                <thead>
                <tr className="border-b border-[#f6f9fc]">
                    <th className="px-6 py-4 font-semibold text-slate-500 text-xs uppercase tracking-wider">Reference Node</th>
                    <th className="px-6 py-4 font-semibold text-slate-500 text-xs uppercase tracking-wider text-center">Status</th>
                    <th className="px-6 py-4 text-right"></th>
                </tr>
                </thead>
                <tbody className="divide-y divide-[#f6f9fc]">
                {allYears.length > 0 ? allYears.map(year => (
                    <tr key={year.id} className="hover:bg-[#f6f9fc]/50 group transition-colors">
                    <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                        <div className={cn("w-1.5 h-1.5 rounded-full", year.status === 'ACTIVE' ? "bg-indigo-500" : "bg-slate-300")} />
                        <span className="font-medium text-[#1a1f36] text-[14px]">{year.label}</span>
                        {year.is_current && (
                            <span className="text-[10px] bg-indigo-50 text-indigo-700 px-2 py-0.5 font-bold rounded-full ml-2">PRIMARY</span>
                        )}
                        </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                        <span className={cn("px-2.5 py-1 rounded text-[11px] font-semibold border inline-block min-w-[80px]", 
                        year.status === 'ACTIVE' ? "bg-emerald-50 text-emerald-700 border-emerald-100" : 
                        year.status === 'REGISTRATION' ? "bg-blue-50 text-blue-700 border-blue-100" :
                        "bg-slate-50 text-slate-500 border-slate-200"
                        )}>
                        {year.status}
                        </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                        <Link href={`/admin/academic?year=${year.id}`} className="p-2 hover:bg-white hover:shadow-sm rounded-md border border-transparent hover:border-[#e3e8ee] transition-all inline-flex items-center text-slate-400 hover:text-indigo-600">
                            <ArrowRight className="h-4 w-4" />
                        </Link>
                    </td>
                    </tr>
                )) : (
                    <tr>
                        <td colSpan={3} className="px-6 py-12 text-center text-slate-400 text-sm">No records found in registry.</td>
                    </tr>
                )}
                </tbody>
            </table>
          </div>
        </div>

        {/* Right Sidebar Action Context */}
        <div className="col-span-12 lg:col-span-4 space-y-6">
          <div className="bg-white border border-[#e3e8ee] p-6 rounded-xl shadow-sm relative overflow-hidden transition-all hover:shadow-md">
            <div className="relative z-10">
                <h3 className="text-sm font-bold text-[#1a1f36] mb-4 flex items-center gap-2">
                    <Globe className="h-4 w-4 text-indigo-600" /> System Health
                </h3>
                {workingYear?.status === 'PLANNING' ? (
                <div className="space-y-4">
                    <p className="text-[13px] text-slate-600 leading-relaxed">
                        The registry <span className="font-semibold text-[#1a1f36]">{workingYear.label}</span> requires initialization protocols to begin registration.
                    </p>
                    <Link href="/admin/academic" className="flex items-center justify-center w-full py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-md hover:bg-indigo-700 transition-all shadow-sm">
                        Start Setup Wizard
                    </Link>
                </div>
                ) : (
                    <div className="space-y-3">
                        <div className="flex justify-between items-center py-2 border-b border-slate-50">
                            <span className="text-xs text-slate-500 font-medium uppercase tracking-wider">Health</span>
                            <span className="text-xs font-bold text-emerald-600">STABLE</span>
                        </div>
                        <div className="flex justify-between items-center py-2">
                            <span className="text-xs text-slate-500 font-medium uppercase tracking-wider">Operations</span>
                            <span className="text-xs font-bold text-slate-700">{currentYear ? 'ACTIVE' : 'READY'}</span>
                        </div>
                    </div>
                )}
            </div>
          </div>

<div className="bg-white border border-[#e3e8ee] rounded-xl p-2 shadow-sm">
              <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest px-4 py-3">Core Modules</h3>
              <div className="space-y-0.5">
                 {coreModules.map(({ moduleId, state, ctaDisabled }) => {
                    // Map module IDs to display labels
                    const labels: Record<string, string> = {
                      grades: 'Grade Structure',
                      subjects: 'Subject Registry',
                      schemes: 'Assessment Schemes',
                      terms: 'Term Planning',
                      mappings: 'Curriculum Mapping',
                    };
                    return (
                      <button 
                        key={moduleId} 
                        disabled={ctaDisabled}
                        className={cn(
                          "w-full text-left px-4 py-2.5 text-[13px] font-medium rounded-lg flex justify-between items-center group transition-all",
                          state === 'available' && "hover:bg-indigo-50 hover:text-indigo-700",
                          state === 'restricted' && "hover:bg-amber-50 hover:text-amber-700",
                          state === 'locked' && "opacity-30 grayscale cursor-not-allowed"
                        )}
                      >
                        <span>{labels[moduleId] || moduleId}</span>
                        <span className={cn("text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wide",
                          state === 'available' && "bg-emerald-100 text-emerald-700",
                          state === 'restricted' && "bg-amber-100 text-amber-700",
                          state === 'locked' && "bg-slate-100 text-slate-500"
                        )}>
                          {state === 'locked' ? 'Locked' : state === 'restricted' ? 'Limited' : 'Ready'}
                        </span>
                      </button>
                    );
                  })}
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}

/* KPI Sub-component refined for professional look */
function KPIBox({ label, val, status, isPositive, isNeutral }: { label: string; val: string; status: string; isPositive?: boolean; isNeutral?: boolean }) {
    return (
        <div className="bg-white border border-[#e3e8ee] p-5 rounded-xl shadow-sm hover:border-indigo-200 transition-all group">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3 group-hover:text-indigo-600 transition-colors">{label}</p>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-bold tracking-tight text-[#1a1f36]">{val}</span>
              <span className={cn(
                "text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase tracking-tight", 
                isPositive ? "bg-emerald-50 text-emerald-700 border-emerald-100" : 
                isNeutral ? "bg-indigo-50 text-indigo-700 border-indigo-100" : 
                "bg-slate-50 text-slate-500 border-slate-100"
              )}>
                {status}
              </span>
            </div>
        </div>
    );
}