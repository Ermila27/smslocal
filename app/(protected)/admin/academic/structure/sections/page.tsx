'use client';

/**
 * Sections Page — GLOBAL module
 * 
 * Sections are structural definitions reused every year.
 * Only need grade context, NOT academic year.
 */

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  getGradesWithStatsAction,
  createSectionAction,
  getSectionsByGradeAction,
} from '@/modules/academic/actions';
import type { GradeWithStats } from '@/modules/academic/types/academic.types';
import { queryKeys } from '@/lib/query-keys';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Dialog } from '@/shared/components/ui/dialog';
import {
  Grid3X3,
  Loader2,
  Plus,
  Users,
  ChevronRight,
  LayoutGrid,
  RefreshCw,
  School,
  X,
  Edit2,
  ArrowRight,
  Building2,
  PlusCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';

// ─── Skeleton ───────────────────────────────────────────────────────────────

function SectionSkeleton() {
  return (
    <tr className="animate-pulse border-b border-slate-50">
      <td className="px-6 py-4"><div className="h-4 w-16 rounded bg-slate-100" /></td>
      <td className="px-6 py-4"><div className="h-4 w-12 rounded bg-slate-100" /></td>
      <td className="px-6 py-4 text-right"><div className="h-8 w-20 rounded bg-slate-100 ml-auto" /></td>
    </tr>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────

export default function SectionsPage() {
  const queryClient = useQueryClient();
  
  // UI State
  const [selectedGradeId, setSelectedGradeId] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [sectionName, setSectionName] = useState('');

  // Data: Fetch all grades (global, not year-scoped)
  const { data: grades = [], isLoading: loadingGrades } = useQuery({
    queryKey: queryKeys.academic.grades,
    queryFn: getGradesWithStatsAction,
    select: (result) => result.success && result.data ? (result.data as GradeWithStats[]) : [],
  });

  // Data: Fetch sections for selected grade
  const { data: sections = [], isLoading: loadingSections, refetch: refetchSections } = useQuery({
    queryKey: ['sections', selectedGradeId],
    queryFn: async () => {
      if (!selectedGradeId) return [];
      const result = await getSectionsByGradeAction(selectedGradeId);
      return result.success ? result.data : [];
    },
    enabled: !!selectedGradeId,
  });

  const safeSections = (sections as any[]) || [];

  // Auto-select first grade
  useEffect(() => {
    if (!loadingGrades && grades.length > 0 && !selectedGradeId) {
      setSelectedGradeId(grades[0].id);
    }
  }, [loadingGrades, grades, selectedGradeId]);

  const createMutation = useMutation({
    mutationFn: ({ gradeId, label }: { gradeId: string; label: string }) =>
      createSectionAction({ grade_id: gradeId, label }),
    onSuccess: (result) => {
      if (result.success) {
        toast.success('Section created');
        setShowCreateModal(false);
        setSectionName('');
        queryClient.invalidateQueries({ queryKey: ['sections'] });
      } else {
        toast.error(result.error?.message || 'Failed to create');
      }
    },
  });

  const selectedGrade = grades.find(g => g.id === selectedGradeId);

  // Stats
  const totalActive = safeSections.filter((s: any) => s.is_active).length;
  const totalStudents = safeSections.reduce((s: any, sec: any) => s + (sec.students_count || 0), 0);

  return (
    <div className="flex h-screen overflow-hidden bg-[var(--color-background)] selection:bg-[var(--color-sidebar-active-bg)]">

      {/* ── 1. Registry Controller (Sidebar) ────────────────────────────────── */}
      <aside className="w-[340px] flex flex-col border-r border-[var(--color-border)] bg-white">
        <div className="p-6 border-b border-[var(--color-border)]">
          <h1 className="text-xl font-bold text-[var(--color-foreground)] tracking-tight">Section Registry</h1>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-8 space-y-8">

          {/* System Telemetry */}
          {safeSections.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[10px] font-black uppercase tracking-[0.15em] text-slate-400">System_Telemetry</h2>
                <span className="text-[9px] font-mono text-[var(--color-primary)]">LIVE_FEED</span>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: 'Active', value: totalActive, color: 'text-emerald-600' },
                  { label: 'Sections', value: safeSections.length, color: 'text-[var(--color-primary)]' },
                  { label: 'Students', value: totalStudents, color: 'text-amber-600' },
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

          {/* Grade Selector */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[10px] font-black uppercase tracking-[0.15em] text-slate-400">Grade_Context</h2>
            </div>
            
            <div className="space-y-2">
              {grades.map((grade) => {
                const isSelected = selectedGradeId === grade.id;
                const gradeSectionsCount = grade.sections_count || 0;
                
                return (
                  <button
                    key={grade.id}
                    onClick={() => setSelectedGradeId(grade.id)}
                    className={cn(
                      "w-full flex items-center gap-3 p-3 rounded-lg border transition-all cursor-pointer text-left group",
                      isSelected 
                        ? "bg-[var(--color-sidebar-active-bg)] border-[var(--color-primary)]/20" 
                        : "border-[var(--color-border)] hover:border-[var(--color-primary)]"
                    )}
                  >
                    <div className={cn(
                      "h-9 w-9 rounded-md flex items-center justify-center border",
                      isSelected 
                        ? "bg-[var(--color-primary)] text-white" 
                        : "bg-slate-50 border-slate-200 text-slate-400 group-hover:border-[var(--color-primary)] group-hover:text-[var(--color-primary)]"
                    )}>
                      <School className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={cn(
                        "text-[13px] font-bold truncate",
                        isSelected ? "text-[var(--color-primary)]" : "text-[var(--color-foreground)]"
                      )}>
                        {grade.level_name}
                      </p>
                      <p className="text-[10px] text-slate-400 font-medium">{gradeSectionsCount} sections</p>
                    </div>
                    {isSelected && (
                      <ArrowRight className="h-4 w-4 text-[var(--color-primary)]" />
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Institutional Rules */}
          <section className="pt-6 border-t border-[var(--color-border)] space-y-4">
            <h3 className="text-[10px] font-black uppercase tracking-[0.15em] text-slate-400">Institutional_Protocols</h3>
            <div className="space-y-4">
              {[
                "Sections define class divisions within each grade level.",
                "Students are assigned to sections after enrollment.",
                "Section capacity determines enrollment limits.",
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

      {/* ── 2. Section Directory (Main Content) ────────────────────────────── */}
      <main className="flex-1 flex flex-col bg-[var(--color-background)] overflow-hidden">

        {/* Global Toolbar */}
        <header className="h-14 flex items-center justify-between px-8 bg-white border-b border-[var(--color-border)] z-10 shrink-0">
          <div className="flex items-center gap-5">
            <button
              onClick={() => refetchSections()}
              disabled={loadingSections}
              className="flex items-center gap-2 text-[11px] font-bold text-[var(--color-primary)] hover:opacity-80 transition-opacity disabled:opacity-50 cursor-pointer uppercase tracking-widest"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", loadingSections && "animate-spin")} />
              Sync_Registry
            </button>
          </div>
        </header>

        {/* Directory Workspace */}
        <div className="flex-1 overflow-y-auto p-8">

          {loadingSections ? (
            <div className="bg-white border border-[var(--color-border)] rounded-lg overflow-hidden shadow-sm">
              <table className="w-full">
                <tbody>
                  {[1, 2, 3].map(i => <SectionSkeleton key={i} />)}
                </tbody>
              </table>
            </div>
          ) : !selectedGradeId ? (
            <div className="flex flex-col items-center justify-center py-32 text-center">
              <Building2 className="h-16 w-16 text-slate-200 mb-6" />
              <h3 className="text-base font-bold text-slate-900 tracking-tight">Select Grade Context</h3>
              <p className="text-[13px] text-slate-500 mt-2 max-w-[320px] leading-relaxed font-medium">
                Choose a grade from the sidebar to manage its sections.
              </p>
            </div>
          ) : safeSections.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-32 text-center">
              <Users className="h-16 w-16 text-slate-200 mb-6" />
              <h3 className="text-base font-bold text-slate-900 tracking-tight">Empty Section Registry</h3>
              <p className="text-[13px] text-slate-500 mt-2 max-w-[320px] leading-relaxed font-medium">
                No sections defined for {selectedGrade?.level_name}. Create sections to organize students into class groups.
              </p>
              <button
                onClick={() => setShowCreateModal(true)}
                className="mt-8 btn-enterprise flex items-center gap-3 px-6 py-2.5"
              >
                <PlusCircle className="h-4 w-4" /> Initialize Sections
              </button>
            </div>
          ) : (
            <div className="bg-white border border-[var(--color-border)] rounded-lg overflow-hidden shadow-sm">
              {/* Level Partition Header */}
              <div className="px-6 py-4 border-b border-[var(--color-border)] bg-slate-50/50 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded bg-white flex items-center justify-center border border-[var(--color-border)] shadow-sm text-[var(--color-primary)]">
                    <School className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-[13px] font-bold text-[var(--color-foreground)] tracking-tight">
                      {selectedGrade?.level_name} — Sections
                    </h3>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.1em] mt-0.5">Partition_Context</p>
                  </div>
                </div>
                <Button
                  size="sm"
                  onClick={() => setShowCreateModal(true)}
                  className="h-8 text-xs"
                >
                  <Plus className="h-3 w-3 mr-1" />
                  Add Section
                </Button>
              </div>

              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-[var(--color-border)] bg-white">
                    <th className="px-8 py-3 text-[10px] font-black text-slate-400 uppercase tracking-widest w-[40%]">SECTION_IDENTIFIER</th>
                    <th className="px-8 py-3 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">CAPACITY</th>
                    <th className="px-8 py-3 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">STUDENTS</th>
                    <th className="px-8 py-3 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">STATUS</th>
                    <th className="px-8 py-3 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">OPERATIONS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {safeSections.map((section: any) => {
                    const isActive = section.is_active;
                    const capacity = section.max_capacity || 40;
                    const students = section.students_count || 0;
                    const fillPercent = Math.round((students / capacity) * 100);
                    
                    return (
                      <tr
                        key={section.id}
                        className={cn(
                          "transition-colors group",
                          isActive ? "hover:bg-[var(--color-sidebar-active-bg)]/50" : "bg-slate-50/30 grayscale opacity-60"
                        )}
                      >
                        <td className="px-8 py-4">
                          <span className={cn("text-[14px] font-bold tracking-tight", isActive ? "text-[var(--color-foreground)]" : "text-slate-400 line-through")}>
                            {section.label}
                          </span>
                        </td>
                        <td className="px-8 py-4 text-center">
                          <span className="text-[13px] font-mono font-bold text-slate-600 tabular-nums">
                            {capacity.toString().padStart(2, '0')}
                          </span>
                        </td>
                        <td className="px-8 py-4">
                          <div className="flex items-center gap-2 justify-center">
                            <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div 
                                className={cn("h-full rounded-full", fillPercent >= 90 ? "bg-rose-500" : fillPercent >= 70 ? "bg-amber-500" : "bg-emerald-500")} 
                                style={{ width: `${Math.min(fillPercent, 100)}%` }}
                              />
                            </div>
                            <span className="text-[11px] font-mono font-bold text-slate-600 tabular-nums w-10 text-right">
                              {students}
                            </span>
                          </div>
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
                              className="p-1.5 rounded border border-[var(--color-border)] bg-white text-slate-400 hover:text-[var(--color-primary)] hover:border-[var(--color-primary)] transition-all"
                              title="Edit"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {/* ── 3. Create Modal ──────────────────────────────────────────── */}
      <Dialog 
        open={showCreateModal} 
        onClose={() => setShowCreateModal(false)} 
        title="Initialize_Section_Node"
        className="max-w-[400px]"
      >
        <div className="space-y-6 pt-2">
          <div className="p-4 rounded border border-[var(--color-border)] bg-[var(--color-background)] space-y-3">
            <div className="flex justify-between items-center text-[11px] font-bold uppercase tracking-widest text-slate-400">
              <span>Grade_Context</span>
              <span className="text-[var(--color-foreground)] font-mono">{selectedGrade?.level_name}</span>
            </div>
            <div className="h-px bg-[var(--color-border)] opacity-60" />
            <p className="text-[11px] text-slate-500 font-medium leading-relaxed italic">
              Sections divide a grade into manageable student groups. Labels are typically single letters (A, B, C) or numbers.
            </p>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-[0.15em] text-slate-400">Section_Identifier</label>
            <Input
              value={sectionName}
              onChange={(e) => setSectionName(e.target.value.toUpperCase())}
              placeholder="e.g., A, B, C, 1"
              className="h-11 font-bold tracking-widest text-center rounded border-[var(--color-border)] focus:border-[var(--color-primary)] px-4"
              autoFocus
            />
          </div>

          <div className="flex gap-4">
            <Button
              variant="ghost"
              onClick={() => { setShowCreateModal(false); setSectionName(''); }}
              disabled={createMutation.isPending}
              className="flex-1 h-11 text-[11px] font-bold uppercase tracking-widest text-slate-400"
            >
              Abort
            </Button>
            <Button
              onClick={() => createMutation.mutate({ gradeId: selectedGradeId!, label: sectionName.trim() })} 
              disabled={!sectionName.trim() || createMutation.isPending}
              className="flex-1 h-11 btn-enterprise"
            >
              {createMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Initialize_Node'}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}