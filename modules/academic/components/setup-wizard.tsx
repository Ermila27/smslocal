'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLaunchCenterStore } from '@/modules/launch-center/store/launch-center.store';
import { useAcademicSystem } from '@/modules/academic/hooks/use-academic-system';
import { transitionAcademicYearStatusAction } from '@/modules/academic/actions/smart-actions';
import { useAcademicRefresh } from '@/modules/academic/hooks/use-academic-refresh';
import { SetupStepsConfig } from './year-guidance';
import * as engine from '@/modules/academic/rules/truth.engine';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import {
  Calendar, Clock, Layers, BookOpen, ClipboardList, FileCheck,
  UserCheck, GraduationCap, Grid3X3, Users, BookMarked, CheckCircle2,
  BarChart3, ChevronRight, AlertTriangle, Shield,
  Zap, Loader2, ArrowRight, CheckCheck, Database,
  AlertOctagon, RefreshCw
} from 'lucide-react';

const STEP_ICONS: Record<string, React.ElementType> = {
  academic_year: Calendar, terms: Clock, grades: Layers,
  subjects: BookOpen, assessment_schemes: ClipboardList,
  assessment_mapping: FileCheck, staff: UserCheck,
  student_registration: GraduationCap, sections: Grid3X3,
  staff_assignments: Users, gradebook: BookMarked,
  attendance: CheckCircle2, reports: BarChart3,
};

interface Counts {
  termsCount: number;
  gradesCount: number;
  subjectsCount: number;
  schemesCount: number;
  mappingsCount: number;
  sectionsCount: number;
}

function isFoundationComplete(counts: Counts | null): boolean {
  if (!counts) return false;
  return Boolean(
    counts.termsCount > 0 &&
    counts.gradesCount > 0 &&
    counts.subjectsCount > 0 &&
    counts.schemesCount > 0 &&
    counts.mappingsCount > 0
  );
}

function canTransitionToRegistration(counts: Counts | null): boolean {
  if (!counts) return false;
  return Boolean(
    counts.termsCount > 0 &&
    counts.gradesCount > 0
  );
}

function canTransitionToActive(counts: Counts | null): boolean {
  return isFoundationComplete(counts);
}

