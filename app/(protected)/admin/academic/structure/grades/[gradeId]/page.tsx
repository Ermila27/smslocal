'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  getGradeAction,
  getSectionsByGradeAction,
  bulkCreateSectionsAction,
} from '@/modules/academic/actions/academic.actions';
import type { Grade, Section } from '@/modules/academic/types/academic.types';
import { Button } from '@/shared/components/ui/button';
import { Card, CardContent } from '@/shared/components/ui/card';
import {
  School, ArrowLeft, Loader2, Layers, ChevronRight, LayoutGrid, Users,
  BookOpen, Clock, TrendingUp, CheckCircle2, AlertCircle, Settings,
  Plus, Grid3x3, List, Search, Filter, MoreVertical, Copy, Archive,
  Shield, Zap, Target, Compass, BarChart3, Calendar
} from 'lucide-react';
import { queryKeys } from '@/lib/query-keys';
import { useAcademicSystem } from '@/modules/academic/hooks/use-academic-system';
import { cn } from '@/lib/utils';

// ─── HELPER COMPONENTS ──────────────────────────────────────────────────────

function StatusBadge({ isActive }: { isActive: boolean }) {
  return (
    <span className={cn(
      "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider",
      isActive 
        ? "bg-emerald-50 text-emerald-700 border border-emerald-200" 
        : "bg-slate-100 text-slate-500 border border-slate-200"
    )}>
      <span className={cn("h-1.5 w-1.5 rounded-full", isActive ? "bg-emerald-500 animate-pulse" : "bg-slate-400")} />
      {isActive ? "Active" : "Inactive"}
    </span>
  );
}

function MetricCard({ label, value, icon: Icon, trend, color = "indigo" }: { 
  label: string; 
  value: number | string; 
  icon: React.ElementType; 
  trend?: string;
  color?: "indigo" | "emerald" | "amber" | "purple" | "blue";
}) {
  const colorClasses = {
    indigo: "bg-indigo-50 text-indigo-600",
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    purple: "bg-purple-50 text-purple-600",
    blue: "bg-blue-50 text-blue-600",
  };
  
  return (
    <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm hover:shadow-md transition-all duration-200">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{label}</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{value}</p>
          {trend && <p className="text-[10px] text-emerald-600 mt-1">{trend}</p>}
        </div>
        <div className={cn("p-2 rounded-lg", colorClasses[color])}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
    </div>
  );
}

