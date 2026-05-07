'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { 
  getGradesWithStatsAction, 
  updateGradeAction,
  toggleGradeStatusAction,
  seedGradeLevelAction,
} from '@/modules/academic/actions';
import type { SeedLevel } from '@/modules/academic/actions';
import { useAcademicSystem } from '@/modules/academic/hooks/use-academic-system';
import { buildModuleUIState } from '@/modules/academic/ui/module-ui-state';
import { EDUCATION_LEVELS } from '@/modules/academic/validation/academic.schema';
import type { GradeWithStats } from '@/modules/academic/types/academic.types';
import type { EducationLevel } from '@/modules/academic/validation/academic.schema';
import { queryKeys } from '@/lib/query-keys';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Dialog } from '@/shared/components/ui/dialog';
import { cn } from '@/lib/utils';
import { 
  GraduationCap, 
  Loader2,
  Pencil,
  Power,
  PowerOff,
  School,
  Users,
  Layers,
  Settings,
  RefreshCw,
  ChevronRight,
  LayoutGrid,
  Building2,
  ArrowRight,
  AlertTriangle,
  Plus,
} from 'lucide-react';

// ─── Static Configuration ─────────────────────────────────────────────────────

const SEED_OPTIONS: { key: SeedLevel; label: string; description: string; count: number }[] = [
  { key: 'kindergarten', label: 'Kindergarten',    description: 'KG-1 through KG-3',         count: 3  },
  { key: 'primary',      label: 'Primary School',  description: 'Grade 1 through Grade 5',   count: 5  },
  { key: 'middle',       label: 'Middle School',   description: 'Grade 6 through Grade 8',   count: 3  },
  { key: 'highschool',   label: 'High School',     description: 'Grade 9 through Grade 12',  count: 4  },
];

const LEVEL_STYLES: Record<string, { bg: string; border: string; text: string; dot: string }> = {
  kindergarten: { bg: 'bg-purple-50', border: 'border-purple-100', text: 'text-purple-700', dot: '#a78bfa' },
  primary:      { bg: 'bg-blue-50',   border: 'border-blue-100',   text: 'text-blue-700',   dot: '#60a5fa' },
  middle:       { bg: 'bg-emerald-50',border: 'border-emerald-100',text: 'text-emerald-700',dot: '#34d399' },
  highschool:   { bg: 'bg-amber-50',  border: 'border-amber-100',  text: 'text-amber-700',  dot: '#fbbf24' },
};

