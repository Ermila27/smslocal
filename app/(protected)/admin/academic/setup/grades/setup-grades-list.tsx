'use client';

import React, { useState, useMemo } from 'react';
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
  Loader2, Pencil, ToggleLeft, ToggleRight,
  School, RefreshCw, Info, CheckCircle2, ArrowRight, Plus, X
} from 'lucide-react';

const SEED_OPTIONS: { key: SeedLevel; label: string; description: string }[] = [
  { key: 'kindergarten', label: 'Kindergarten', description: 'KG 1-3' },
  { key: 'primary', label: 'Primary School', description: 'Grades 1–5' },
  { key: 'middle', label: 'Middle School', description: 'Grades 6–8' },
  { key: 'highschool', label: 'High School', description: 'Grades 9–12' },
];

export function SetupGradesList() {
  const queryClient = useQueryClient();
  const [showSetupModal, setShowSetupModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingGrade, setEditingGrade] = useState<Grade | null>(null);
  const [editName, setEditName] = useState('');
  const [locallySeeded, setLocallySeeded] = useState<Set<string>>(new Set());

  const { data: grades = [], isLoading, isError: gradesError, refetch } = useQuery({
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

  const seededLevels = useMemo(() => {
    const seeded = new Set<SeedLevel>();
    grades.forEach(grade => seeded.add(grade.education_level as SeedLevel));
    locallySeeded.forEach(key => seeded.add(key as SeedLevel));
    return seeded;
  }, [grades, locallySeeded]);

  const seedMutation = useMutation({
    mutationFn: seedGradeLevelAction,
    onSuccess: (result, variables) => {
      if (result.success) {
        toast.success(result.message || 'Structure initialized');
        setLocallySeeded(prev => new Set(prev).add(variables));
        queryClient.invalidateQueries({ queryKey: queryKeys.academic.grades.list() });
        if (result.data && (result.data as { total_created: number }).total_created > 0) {
          setShowSetupModal(false);
        }
      }
    },
  });

  const updateMutation = useMutation({
    mutationFn: updateGradeAction,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.grades.list() });
      setShowEditModal(false);
    }
  });

  const hasAnyGrades = grades.length > 0;

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="h-6 w-44 bg-slate-200 rounded" />
            <div className="h-4 w-64 bg-slate-200 rounded" />
          </div>
          <div className="flex gap-2">
            <div className="h-9 w-16 bg-slate-200 rounded-lg" />
            <div className="h-9 w-24 bg-slate-200 rounded-lg" />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100">
                <div className="h-3 w-20 bg-slate-200 rounded" />
              </div>
              <div className="divide-y divide-slate-50">
                {Array.from({ length: 3 }).map((_, j) => (
                  <div key={j} className="flex items-center justify-between px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 bg-slate-200 rounded-lg" />
                      <div className="space-y-1">
                        <div className="h-4 w-24 bg-slate-200 rounded" />
                        <div className="h-3 w-16 bg-slate-200 rounded" />
                      </div>
                    </div>
                    <div className="h-5 w-5 bg-slate-200 rounded" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-lg font-bold text-slate-900 tracking-tight">Academic Registry</h1>
          <p className="text-xs text-slate-500 font-medium">Define and manage the school's grade hierarchy.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => refetch()}
            className="h-9 px-4 inline-flex items-center gap-2 text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 active:bg-slate-100 transition-all cursor-pointer shadow-sm"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Sync
          </button>
          <button
            onClick={() => setShowSetupModal(true)}
            className="h-9 px-4 inline-flex items-center gap-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 active:transform active:scale-[0.98] transition-all cursor-pointer shadow-md"
          >
            <Plus className="h-3.5 w-3.5" />
            Initialize
          </button>
        </div>
      </div>

      {!hasAnyGrades ? (
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm">
          <div className="py-20 text-center flex flex-col items-center">
            <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mb-4">
              <School className="text-slate-300 h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-slate-900">No grades configured</p>
            <p className="text-xs text-slate-500 mt-1 mb-6">Initialize the structure to start managing classes.</p>
            <button 
              onClick={() => setShowSetupModal(true)}
              className="text-xs font-bold text-slate-900 px-4 py-2 border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer transition-colors"
            >
              Get Started
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {(Object.keys(EDUCATION_LEVELS) as EducationLevel[]).map((level) => {
            const groupGrades = groupedGrades[level];
            if (!groupGrades?.length) return null;

            return (
              <div key={level} className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                  <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-500">
                    {EDUCATION_LEVELS[level].label}
                  </h3>
                  <span className="text-[10px] font-bold text-slate-400 bg-slate-50 px-2 py-0.5 rounded-full border border-slate-200">
                    {groupGrades.length}
                  </span>
                </div>
                
                <div className="divide-y divide-slate-50">
                  {groupGrades.map((grade) => (
                    <div key={grade.id} className="group flex items-center justify-between px-4 py-3 hover:bg-slate-50/30 transition-colors">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center border shrink-0 ${grade.is_active ? 'bg-white border-slate-200' : 'bg-slate-100 border-transparent'}`}>
                           <School className={`h-4 w-4 ${grade.is_active ? 'text-slate-600' : 'text-slate-400'}`} />
                        </div>
                        <div className="min-w-0">
                          <p className={`text-xs font-semibold truncate ${!grade.is_active ? 'text-slate-400 line-through' : 'text-slate-900'}`}>
                            {grade.level_name}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button 
                          onClick={() => { setEditingGrade(grade); setEditName(grade.level_name); setShowEditModal(true); }}
                          className="p-1.5 text-slate-400 hover:text-slate-900 hover:bg-white rounded-md border border-transparent hover:border-slate-200 transition-all cursor-pointer opacity-0 group-hover:opacity-100"
                        >
                          <Pencil size={12} />
                        </button>
                        <button 
                          onClick={() => updateMutation.mutate({ grade_id: grade.id, is_active: !grade.is_active })}
                          className="p-1 rounded-md transition-all cursor-pointer active:scale-95"
                        >
                          {grade.is_active 
                            ? <ToggleRight size={18} className="text-slate-900" /> 
                            : <ToggleLeft size={18} className="text-slate-300" />
                          }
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

      {/* 3. Refined Setup Modal (Stripe Style) */}
      {showSetupModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md" onClick={() => setShowSetupModal(false)} />
          <div className="relative w-full max-w-[440px] bg-white rounded-2xl shadow-2xl border border-white/20 overflow-hidden transform transition-all">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Configure Levels</h3>
                <p className="text-xs text-slate-500 font-medium mt-0.5">Initialize institutional curriculum.</p>
              </div>
              <button onClick={() => setShowSetupModal(false)} className="p-2 hover:bg-slate-50 rounded-full transition-colors cursor-pointer text-slate-400">
                <X size={18} />
              </button>
            </div>
            
            <div className="p-6 space-y-5">
              <div className="flex gap-3 bg-indigo-50/50 border border-indigo-100 p-4 rounded-xl">
                <Info className="h-4 w-4 text-indigo-600 shrink-0" />
                <p className="text-[12px] leading-snug text-indigo-900 font-medium">
                  Seeding standard levels will auto-generate class sequences. This is a one-time setup for each education phase.
                </p>
              </div>

              <div className="grid gap-2.5">
                {SEED_OPTIONS.map((opt) => {
                  const isSeeded = seededLevels.has(opt.key);
                  return (
                    <button
                      key={opt.key}
                      disabled={isSeeded || seedMutation.isPending}
                      onClick={() => seedMutation.mutate(opt.key)}
                      className={`group flex items-center justify-between p-4 rounded-xl border text-left transition-all relative ${
                        isSeeded 
                        ? 'bg-slate-50 border-slate-100 opacity-60 cursor-default' 
                        : 'bg-white border-slate-200 hover:border-slate-900 hover:shadow-md cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center border ${isSeeded ? 'bg-slate-100 border-slate-200' : 'bg-slate-50 border-slate-100 group-hover:bg-white transition-colors'}`}>
                           {isSeeded ? <CheckCircle2 size={16} className="text-emerald-500" /> : <School size={16} className="text-slate-400 group-hover:text-slate-900" />}
                        </div>
                        <div>
                          <p className="text-[13px] font-bold text-slate-800">{opt.label}</p>
                          <p className="text-[11px] text-slate-500 font-medium">{opt.description}</p>
                        </div>
                      </div>
                      {!isSeeded && <ArrowRight size={14} className="text-slate-300 group-hover:text-slate-900 group-hover:translate-x-1 transition-all" />}
                    </button>
                  );
                })}
              </div>
            </div>
            
            <div className="bg-slate-50 px-6 py-4 flex justify-end gap-3 border-t border-slate-100">
              <button 
                onClick={() => setShowSetupModal(false)} 
                className="text-xs font-bold text-slate-500 hover:text-slate-800 px-4 py-2 cursor-pointer transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. Edit Modal (Centered Minimal Card) */}
      {showEditModal && editingGrade && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setShowEditModal(false)} />
          <div className="relative w-full max-w-[380px] bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden transform transition-all animate-in zoom-in-95 duration-200">
            <div className="p-8">
              <div className="mb-6">
                <h3 className="text-base font-bold text-slate-900">Rename Grade</h3>
                <p className="text-xs text-slate-500 font-medium mt-1">Updates the display name across all modules.</p>
              </div>
              
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Level Label</label>
                  <input
                    type="text"
                    autoFocus
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full h-11 bg-slate-50 border border-slate-200 rounded-xl px-4 text-sm font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-slate-900/5 focus:border-slate-900 outline-none transition-all"
                  />
                </div>
                
                <div className="flex gap-2 pt-2">
                  <button 
                    onClick={() => setShowEditModal(false)} 
                    className="flex-1 h-10 text-xs font-bold text-slate-500 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer transition-colors"
                  >
                    Discard
                  </button>
                  <button 
                    onClick={() => updateMutation.mutate({ grade_id: editingGrade.id, level_name: editName })}
                    disabled={updateMutation.isPending || !editName.trim()}
                    className="flex-1 h-10 bg-slate-900 text-white text-xs font-bold rounded-xl hover:bg-slate-800 disabled:opacity-50 transition-all cursor-pointer active:scale-95"
                  >
                    {updateMutation.isPending ? <Loader2 size={16} className="animate-spin mx-auto" /> : 'Save Changes'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}