function SectionCard({ section, gradeId }: { section: Section; gradeId: string }) {
  return (
    <Link href={`/admin/academic/structure/grades/${gradeId}/sections/${section.id}`} className="block group">
      <div className="relative bg-white rounded-xl border border-slate-200 hover:border-indigo-200 hover:shadow-md transition-all duration-200 overflow-hidden">
        {/* Top accent bar */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 to-indigo-600" />
        
        <div className="p-5">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-indigo-50 flex items-center justify-center group-hover:bg-indigo-600 transition-colors">
                <Layers className="h-4 w-4 text-indigo-600 group-hover:text-white transition-colors" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 group-hover:text-indigo-700 transition-colors">
                  Section {section.label}
                </h3>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[11px] text-slate-400 font-mono">ID: {section.id.slice(0, 8)}</span>
                </div>
              </div>
            </div>
            {!section.is_active && <StatusBadge isActive={false} />}
          </div>
          
          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Users className="h-3.5 w-3.5 text-slate-400" />
              <span>Capacity: <strong className="text-slate-700">{section.max_capacity || '—'}</strong></span>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Clock className="h-3.5 w-3.5 text-slate-400" />
              <span>Created: {new Date(section.created_at).toLocaleDateString()}</span>
            </div>
          </div>
          
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-end">
            <span className="text-xs font-medium text-indigo-600 group-hover:text-indigo-700 flex items-center gap-1">
              Manage Section
              <ChevronRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

// ─── MAIN PAGE ──────────────────────────────────────────────────────────────

export default function GradeControlCenterPage() {
  const params = useParams();
  const gradeId = params.gradeId as string;
  const queryClient = useQueryClient();
  const { workingYear: year, isLoading: loadingYear } = useAcademicSystem();
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Fetch Grade Details
  const { data: grade, isLoading: loadingGrade } = useQuery({
    queryKey: queryKeys.academic.grade(gradeId),
    queryFn: async () => {
      const res = await getGradeAction(gradeId);
      if (!res.success) throw new Error(res.error?.message || 'Failed to load grade');
      return res.data as Grade;
    },
    staleTime: 5 * 60 * 1000,
  });

  // Fetch Sections
  const { data: sections = [], isLoading: loadingSections } = useQuery({
    queryKey: queryKeys.academic.sections(gradeId, year?.id),
    queryFn: async () => {
      const res = await getSectionsByGradeAction(gradeId, year!.id);
      if (!res.success) throw new Error(res.error?.message || 'Failed to load sections');
      return res.data as Section[];
    },
    enabled: !!year?.id,
    staleTime: 5 * 60 * 1000,
  });

  const bulkCreateMutation = useMutation({
    mutationFn: (count: number) => bulkCreateSectionsAction({ gradeId, yearId: year!.id, count }),
    onSuccess: (result) => {
      if (result.success) {
        toast.success(result.message);
        queryClient.invalidateQueries({ queryKey: queryKeys.academic.sections(gradeId, year?.id) });
        setShowCreateModal(false);
      } else {
        toast.error(result.error?.message || 'Failed to generate sections');
      }
    },
  });

  if (loadingYear || loadingGrade) {
    return (
      <div className="flex items-center justify-center h-screen bg-slate-50">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-500 mx-auto mb-3" />
          <p className="text-sm text-slate-500">Loading grade information...</p>
        </div>
      </div>
    );
  }

  if (!grade) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-slate-50 gap-4">
        <AlertCircle className="h-12 w-12 text-slate-300" />
        <p className="text-slate-500 font-medium">Grade not found</p>
        <Link href="/admin/academic/structure/grades" className="text-indigo-600 hover:text-indigo-700 text-sm">
          ← Back to Grades
        </Link>
      </div>
    );
  }

  if (!year) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-slate-50 gap-4">
        <Calendar className="h-12 w-12 text-slate-300" />
        <p className="text-slate-500 font-medium">No academic year configured</p>
        <Link href="/admin/academic/setup/years" className="text-indigo-600 hover:text-indigo-700 text-sm">
          Configure Years →
        </Link>
      </div>
    );
  }

  const activeSections = sections.filter(s => s.is_active).length;
  const totalCapacity = sections.reduce((sum, s) => sum + (s.max_capacity || 0), 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50">
      {/* Enterprise Header */}
      <header className="sticky top-0 z-20 bg-white border-b border-slate-200 shadow-sm">
        <div className="px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link
                href="/admin/academic/structure/grades"
                className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <nav className="flex items-center gap-2 text-sm text-slate-500">
                <LayoutGrid className="h-4 w-4" />
                <span>Academic</span>
                <ChevronRight className="h-3 w-3" />
                <Link href="/admin/academic/structure/grades" className="hover:text-slate-700">Grades</Link>
                <ChevronRight className="h-3 w-3" />
                <span className="text-slate-900 font-semibold">{grade.level_name}</span>
              </nav>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 rounded-lg border border-slate-200">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                <span className="text-xs font-medium text-slate-600">{year.label}</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="px-8 py-6">
        <div className="max-w-[1400px] mx-auto space-y-6">
          
          {/* Grade Overview Section */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="flex items-center gap-5">
                  <div className={cn(
                    "h-16 w-16 rounded-xl flex items-center justify-center shadow-sm",
                    grade.is_active ? "bg-indigo-50" : "bg-slate-100"
                  )}>
                    <School className={cn("h-8 w-8", grade.is_active ? "text-indigo-600" : "text-slate-400")} />
                  </div>
                  <div>
                    <div className="flex items-center gap-3 flex-wrap mb-2">
                      <h1 className="text-2xl font-bold text-slate-900">{grade.level_name}</h1>
                      <StatusBadge isActive={grade.is_active} />
                      {grade.is_active && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                          <Zap className="h-2.5 w-2.5" />
                          Enrollable
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-4 text-sm text-slate-500">
                      <div className="flex items-center gap-1.5">
                        <Layers className="h-3.5 w-3.5" />
                        <span>{grade.education_level || 'Not specified'}</span>
                      </div>
                      <div className="w-px h-3 bg-slate-200" />
                      <div className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5" />
                        <span>Created {new Date(grade.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Quick Stats Row */}
                <div className="grid grid-cols-3 gap-3">
                  <MetricCard label="Total Sections" value={sections.length} icon={Layers} color="indigo" />
                  <MetricCard label="Active Sections" value={activeSections} icon={CheckCircle2} color="emerald" />
                  <MetricCard label="Total Capacity" value={totalCapacity} icon={Users} color="blue" />
                </div>
              </div>
            </div>
          </div>

          {/* Navigation Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Link
              href={`/admin/academic/structure/grades/${grade.id}/subjects`}
              className="group block"
            >
              <div className="bg-white rounded-xl border border-slate-200 p-5 hover:border-indigo-200 hover:shadow-md transition-all duration-200">
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 rounded-xl bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-all duration-200 flex items-center justify-center">
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold text-slate-900 group-hover:text-indigo-700 transition-colors">
                      Curriculum Mapping
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">Assign subjects to this grade level</p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-indigo-500 group-hover:translate-x-0.5 transition-all" />
                </div>
              </div>
            </Link>
            
            <div className="bg-gradient-to-r from-slate-50 to-white rounded-xl border border-slate-200 p-5">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <Target className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">Grade Analytics</h3>
                  <p className="text-xs text-slate-500 mt-0.5">Performance metrics and insights</p>
                </div>
                <BarChart3 className="h-4 w-4 text-slate-300 ml-auto" />
              </div>
            </div>
            
            <div className="bg-gradient-to-r from-slate-50 to-white rounded-xl border border-slate-200 p-5">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                  <Shield className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">Grade Settings</h3>
                  <p className="text-xs text-slate-500 mt-0.5">Configure grade-level rules</p>
                </div>
                <Settings className="h-4 w-4 text-slate-300 ml-auto" />
              </div>
            </div>
          </div>

          {/* Section Management */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wider">
                  Section Registry
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Manage class sections for {grade.level_name}
                </p>
              </div>
              
              {sections.length > 0 && (
                <button
                  onClick={() => setShowCreateModal(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Section
                </button>
              )}
            </div>

            {loadingSections ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="bg-white rounded-xl border border-slate-200 p-5 animate-pulse">
                    <div className="h-20 bg-slate-100 rounded-lg" />
                  </div>
                ))}
              </div>
            ) : sections.length === 0 ? (
              /* Enterprise Empty State */
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
                  <div className="h-20 w-20 rounded-full bg-indigo-50 flex items-center justify-center mb-6">
                    <Layers className="h-10 w-10 text-indigo-500" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mb-2">
                    Initialize Sections
                  </h3>
                  <p className="text-sm text-slate-500 max-w-md mb-8">
                    No sections configured for {grade.level_name} in the {year.label} academic year. 
                    Select a section count to generate class divisions.
                  </p>
                  
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 max-w-2xl">
                    {[1, 2, 3, 4, 5, 6].map((count) => (
                      <button
                        key={count}
                        onClick={() => bulkCreateMutation.mutate(count)}
                        disabled={bulkCreateMutation.isPending}
                        className="group flex flex-col items-center p-4 border-2 border-slate-200 hover:border-indigo-400 hover:bg-indigo-50 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <span className="text-2xl font-bold text-slate-700 group-hover:text-indigo-700">
                          {count}
                        </span>
                        <span className="text-[10px] font-medium text-slate-400 group-hover:text-indigo-600 mt-1">
                          Section{count > 1 ? 's' : ''}
                        </span>
                      </button>
                    ))}
                  </div>
                  
                  {bulkCreateMutation.isPending && (
                    <div className="mt-6 flex items-center gap-2 text-sm text-slate-500">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Generating sections...
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* Section Grid */
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {[...sections].sort((a, b) => a.label.localeCompare(b.label)).map((section) => (
                  <SectionCard key={section.id} section={section} gradeId={grade.id} />
                ))}
              </div>
            )}
          </div>

          {/* System Info Footer */}
          <div className="bg-slate-100/50 rounded-lg p-4 border border-slate-200 mt-4">
            <div className="flex items-start gap-3">
              <Shield className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
              <div className="text-[11px] text-slate-500 space-y-1">
                <p className="font-medium text-slate-600">System Information</p>
                <p>• Sections represent individual class groups within a grade level (e.g., Grade 1A, Grade 1B)</p>
                <p>• Each section can have its own teacher assignments, timetable, and student roster</p>
                <p>• Sections are scoped to the current academic year ({year.label})</p>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Create Section Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowCreateModal(false)}>
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-indigo-50">
                  <Plus className="h-5 w-5 text-indigo-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">Add New Section</h3>
                  <p className="text-xs text-slate-500 mt-0.5">Create a new section for {grade.level_name}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {[1, 2, 3, 4, 5, 6].map((count) => (
                  <button
                    key={count}
                    onClick={() => bulkCreateMutation.mutate(count)}
                    disabled={bulkCreateMutation.isPending}
                    className="p-4 border-2 border-slate-200 hover:border-indigo-400 hover:bg-indigo-50 rounded-lg transition-all text-center disabled:opacity-50 cursor-pointer"
                  >
                    <span className="text-xl font-bold text-slate-700">{count}</span>
                    <p className="text-[10px] text-slate-400 mt-1">Section{count > 1 ? 's' : ''}</p>
                  </button>
                ))}
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}