function SkeletonRow() {
  return (
    <tr className="animate-pulse border-b border-slate-50">
      <td className="px-6 py-4"><div className="h-4 w-28 rounded bg-slate-100" /></td>
      <td className="px-6 py-4"><div className="h-4 w-16 rounded bg-slate-100" /></td>
      <td className="px-6 py-4"><div className="h-4 w-16 rounded bg-slate-100" /></td>
      <td className="px-6 py-4"><div className="h-5 w-16 rounded bg-slate-100" /></td>
      <td className="px-6 py-4 text-right"><div className="h-7 w-28 rounded bg-slate-100 ml-auto" /></td>
    </tr>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────

export default function GradesPage() {
  const queryClient = useQueryClient();
  const { system: systemState, isHydrated } = useAcademicSystem();  
  
  // UI state for seed panel ONLY - don't let this block grades display
  const uiState = (isHydrated && systemState) 
    ? buildModuleUIState('grades', systemState) 
    : { ctaDisabled: true, isWarning: false, state: 'locked' as const };

  // Modal state
  const [showSeedPanel, setShowSeedPanel] = useState(false);
  const [seedConfirmModal, setSeedConfirmModal] = useState<{ open: boolean; option: typeof SEED_OPTIONS[number] | null }>({ open: false, option: null });
  const [editModal, setEditModal]    = useState<{ open: boolean; grade: GradeWithStats | null; name: string }>({ open: false, grade: null, name: '' });
  const [toggleModal, setToggleModal] = useState<{ open: boolean; grade: GradeWithStats | null }>({ open: false, grade: null });

  // Data fetching — query key driven by the central registry
  const { data: grades = [], isLoading, isError, refetch } = useQuery({
    queryKey: queryKeys.academic.grades,
    queryFn: getGradesWithStatsAction,
    select: (result) => (result.success && result.data ? (result.data as GradeWithStats[]) : []),
  });

  // Group grades by education level for sectioned table rendering
  const groupedGrades = useMemo(() => {
    return grades.reduce((acc, grade) => {
      const level = grade.education_level as EducationLevel;
      if (!acc[level]) acc[level] = [];
      acc[level].push(grade);
      return acc;
    }, {} as Record<EducationLevel, GradeWithStats[]>);
  }, [grades]);

  // Summary stats for sidebar context
  const totalActive   = grades.filter(g => g.is_active).length;
  const totalSections = grades.reduce((s, g) => s + (g.sections_count ?? 0), 0);
  const totalStudents = grades.reduce((s, g) => s + (g.students_count ?? 0), 0);

  // ── Mutations ──────────────────────────────────────────────────────────────

  const updateMutation = useMutation({
    mutationFn: updateGradeAction,
    onSuccess: (result) => {
      if (result.success) {
        toast.success(result.message || 'Grade renamed');
        setEditModal({ open: false, grade: null, name: '' });
        queryClient.invalidateQueries({ queryKey: queryKeys.academic.grades });
      } else {
        toast.error(result.error?.message || 'Failed to rename grade');
      }
    },
  });

  const toggleMutation = useMutation({
    mutationFn: toggleGradeStatusAction,
    onSuccess: (result) => {
      if (result.success) {
        toast.success(result.message || 'Grade status updated');
        setToggleModal({ open: false, grade: null });
        queryClient.invalidateQueries({ queryKey: queryKeys.academic.grades });
      } else {
        toast.error(result.error?.message || 'Failed to update status');
      }
    },
  });

  const seedMutation = useMutation({
    mutationFn: seedGradeLevelAction,
    onSuccess: (result) => {
      if (result.success) {
        toast.success(result.message || 'Grades seeded');
        queryClient.invalidateQueries({ queryKey: queryKeys.academic.grades });
      } else {
        toast.error(result.error?.message || 'Failed to seed grades');
      }
    },
  });

  // ── Handlers ───────────────────────────────────────────────────────────────

  const openEditModal   = (grade: GradeWithStats) => setEditModal({ open: true, grade, name: grade.level_name });
  const openToggleModal = (grade: GradeWithStats) => setToggleModal({ open: true, grade });
  const openSeedConfirm = (option: typeof SEED_OPTIONS[number]) => setSeedConfirmModal({ open: true, option });

  // ── Handlers ───────────────────────────────────────────────────────────────

  return (
    <div className="flex h-screen overflow-hidden bg-[var(--color-background)] selection:bg-[var(--color-sidebar-active-bg)]">

      {/* ── 1. Registry Controller (Sidebar) ────────────────────────────────── */}
      <aside className="w-[340px] flex flex-col border-r border-[var(--color-border)] bg-white">
        <div className="p-6 border-b border-[var(--color-border)]">
        
          <h1 className="text-xl font-bold text-[var(--color-foreground)] tracking-tight">Grade Registry</h1>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-8 space-y-8">

          {/* Registry Telemetry */}
          {grades.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[10px] font-black uppercase tracking-[0.15em] text-slate-400">System_Telemetry</h2>
                <span className="text-[9px] font-mono text-[var(--color-primary)]">LIVE_FEED</span>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: 'Active',    value: totalActive,   color: 'text-emerald-600' },
                  { label: 'Sections',  value: totalSections, color: 'text-[var(--color-primary)]' },
                  { label: 'Students',  value: totalStudents, color: 'text-amber-600' },
                ].map(stat => (
                  <div key={stat.label} className="p-3 bg-white border border-[var(--color-border)] rounded shadow-sm text-center">
                    <p className={`text-lg font-bold font-mono tracking-tighter ${stat.color}`}>
                      {stat.value.toString().padStart(2, '0')}
                    </p>
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-1.5">{stat.label}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Curriculum Seeding Control */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[10px] font-black uppercase tracking-[0.15em] text-slate-400">Curriculum_Seeding</h2>
              <button
                onClick={() => setShowSeedPanel(!showSeedPanel)}
                className="text-[9px] font-black text-[var(--color-primary)] hover:opacity-80 uppercase tracking-widest transition-opacity cursor-pointer"
              >
                [{showSeedPanel ? 'Collapse' : 'Expand_Control'}]
              </button>
            </div>

            {!showSeedPanel ? (
              <button
                onClick={() => setShowSeedPanel(true)}
                className="w-full flex items-center gap-4 p-4 bg-white border border-[var(--color-border)] rounded-lg hover:border-[var(--color-primary)] hover:shadow-md transition-all cursor-pointer group text-left"
              >
                <div className="h-10 w-10 rounded-lg bg-[var(--color-sidebar-active-bg)] flex items-center justify-center border border-[var(--color-primary)]/10 text-[var(--color-primary)] group-hover:bg-[var(--color-primary)] group-hover:text-white transition-colors">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[13px] font-bold text-[var(--color-foreground)] leading-none">{grades.length > 0 ? 'Inject More Levels' : 'Initialize Structure'}</p>
                  <p className="text-[11px] text-slate-400 font-medium mt-1.5 leading-none">Seed national curriculum schema</p>
                </div>
                <ChevronRight className="h-4 w-4 text-slate-300 ml-auto group-hover:text-[var(--color-primary)] transition-transform group-hover:translate-x-1" />
              </button>
            ) : (
              <div className="space-y-2 p-1.5 bg-[var(--color-background)] border border-[var(--color-border)] rounded-lg shadow-inner">
                {SEED_OPTIONS.map((opt) => {
                  const isSeeding = seedMutation.isPending && seedMutation.variables === opt.key;
                  return (
                    <button
                      key={opt.key}
                      onClick={() => openSeedConfirm(opt)}
                      disabled={seedMutation.isPending || uiState.ctaDisabled}
                      className={cn(
                        "w-full flex items-center gap-3 p-3 bg-white rounded border text-left transition-all cursor-pointer disabled:opacity-50 group",
                        uiState.isWarning ? "border-amber-200 hover:border-amber-400" : "border-[var(--color-border)] hover:border-[var(--color-primary)]"
                      )}
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-[12px] font-bold text-[var(--color-foreground)] group-hover:text-[var(--color-primary)] truncate transition-colors">{opt.label}</p>
                        <p className="text-[10px] text-slate-400 font-medium mt-0.5">{opt.description}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[9px] font-bold text-[var(--color-primary)] border border-[var(--color-primary)]/20 bg-[var(--color-sidebar-active-bg)] px-1.5 py-0.5 rounded leading-none tabular-nums">
                          {opt.count} GRADES
                        </span>
                        {isSeeding
                          ? <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--color-primary)]" />
                          : <ArrowRight className="h-3.5 w-3.5 text-slate-300 group-hover:text-[var(--color-primary)] opacity-0 group-hover:opacity-100 transition-all group-hover:translate-x-0.5" />
                        }
                      </div>
                    </button>
                  );
                })}
                {uiState.isWarning && (
                  <p className="text-[10px] text-amber-600 font-bold uppercase tracking-tight text-center mt-3 px-2 leading-tight">
                    Institutional Alert: Registry modification in current phase requires manual override authorization.
                  </p>
                )}
              </div>
            )}
          </section>

          {/* Institutional Protocol */}
          <section className="pt-8 border-t border-[var(--color-border)] space-y-4">
            <h3 className="text-[10px] font-black uppercase tracking-[0.15em] text-slate-400">Institutional_Protocols</h3>
            <div className="space-y-4">
              {[
                "Seeding aligns with Ethiopian National Curriculum standards.",
                "Grade deactivation state is preserved across sync cycles.",
                "Renaming levels updates academic mapping references dynamically."
              ].map((rule, idx) => (
                <div key={idx} className="flex gap-3">
                  <div className="h-1 w-1 rounded-full bg-[var(--color-primary)] mt-1.5 shrink-0 opacity-50" />
                  <p className="text-[11px] text-slate-500 font-medium leading-relaxed">{rule}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </aside>

      {/* ── 2. Grade Directory (Main Content) ────────────────────────────── */}
      <main className="flex-1 flex flex-col bg-[var(--color-background)] overflow-hidden">

        {/* Global Toolbar */}
        <header className="h-14 flex items-center justify-between px-8 bg-white border-b border-[var(--color-border)] z-10 shrink-0">
        

          <div className="flex items-center gap-5">
            
            <button
              onClick={() => refetch()}
              disabled={isLoading}
              className="flex items-center gap-2 text-[11px] font-bold text-[var(--color-primary)] hover:opacity-80 transition-opacity disabled:opacity-50 cursor-pointer uppercase tracking-widest"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", isLoading && "animate-spin")} />
              Sync_Registry
            </button>
          </div>
        </header>

        {/* Directory Workspace */}
        <div className="flex-1 overflow-y-auto p-8">

          {isLoading ? (
            <div className="bg-white border border-[var(--color-border)] rounded-lg overflow-hidden shadow-sm">
              <table className="w-full text-left">
                <tbody><SkeletonRow /><SkeletonRow /><SkeletonRow /><SkeletonRow /></tbody>
              </table>
            </div>
          ) : isError ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <AlertTriangle className="h-12 w-12 text-rose-200 mb-4" />
              <p className="text-sm font-bold text-slate-900">Critical Registry Error</p>
              <p className="text-xs text-slate-500 mt-2">Failed to synchronize the grade schema.</p>
              <Button variant="outline" size="sm" onClick={() => refetch()} className="mt-6 font-bold uppercase tracking-widest text-[10px]">Retry_Connection</Button>
            </div>
          ) : grades.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-32 text-center">
              <Building2 className="h-16 w-16 text-slate-200 mb-6" />
              <h3 className="text-base font-bold text-slate-900 tracking-tight">Empty Academic Registry</h3>
              <p className="text-[13px] text-slate-500 mt-2 max-w-[320px] leading-relaxed font-medium">
                No grade structure has been defined. Use the seeding control to initialize the Ethiopian National Curriculum levels.
              </p>
              <button
                onClick={() => setShowSeedPanel(true)}
                className="mt-8 btn-enterprise flex items-center gap-3 px-6 py-2.5"
              >
                <Plus className="h-4 w-4" /> Initialize Structure
              </button>
            </div>
          ) : (
            <div className="space-y-8 pb-12">
              {(Object.keys(EDUCATION_LEVELS) as EducationLevel[]).map((level) => {
                const levelGrades = groupedGrades[level];
                if (!levelGrades?.length) return null;

                return (
                  <div key={level} className="bg-white border border-[var(--color-border)] rounded-lg overflow-hidden shadow-sm">
                    {/* Level Partition Header */}
                    <div className="px-6 py-4 border-b border-[var(--color-border)] bg-slate-50/50 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded bg-white flex items-center justify-center border border-[var(--color-border)] shadow-sm text-[var(--color-primary)]">
                          <GraduationCap className="h-4 w-4" />
                        </div>
                        <div>
                          <h3 className="text-[13px] font-bold text-[var(--color-foreground)] tracking-tight">
                            {EDUCATION_LEVELS[level].label}
                          </h3>
                          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.1em] mt-0.5">Partition_Context</p>
                        </div>
                      </div>
                      <span className="text-[11px] font-mono font-bold text-[var(--color-primary)] bg-white border border-[var(--color-primary)]/20 px-2.5 py-1 rounded">
                        {levelGrades.length.toString().padStart(2, '0')} NODES_ACTIVE
                      </span>
                    </div>

                    <table className="w-full text-left">
                      <thead>
                        <tr className="border-b border-[var(--color-border)] bg-white">
                          <th className="px-8 py-3 text-[10px] font-black text-slate-400 uppercase tracking-widest w-[40%]">GRADE_IDENTIFIER</th>
                          <th className="px-8 py-3 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">SECTIONS</th>
                          <th className="px-8 py-3 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">ENROLLMENT</th>
                          <th className="px-8 py-3 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">STATUS</th>
                          <th className="px-8 py-3 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">OPERATIONS</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--color-border)]">
                        {levelGrades.map((grade) => {
                          const isActive = grade.is_active;
                          return (
                            <tr
                              key={grade.id}
                              className={cn(
                                "transition-colors group",
                                isActive ? "hover:bg-[var(--color-sidebar-active-bg)]/50" : "bg-slate-50/30 grayscale opacity-60"
                              )}
                            >
                              <td className="px-8 py-4">
                                <span className={cn("text-[14px] font-bold tracking-tight", isActive ? "text-[var(--color-foreground)]" : "text-slate-400 line-through")}>
                                  {grade.level_name}
                                </span>
                              </td>
                              <td className="px-8 py-4 text-center">
                                <span className="text-[13px] font-mono font-bold text-slate-600 tabular-nums">
                                  {grade.sections_count?.toString().padStart(2, '0') ?? '00'}
                                </span>
                              </td>
                              <td className="px-8 py-4 text-center">
                                <span className="text-[13px] font-mono font-bold text-slate-600 tabular-nums">
                                  {grade.students_count?.toString().padStart(3, '0') ?? '000'}
                                </span>
                              </td>
                              <td className="px-8 py-4">
                                <div className="flex justify-center">
                                  {isActive ? (
                                    <div className="flex items-center gap-2 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
                                      <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                      <span className="text-[10px] font-black text-emerald-700 uppercase tracking-widest">Operational</span>
                                    </div>
                                  ) : (
                                    <div className="flex items-center gap-2 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                                      <div className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                                      <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Offline</span>
                                    </div>
                                  )}
                                </div>
                              </td>
                              <td className="px-8 py-4 text-right">
                                <div className="flex items-center justify-end gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <button
                                    onClick={() => openEditModal(grade)}
                                    className="p-1.5 rounded border border-[var(--color-border)] bg-white text-slate-400 hover:text-[var(--color-primary)] hover:border-[var(--color-primary)] transition-all"
                                    title="Rename"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </button>

                                  <button
                                    onClick={() => openToggleModal(grade)}
                                    disabled={toggleMutation.isPending}
                                    className={cn(
                                      "p-1.5 rounded border transition-all cursor-pointer",
                                      isActive 
                                        ? "border-rose-100 text-rose-400 hover:bg-rose-50 hover:text-rose-600" 
                                        : "border-emerald-100 text-emerald-400 hover:bg-emerald-50 hover:text-emerald-600"
                                    )}
                                    title={isActive ? 'Deactivate' : 'Activate'}
                                  >
                                    <Power className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* ── 3. Operational Dialogs ────────────────────────────────────────── */}
      
      {/* Rename Module */}
      <Dialog
        open={editModal.open}
        onClose={() => !updateMutation.isPending && setEditModal({ open: false, grade: null, name: '' })}
        title="Override_Identifier"
        className="max-w-[400px]"
      >
        <div className="space-y-6 pt-2">
          <div className="p-4 rounded border border-[var(--color-border)] bg-[var(--color-background)] space-y-3">
             <div className="flex justify-between items-center text-[11px] font-bold uppercase tracking-widest text-slate-400">
               <span>Original_ID</span>
               <span className="text-[var(--color-foreground)] font-mono">{editModal.grade?.level_name}</span>
             </div>
             <div className="h-px bg-[var(--color-border)] opacity-60" />
             <p className="text-[11px] text-slate-500 font-medium leading-relaxed italic">
               Caution: Overriding the identifier will propagate through all linked enrollment tables.
             </p>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-[0.15em] text-slate-400">New_Identifier</label>
            <Input
              value={editModal.name}
              onChange={(e) => setEditModal(prev => ({ ...prev, name: e.target.value }))}
              placeholder="e.g. GR_09_A"
              className="h-11 font-bold tracking-tight rounded border-[var(--color-border)] focus:border-[var(--color-primary)] px-4"
              autoFocus
            />
          </div>

          <div className="flex gap-4">
            <Button
              variant="ghost"
              onClick={() => setEditModal({ open: false, grade: null, name: '' })}
              disabled={updateMutation.isPending}
              className="flex-1 h-11 text-[11px] font-bold uppercase tracking-widest text-slate-400"
            >
              Abort
            </Button>
            <Button
              onClick={() => editModal.grade && updateMutation.mutate({ grade_id: editModal.grade.id, level_name: editModal.name.trim() })}
              disabled={!editModal.name.trim() || editModal.name.trim() === editModal.grade?.level_name || updateMutation.isPending}
              className="flex-1 h-11 btn-enterprise"
            >
              {updateMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Commit_Override'}
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Protocol Toggle Modal */}
      <Dialog
        open={toggleModal.open}
        onClose={() => !toggleMutation.isPending && setToggleModal({ open: false, grade: null })}
        title={toggleModal.grade?.is_active ? 'Protocol_Deactivation_Request' : 'Protocol_Activation_Request'}
        className="max-w-[420px]"
      >
        <div className="space-y-6 pt-2">
          <div className="p-5 rounded-lg border border-[var(--color-border)] bg-[var(--color-background)]">
            <div className="flex justify-between items-center mb-4">
               <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Target_Node</span>
               <span className="text-[13px] font-bold text-[var(--color-foreground)]">{toggleModal.grade?.level_name}</span>
            </div>
            <div className="grid grid-cols-2 gap-4">
               <div className="p-3 bg-white border border-[var(--color-border)] rounded text-center">
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">State</p>
                  <p className={cn("text-[11px] font-bold uppercase", toggleModal.grade?.is_active ? "text-emerald-600" : "text-rose-600")}>
                    {toggleModal.grade?.is_active ? "Operational" : "Offline"}
                  </p>
               </div>
               <div className="p-3 bg-white border border-[var(--color-border)] rounded text-center">
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Impact</p>
                  <p className="text-[11px] font-bold text-amber-600 uppercase">Registry_Locked</p>
               </div>
            </div>
          </div>

          <p className="text-[12px] text-slate-500 font-medium leading-relaxed bg-slate-50 p-4 rounded border-l-2 border-[var(--color-primary)]">
            {toggleModal.grade?.is_active
              ? "Deactivating this node will sever logical links to enrollment and scheduling components. Data remains persistent in the master registry."
              : "Activating this node will restore its position in the academic graph, enabling immediate enrollment and curriculum assignment."
            }
          </p>

          <div className="flex gap-4">
            <Button
              variant="ghost"
              onClick={() => setToggleModal({ open: false, grade: null })}
              disabled={toggleMutation.isPending}
              className="flex-1 h-11 text-[11px] font-bold uppercase tracking-widest text-slate-400"
            >
              Abort
            </Button>
            <Button
              onClick={() => toggleModal.grade && toggleMutation.mutate({ grade_id: toggleModal.grade.id })}
              disabled={toggleMutation.isPending}
              className={cn(
                "flex-1 h-11 text-[11px] font-bold uppercase tracking-widest text-white shadow-lg transition-all",
                toggleModal.grade?.is_active
                  ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-100'
                  : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-100'
              )}
            >
              {toggleMutation.isPending
                ? <Loader2 className="h-4 w-4 animate-spin" />
                : toggleModal.grade?.is_active ? 'Execute_Deactivation' : 'Execute_Activation'
              }
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Seed Confirmation Modal */}
      <Dialog
        open={seedConfirmModal.open}
        onClose={() => !seedMutation.isPending && setSeedConfirmModal({ open: false, option: null })}
        title="Curriculum_Seed_Confirmation"
        className="max-w-[420px]"
      >
        <div className="space-y-6 pt-2">
          <div className="p-5 rounded-lg border border-amber-200 bg-amber-50">
            <div className="flex justify-between items-center mb-4">
               <span className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-700">Target_Curriculum</span>
               <span className="text-[13px] font-bold text-amber-800">{seedConfirmModal.option?.label}</span>
            </div>
            <div className="grid grid-cols-2 gap-4">
               <div className="p-3 bg-white border border-amber-200 rounded text-center">
                 <p className="text-[9px] font-black text-amber-600 uppercase tracking-widest mb-1">Action</p>
                 <p className="text-[11px] font-bold text-amber-700 uppercase">Seed</p>
               </div>
               <div className="p-3 bg-white border border-amber-200 rounded text-center">
                 <p className="text-[9px] font-black text-amber-600 uppercase tracking-widest mb-1">Nodes</p>
                 <p className="text-[11px] font-bold text-amber-700 uppercase">{seedConfirmModal.option?.count} Grades</p>
               </div>
            </div>
          </div>

          <p className="text-[12px] text-slate-500 font-medium leading-relaxed bg-slate-50 p-4 rounded border-l-2 border-amber-500">
            This action will create {seedConfirmModal.option?.count} grade nodes under "{seedConfirmModal.option?.label}". This operation aligns with Ethiopian National Curriculum standards. Continue?
          </p>

          <div className="flex gap-4">
            <Button
              variant="ghost"
              onClick={() => setSeedConfirmModal({ open: false, option: null })}
              disabled={seedMutation.isPending}
              className="flex-1 h-11 text-[11px] font-bold uppercase tracking-widest text-slate-400"
            >
              Abort
            </Button>
            <Button
              onClick={() => seedConfirmModal.option && seedMutation.mutate(seedConfirmModal.option.key)}
              disabled={seedMutation.isPending}
              className="flex-1 h-11 text-[11px] font-bold uppercase tracking-widest bg-amber-600 hover:bg-amber-700 text-white shadow-lg"
            >
              {seedMutation.isPending
                ? <Loader2 className="h-4 w-4 animate-spin" />
                : 'Execute_Seed'
              }
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