export function SetupWizard() {
  const router = useRouter();
  const { refresh } = useAcademicRefresh();
  
  const { 
    viewingYear, 
    isLoading, 
    isHydrated, 
    system: systemState 
  } = useAcademicSystem();

  // Use viewing counts from the truth hook's metadata
  const counts = (systemState?.metadata as unknown as Counts) || null;

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [showWarningModal, setShowWarningModal] = useState(false);
  const [pendingAction, setPendingAction] = useState<{ type: string; action: () => void } | null>(null);

  if (isLoading || !isHydrated) return <div className="p-4 space-y-2 animate-pulse"><div className="h-8 bg-slate-100 rounded w-full" /><div className="h-64 bg-slate-50 rounded w-full" /></div>;
  if (!viewingYear || !systemState) return null;

  const yearPhaseValue = systemState.phase;
  const permissions = systemState.permissions;

  const countMap: Record<string, number> = {
    terms: counts?.termsCount ?? 0,
    grades: counts?.gradesCount ?? 0,
    subjects: counts?.subjectsCount ?? 0,
    assessment_schemes: counts?.schemesCount ?? 0,
    assessment_mapping: counts?.mappingsCount ?? 0,
  };

  const hasTerm = (counts?.termsCount ?? 0) > 0;
  const hasGrade = (counts?.gradesCount ?? 0) > 0;
  const hasSubject = (counts?.subjectsCount ?? 0) > 0;
  const hasScheme = (counts?.schemesCount ?? 0) > 0;
  const hasMapping = (counts?.mappingsCount ?? 0) > 0;

  const foundationIds = ['terms', 'grades', 'subjects', 'assessment_schemes', 'assessment_mapping'];
  const foundationSteps = SetupStepsConfig.filter(s => foundationIds.includes(s.id));
  const progressPct = foundationSteps.length > 0 
    ? Math.round(([hasTerm, hasGrade, hasSubject, hasScheme, hasMapping].filter(Boolean).length / foundationSteps.length) * 100)
    : 0;

  const handleTransition = async (newStatus: 'REGISTRATION' | 'ACTIVE') => {
    const warningForActive = 'WARNING: Once activated to ACTIVE, core structure (grades, subjects, schemes) becomes locked. Students can now be enrolled in gradebook. Are you sure?';
    
    if (newStatus === 'ACTIVE') {
      setPendingAction({ type: warningForActive, action: () => performTransition('ACTIVE') });
      setShowWarningModal(true);
      return;
    }
    
    await performTransition(newStatus);
  };

  const performTransition = async (status: 'REGISTRATION' | 'ACTIVE') => {
    setIsTransitioning(true);
    try {
      const res = await transitionAcademicYearStatusAction({ year_id: viewingYear.id, new_status: status });
      if (res.success) {
        toast.success(`System state: ${status}`);
        await refresh();
      } else {
        toast.error(res.error?.message || 'Transition Failed');
      }
    } finally { 
      setIsTransitioning(false);
      setShowWarningModal(false);
      setPendingAction(null);
    }
  };

  const confirmAction = () => {
    if (pendingAction?.action) {
      pendingAction.action();
    }
    setShowWarningModal(false);
    setPendingAction(null);
  };

  const selectedStep = SetupStepsConfig.find(s => s.id === selectedId);
  
  const stepHasData = (stepId: string): boolean => {
    switch (stepId) {
      case 'terms': return (counts?.termsCount ?? 0) > 0;
      case 'grades': return (counts?.gradesCount ?? 0) > 0;
      case 'subjects': return (counts?.subjectsCount ?? 0) > 0;
      case 'assessment_schemes': return (counts?.schemesCount ?? 0) > 0;
      case 'assessment_mapping': return (counts?.mappingsCount ?? 0) > 0;
      case 'sections': return (counts?.sectionsCount ?? 0) > 0;
      case 'staff': return false;
      default: return false;
    }
  };
  
  const showOpenReg = viewingYear.status === 'PLANNING' && hasTerm && hasGrade;
  const showActivate = viewingYear.status === 'REGISTRATION' && hasTerm && hasGrade && hasSubject && hasScheme && hasMapping;

  function capitalize(s: string): string {
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

 return (
    <div className="flex flex-col h-[calc(100vh-180px)] min-h-[700px] bg-white border border-[#e3e8ee] rounded-xl shadow-sm overflow-hidden text-[#1a1f36] font-sans">
      
      {/* Warning Modal */}
      {showWarningModal && (
        <div className="fixed inset-0 bg-[#1a1f36]/40 backdrop-blur-[2px] flex items-center justify-center z-[100]">
          <div className="bg-white rounded-xl p-8 max-w-md shadow-xl border border-[#e3e8ee]">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-amber-50 rounded-full">
                <AlertOctagon className="h-6 w-6 text-amber-600" />
              </div>
              <h3 className="text-lg font-bold text-[#1a1f36]">Security Protocol</h3>
            </div>
            <p className="text-sm text-slate-600 mb-8 leading-relaxed">
              {pendingAction?.type || "You are about to perform a restricted system action."}
            </p>
            <div className="flex gap-3 justify-end">
              <button 
                onClick={() => setShowWarningModal(false)} 
                className="px-5 py-2 text-sm font-semibold text-slate-500 hover:bg-slate-50 rounded-lg"
              >
                Cancel
              </button>
              <button 
                onClick={confirmAction} 
                className="px-5 py-2 text-sm font-semibold bg-amber-600 text-white hover:bg-amber-700 rounded-lg"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between px-6 py-3.5 bg-white border-b border-[#e3e8ee]">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2.5">
            <div className="bg-indigo-50 p-1.5 rounded-md">
              <Database className="h-4 w-4 text-indigo-600" />
            </div>
            <span className="text-[10px] font-black uppercase tracking-[0.15em] text-slate-400">Registry // Core</span>
          </div>
          <div className="h-4 w-[1px] bg-[#e3e8ee]" />
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[#1a1f36]">{viewingYear.label}</span>
              <span className={cn(
                "text-[9px] px-2 py-0.5 rounded-full font-bold uppercase border",
                viewingYear.status === 'ACTIVE' ? "bg-emerald-50 border-emerald-100 text-emerald-700" : "bg-slate-50 border-slate-200 text-slate-500"
              )}>{viewingYear.status}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-8">
          <div className="flex items-center gap-6">
            <div className="flex flex-col items-end">
              <span className="text-[9px] font-black uppercase tracking-[0.1em] text-slate-400">Integrity_Pulse</span>
              <div className="flex items-center gap-2">
                <div className="w-20 h-1 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-indigo-600 transition-all" style={{ width: `${progressPct}%` }} />
                </div>
                <span className="text-[10px] font-black text-slate-500">{progressPct}%</span>
              </div>
            </div>
          </div>

          <div className="h-4 w-[1px] bg-[#e3e8ee]" />

          <div className="flex items-center gap-4">
            {showOpenReg || showActivate ? (
              <div className="flex items-center gap-3">
                <span className="text-[9px] font-black uppercase tracking-[0.1em] text-emerald-600">Promotion_Ready</span>
                <button 
                  onClick={() => handleTransition(showOpenReg ? 'REGISTRATION' : 'ACTIVE')}
                  disabled={isTransitioning}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest flex items-center gap-2 border",
                    showOpenReg ? "bg-slate-900 border-slate-900 text-white" : "bg-white border-emerald-500 text-emerald-600"
                  )}
                >
                  {isTransitioning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Zap className="h-3.5 w-3.5" />}
                  {showOpenReg ? "Push_To_Reg" : "Push_To_Active"}
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-end">
                <span className="text-[9px] font-black uppercase tracking-[0.1em] text-slate-400">Promotion_Lock</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <div className="w-64 border-r border-[#e3e8ee] bg-[#f8fafc] flex flex-col">
          <nav className="flex-1 overflow-y-auto p-3 space-y-1">
            {SetupStepsConfig.map((step) => {
              const Icon = STEP_ICONS[step.id] || ChevronRight;
              const isSelected = selectedId === step.id;
              const hasData = stepHasData(step.id);
              const stepStatus = hasData ? 'completed' : 'pending';
              
              return (
                <button
                  key={step.id}
                  onClick={() => setSelectedId(step.id)}
                  className={cn(
                    "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] transition-all",
                    isSelected 
                      ? "bg-white text-indigo-600 shadow-sm border border-[#e3b8ee] font-bold" 
                      : "text-slate-500 hover:bg-slate-200/50 font-medium"
                  )}
                >
                  <Icon className={cn("h-4 w-4 shrink-0", isSelected ? "text-indigo-600" : "text-slate-400")} />
                  <span className="flex-1 text-left truncate">{step.label}</span>
                  {countMap[step.id] !== undefined && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-200/50 text-slate-500">
                      {countMap[step.id]}
                    </span>
                  )}
                  {stepStatus === 'completed' && <CheckCheck className="h-3.5 w-3.5 text-emerald-500" />}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Detail Workspace */}
        <div className="flex-1 bg-white overflow-y-auto">
          {selectedStep ? (
            <div className="p-10 max-w-4xl space-y-8">
              <header className="space-y-3">
                <div className="flex items-center gap-2 text-indigo-600">
                  <span className="text-[11px] font-bold uppercase tracking-[0.2em]">Module Registry</span>
                </div>
                <h2 className="text-3xl font-extrabold tracking-tight text-[#1a1f36] leading-none">
                  {selectedStep.label}
                </h2>
                <p className="text-sm text-slate-500 leading-relaxed max-w-2xl font-medium">
                  {selectedStep.description}
                </p>
              </header>

              <div className="grid grid-cols-4 gap-6">
                <div className="p-5 border border-[#e3b8ee] rounded-xl bg-white shadow-sm">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Registry Count</label>
                  <div className="text-3xl font-bold text-[#1a1f36]">
                    {countMap[selectedId!] ?? 0}
                  </div>
                </div>
                <div className="p-5 border border-[#e3b8ee] rounded-xl bg-[#f8fafc] col-span-3">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">System Intelligence</label>
                  <p className="text-[13px] text-slate-600 font-medium leading-relaxed">
                    {selectedStep.helper || "Module is synchronized with primary registry."}
                  </p>
                </div>
              </div>

              {selectedStep.dependencies.length > 0 && (
                <div className="p-4 bg-[#1a1f36] text-white rounded-xl flex items-center gap-5">
                  <div className="h-10 w-10 rounded-full bg-indigo-500/20 flex items-center justify-center border border-indigo-500/30">
                    <Shield className="h-5 w-5 text-indigo-300" />
                  </div>
                  <div className="flex-1">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-indigo-300/60">Logic Constraints</p>
                    <p className="text-xs font-semibold mt-0.5 tracking-wide">
                      REQUIRED: {selectedStep.dependencies.map((d) => d).join(' • ')}
                    </p>
                  </div>
                </div>
              )}

              <footer className="pt-8 border-t border-[#f0f4ff] flex justify-end">
                <Link 
                  href={selectedStep.route ?? '#'} 
                  className="px-8 py-3 text-sm font-bold rounded-xl shadow-sm transition-all flex items-center gap-3 bg-indigo-600 text-white hover:bg-indigo-700"
                >
                  Manage Registry <ArrowRight className="h-4 w-4" />
                </Link>
              </footer>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center bg-[#f8fafc]">
              <div className="flex flex-col items-center text-center px-6">
                <div className="h-16 w-16 bg-white border border-[#e3b8ee] rounded-2xl flex items-center justify-center shadow-sm mb-4">
                  <Database className="h-8 w-8 text-slate-300" />
                </div>
                <h3 className="text-lg font-bold text-[#1a1f36]">Registry Initialization</h3>
                <p className="text-sm text-slate-400 max-w-[240px] mt-2">Select a module from the sidebar to view detailed configuration protocols.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}