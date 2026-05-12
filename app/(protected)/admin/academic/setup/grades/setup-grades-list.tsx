'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  getAllGradesAction,
  updateGradeAction,
  seedGradeLevelAction,
} from '@/modules/academic/actions/academic.actions';
import type { SeedLevel } from '@/modules/academic/actions/academic.actions';
import { EDUCATION_LEVELS } from '@/modules/academic/types/academic.types';
import type { Grade, EducationLevel } from '@/modules/academic/types/academic.types';
import { queryKeys } from '@/lib/query-keys';
import {
  Loader2,
  Pencil,
  ToggleLeft,
  ToggleRight,
  School,
  Settings,
  X,
  RefreshCw,
  ChevronRight,
  LayoutGrid,
  List,
  Building2,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';

const SEED_OPTIONS: { key: SeedLevel; label: string; description: string; grades: string[] }[] = [
  { key: 'kindergarten', label: 'Kindergarten', description: 'KG-1, KG-2, KG-3', grades: ['KG-1', 'KG-2', 'KG-3'] },
  { key: 'primary', label: 'Primary School', description: 'Grade 1 to Grade 5', grades: ['Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5'] },
  { key: 'middle', label: 'Middle School', description: 'Grade 6 to Grade 8', grades: ['Grade 6', 'Grade 7', 'Grade 8'] },
  { key: 'highschool', label: 'High School', description: 'Grade 9 to Grade 12', grades: ['Grade 9', 'Grade 10', 'Grade 11', 'Grade 12'] },
];

function GroupIcon({ group }: { group: string }) {
  const colors: Record<string, string> = {
    kindergarten: 'bg-indigo-50 text-indigo-600',
    primary: 'bg-blue-50 text-blue-600',
    middle: 'bg-emerald-50 text-emerald-600',
    highschool: 'bg-amber-50 text-amber-600'
  };
  const labels: Record<string, string> = {
    kindergarten: 'K',
    primary: 'P',
    middle: 'M',
    highschool: 'H'
  };
  return (
    <span className={`inline-flex items-center justify-center w-7 h-7 rounded-md text-xs font-semibold ${colors[group] || 'bg-slate-100 text-slate-500'}`}>
      {labels[group] || '?'}
    </span>
  );
}

export function SetupGradesList() {
  const queryClient = useQueryClient();
  const [showSetupModal, setShowSetupModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showToggleModal, setShowToggleModal] = useState(false);
  const [editingGrade, setEditingGrade] = useState<Grade | null>(null);
  const [editName, setEditName] = useState('');
  const [togglingGrade, setTogglingGrade] = useState<Grade | null>(null);

  const { data: grades = [], isLoading, refetch } = useQuery({
    queryKey: queryKeys.academic.grades.list(),
    queryFn: async () => {
      const res = await getAllGradesAction();
      if (!res.success) throw new Error(res.error?.message || 'Failed to load grades');
      return res.data as Grade[];
    },
    staleTime: 5 * 60 * 1000,
  });

  const groupedGrades = useMemo(() => {
    return grades.reduce((acc, grade) => {
      const level = grade.education_level as EducationLevel;
      if (!acc[level]) acc[level] = [];
      acc[level].push(grade);
      return acc;
    }, {} as Record<EducationLevel, Grade[]>);
  }, [grades]);

  const updateMutation = useMutation({
    mutationFn: updateGradeAction,
    onSuccess: (result) => {
      if (result.success) {
        toast.success(result.message || 'Grade updated');
        setShowEditModal(false);
        queryClient.invalidateQueries({ queryKey: queryKeys.academic.grades.list() });
      } else {
        toast.error(result.error?.message || 'Failed to update grade');
      }
    },
    onError: () => toast.error('An unexpected error occurred'),
  });

  const toggleMutation = useMutation({
    mutationFn: async (input: { grade_id: string; is_active: boolean }) => {
      return updateGradeAction(input);
    },
    onSuccess: (result) => {
      if (result.success) {
        toast.success(result.message || 'Status updated');
        setShowToggleModal(false);
        queryClient.invalidateQueries({ queryKey: queryKeys.academic.grades.list() });
      } else {
        toast.error(result.error?.message || 'Failed to update status');
      }
    },
    onError: () => toast.error('An unexpected error occurred'),
  });

  const seedMutation = useMutation({
    mutationFn: seedGradeLevelAction,
    onSuccess: (result) => {
      if (result.success) {
        toast.success(result.message || 'Grades seeded');
        setShowSetupModal(false);
        queryClient.invalidateQueries({ queryKey: queryKeys.academic.grades.list() });
      } else {
        toast.error(result.error?.message || 'Failed to seed grades');
      }
    },
    onError: () => toast.error('An unexpected error occurred'),
  });

  const handleEdit = (grade: Grade) => {
    setEditingGrade(grade);
    setEditName(grade.level_name);
    setShowEditModal(true);
  };

  const handleToggle = (grade: Grade) => {
    setTogglingGrade(grade);
    setShowToggleModal(true);
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--color-background)' }}>
      <header className="sticky top-12 z-10 border-b" style={{ backgroundColor: 'var(--color-card)', borderColor: 'var(--color-border)' }}>
        <div className="flex items-center justify-between px-6 py-3">
        
          <button
            onClick={() => refetch()}
            disabled={isLoading}
            className="inline-flex items-center gap-2 px-3 py-1.5 text-sm text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-md transition-all disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Sync</span>
          </button>
        </div>
      </header>

      <main className="flex-1 p-6">
        <div className="grid grid-cols-12 gap-6 max-w-full">
          <aside className="col-span-12 lg:col-span-4 space-y-5">
            {grades.length === 0 ? (
              <div className="rounded-lg shadow-sm overflow-hidden" style={{ backgroundColor: 'var(--color-card)', borderColor: 'var(--color-border)', borderWidth: 1 }}>
                <div className="p-5 space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-lg" style={{ backgroundColor: 'rgba(99, 102, 241, 0.1)' }}>
                      <Building2 className="h-5 w-5" style={{ color: 'var(--color-primary)' }} />
                    </div>
                    <div>
                      <h3 className="font-semibold" style={{ color: 'var(--color-foreground)' }}>Initialize School Structure</h3>
                      <p className="text-sm text-slate-500 mt-1">No grades configured. Select education levels to seed the Ethiopian curriculum.</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowSetupModal(true)}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-white text-sm font-medium rounded-md transition-colors cursor-pointer"
                    style={{ backgroundColor: 'var(--color-primary)' }}
                  >
                    <Settings className="h-4 w-4" />
                    Initialize Grades
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-lg shadow-sm overflow-hidden" style={{ backgroundColor: 'var(--color-card)', borderColor: 'var(--color-border)', borderWidth: 1 }}>
                <div className="px-5 pt-5 pb-3">
                  <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Quick Actions</h3>
                </div>
                <div className="px-5 pb-5">
                  <button
                    onClick={() => setShowSetupModal(true)}
                    className="w-full inline-flex items-center justify-start gap-2 px-3 py-2 rounded-md text-sm transition-colors cursor-pointer"
                    style={{ color: 'var(--color-foreground)', borderColor: 'var(--color-border)', borderWidth: 1 }}
                  >
                    <Settings className="h-4 w-4" style={{ color: 'var(--color-primary)' }} />
                    <span>Add Education Levels</span>
                  </button>
                </div>
              </div>
            )}
          </aside>

          <section className="col-span-12 lg:col-span-8 rounded-lg shadow-sm overflow-hidden flex flex-col" style={{ backgroundColor: 'var(--color-card)', borderColor: 'var(--color-border)', borderWidth: 1 }}>
            <div className="px-5 py-3.5 border-b flex items-center justify-between" style={{ backgroundColor: 'rgba(99, 102, 241, 0.02)', borderColor: 'var(--color-border)' }}>
              <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Grade Registry</h2>
              <List className="h-4 w-4 text-slate-400" />
            </div>

            {isLoading ? (
              <div className="p-6 space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-14 bg-slate-100 rounded animate-pulse" />
                ))}
              </div>
            ) : grades.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center py-16">
                <div className="p-3 bg-slate-100 rounded-full mb-3">
                  <School className="h-8 w-8 text-slate-300" />
                </div>
                <p className="text-sm text-slate-400 font-medium">No grades configured</p>
                <p className="text-xs text-slate-400 mt-1">Use "Initialize Grades" to set up your structure</p>
              </div>
            ) : (
              <div className="overflow-auto">
                {(Object.keys(EDUCATION_LEVELS) as EducationLevel[]).map((level) => {
                  const groupGrades = groupedGrades[level];
                  if (!groupGrades?.length) return null;
                  return (
                    <div key={level} className="border-b last:border-b-0" style={{ borderColor: 'var(--color-border)' }}>
                      <div className="sticky top-0 px-5 py-2.5" style={{ backgroundColor: 'var(--color-primary)' }}>
                        <div className="flex items-center gap-2.5">
                          <GroupIcon group={level} />
                          <span className="text-xs font-semibold text-white uppercase tracking-wide">
                            {EDUCATION_LEVELS[level].label}
                          </span>
                          <span className="text-xs text-white/70">({groupGrades.length})</span>
                        </div>
                      </div>
                      <div className="divide-y" style={{ borderColor: 'var(--color-border)' }}>
                        {groupGrades.map((grade) => (
                          <div key={grade.id} className={`group flex items-center justify-between px-5 py-3.5 transition-colors ${!grade.is_active ? 'opacity-50' : 'hover:bg-slate-50'}`}>
                            <div className="flex items-center gap-3">
                              <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${grade.is_active ? 'bg-indigo-50' : 'bg-slate-100'}`}>
                                <School className={`h-4 w-4 ${grade.is_active ? 'text-indigo-600' : 'text-slate-400'}`} />
                              </div>
                              <div>
                                <p className={`font-medium ${!grade.is_active ? 'line-through text-slate-500' : ''}`} style={{ color: 'var(--color-foreground)' }}>
                                  {grade.level_name}
                                </p>
                                <p className="text-xs text-slate-400 mt-0.5">{grade.education_level ?? 'Not specified'}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1">
                              <button onClick={() => handleEdit(grade)} className="p-2 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer" title="Edit grade name">
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button onClick={() => handleToggle(grade)} className="p-2 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer" title={grade.is_active ? 'Deactivate grade' : 'Activate grade'}>
                                {grade.is_active ? <ToggleRight className="h-4 w-4 text-emerald-500" /> : <ToggleLeft className="h-4 w-4" />}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </main>

      {showSetupModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={() => setShowSetupModal(false)}>
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg" style={{ backgroundColor: 'rgba(99, 102, 241, 0.1)' }}>
                  <Building2 className="h-5 w-5" style={{ color: 'var(--color-primary)' }} />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900">Initialize School Structure</h3>
                  <p className="text-sm text-slate-500 mt-0.5">Select education levels to seed from Ethiopian curriculum</p>
                </div>
              </div>
              <button onClick={() => setShowSetupModal(false)} className="p-1.5 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5 space-y-2.5">
              {SEED_OPTIONS.map((opt) => (
                <button key={opt.key} onClick={() => seedMutation.mutate(opt.key)} disabled={seedMutation.isPending}
                  className="w-full p-3.5 border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/30 rounded-lg text-left transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer group">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-slate-900">{opt.label}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{opt.description}</p>
                    </div>
                    {seedMutation.isPending && seedMutation.variables === opt.key ? (
                      <Loader2 className="h-4 w-4 animate-spin" style={{ color: 'var(--color-primary)' }} />
                    ) : (
                      <ArrowRight className="h-4 w-4 text-slate-300 group-hover:text-indigo-500 transition-colors" />
                    )}
                  </div>
                </button>
              ))}
            </div>
            <div className="flex justify-end p-5 pt-0">
              <button onClick={() => setShowSetupModal(false)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-md transition-colors cursor-pointer">Close</button>
            </div>
          </div>
        </div>
      )}

      {showEditModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={() => setShowEditModal(false)}>
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <div className="p-5 border-b border-slate-100"><h3 className="font-semibold text-slate-900">Rename Grade</h3></div>
            <div className="p-5 space-y-4">
              <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} placeholder="e.g., Grade 9"
                className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent" autoFocus />
              <div className="flex gap-3">
                <button onClick={() => setShowEditModal(false)} className="flex-1 px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-md transition-colors cursor-pointer">Cancel</button>
                <button onClick={() => editingGrade && updateMutation.mutate({ grade_id: editingGrade.id, level_name: editName.trim() })}
                  disabled={!editName.trim() || updateMutation.isPending}
                  className="flex-1 px-4 py-2 text-sm font-medium text-white rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  style={{ backgroundColor: 'var(--color-primary)' }}>
                  {updateMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mx-auto" /> : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showToggleModal && togglingGrade && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={() => setShowToggleModal(false)}>
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <div className="p-5 space-y-4">
              <div className="flex items-start gap-3 p-3.5 bg-amber-50 border border-amber-200 rounded-lg">
                <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-semibold text-amber-800">{togglingGrade.is_active ? 'Deactivate Grade?' : 'Activate Grade?'}</h3>
                  <p className="text-sm text-amber-700 mt-0.5">
                    {togglingGrade.is_active ? 'This grade will no longer be available for new enrollments.' : 'This grade will become available for enrollment.'}
                  </p>
                </div>
              </div>
              <div className="p-3.5 bg-slate-50 rounded-lg">
                <p className="font-medium text-slate-900">{togglingGrade.level_name}</p>
                <p className="text-xs text-slate-500 mt-1.5">{togglingGrade.education_level ?? 'Not specified'}</p>
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={() => setShowToggleModal(false)} className="flex-1 px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-md transition-colors cursor-pointer">Cancel</button>
                <button onClick={() => toggleMutation.mutate({ grade_id: togglingGrade.id, is_active: !togglingGrade.is_active })} disabled={toggleMutation.isPending}
                  className={`flex-1 px-4 py-2 text-sm font-medium text-white rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${togglingGrade.is_active ? 'bg-amber-600 hover:bg-amber-700' : 'bg-emerald-600 hover:bg-emerald-700'}`}>
                  {toggleMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mx-auto" /> : togglingGrade.is_active ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
