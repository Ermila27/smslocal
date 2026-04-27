'use client';

import React, { useState, useMemo, useTransition } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  getAllSubjectsAction,
  createSubjectAction,
  toggleSubjectStatusAction,
} from '@/modules/academic/actions';
import { 
  SUBJECT_CATEGORIES, 
  type SubjectCategory,
} from '@/modules/academic/validation/subject.schema';
import type { Subject } from '@/modules/academic/types/academic.types';
import { queryKeys } from '@/lib/query-keys';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Dialog } from '@/shared/components/ui/dialog';
import {
  BookOpen,
  Loader2,
  Plus,
  Globe,
  Atom,
  Calculator,
  Palette,
  Wrench,
  MoreHorizontal,
  ChevronRight,
  LayoutGrid,
  RefreshCw,
  Power,
  PowerOff,
  AlertTriangle,
} from 'lucide-react';

// ─── Status Configuration ───────────────────────────────────────────────────

const CATEGORY_ICONS: Record<SubjectCategory, React.ComponentType<{ className?: string }>> = {
  languages: Globe,
  sciences: Atom,
  mathematics: Calculator,
  social_sciences: Globe,
  arts: Palette,
  technical: Wrench,
  other: MoreHorizontal,
};

const CATEGORY_COLORS: Record<SubjectCategory, { bg: string; border: string; text: string }> = {
  languages:       { bg: 'bg-blue-50',     border: 'border-blue-100',    text: 'text-blue-700' },
  sciences:        { bg: 'bg-emerald-50',  border: 'border-emerald-100', text: 'text-emerald-700' },
  mathematics:     { bg: 'bg-purple-50',   border: 'border-purple-100',  text: 'text-purple-700' },
  social_sciences: { bg: 'bg-amber-50',    border: 'border-amber-100',   text: 'text-amber-700' },
  arts:            { bg: 'bg-pink-50',     border: 'border-pink-100',    text: 'text-pink-700' },
  technical:       { bg: 'bg-orange-50',   border: 'border-orange-100',  text: 'text-orange-700' },
  other:           { bg: 'bg-slate-50',    border: 'border-slate-200',   text: 'text-slate-700' },
};

function SkeletonRow() {
  return (
    <tr className="animate-pulse border-b border-slate-50">
      <td className="px-6 py-4"><div className="h-4 w-32 rounded bg-slate-100" /></td>
      <td className="px-6 py-4"><div className="h-4 w-16 rounded bg-slate-100" /></td>
      <td className="px-6 py-4"><div className="h-4 w-20 rounded bg-slate-100" /></td>
      <td className="px-6 py-4 text-right"><div className="h-8 w-24 rounded bg-slate-100 ml-auto" /></td>
    </tr>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────

export default function SubjectsPage() {
  const queryClient = useQueryClient();
  
  // Create Form State
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectCode, setNewSubjectCode] = useState('');
  const [newSubjectCategory, setNewSubjectCategory] = useState<SubjectCategory>('other');
  const [isCore, setIsCore] = useState(false);
  const [isSubmitting, startSubmit] = useTransition();

  // Confirmation Modal State
  const [modal, setModal] = useState<{ open: boolean; subject: Subject | null }>({
    open: false,
    subject: null,
  });

  // Create Confirmation Modal State
  const [createConfirmModal, setCreateConfirmModal] = useState<{
    open: boolean;
    name: string;
    code: string;
    category: SubjectCategory;
    isCore: boolean;
  }>({
    open: false,
    name: '',
    code: '',
    category: 'other',
    isCore: false,
  });

  // Data Fetching
  const { data: subjects = [], isLoading, isError, refetch } = useQuery({
    queryKey: queryKeys.academic.subjects,
    queryFn: getAllSubjectsAction,
    select: (result) => (result.success && result.data ? (result.data as Subject[]) : []),
  });

  const groupedSubjects = useMemo(() => {
    return subjects.reduce((acc, subject) => {
      const cat = (subject.category || 'other') as SubjectCategory;
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(subject);
      return acc;
    }, {} as Record<SubjectCategory, Subject[]>);
  }, [subjects]);

  // Mutations
  const createMutation = useMutation({
    mutationFn: createSubjectAction,
    onSuccess: (result) => {
      if (result.success) {
        toast.success(result.message || 'Subject created');
        // Reset form
        setNewSubjectName('');
        setNewSubjectCode('');
        setNewSubjectCategory('other');
        setIsCore(false);
        // Close modal and reset
        handleCreateCancel();
        queryClient.invalidateQueries({ queryKey: queryKeys.academic.subjects });
      } else {
        toast.error(result.error?.message || 'Failed to create subject');
      }
    },
  });

  const toggleMutation = useMutation({
    mutationFn: toggleSubjectStatusAction,
    onSuccess: (result) => {
      if (result.success) {
        toast.success(result.message || 'Subject status transitioned');
        setModal({ open: false, subject: null });
        queryClient.invalidateQueries({ queryKey: queryKeys.academic.subjects });
      } else {
        toast.error(result.error?.message || 'Failed to update status');
      }
    },
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubjectName.trim()) return;
    
    // Open confirmation modal instead of immediate create
    setCreateConfirmModal({
      open: true,
      name: newSubjectName.trim(),
      code: newSubjectCode.trim() || '',
      category: newSubjectCategory,
      isCore: isCore,
    });
  };

  const handleCreateConfirm = () => {
    startSubmit(() => {
      createMutation.mutate({
        name: createConfirmModal.name,
        code: createConfirmModal.code || undefined,
        category: createConfirmModal.category,
        is_core: createConfirmModal.isCore,
      });
    });
  };

  const handleCreateCancel = () => {
    setCreateConfirmModal({ open: false, name: '', code: '', category: 'other', isCore: false });
  };

  const handleToggleConfirm = () => {
    if (!modal.subject) return;
    toggleMutation.mutate(modal.subject.id);
  };

  return (
    <div className="flex h-screen overflow-hidden bg-white selection:bg-blue-100 font-sans">
      
      {/* ── Left Sidebar: Engine Configuration ────────────────────────────── */}
      <aside className="w-[340px] flex flex-col border-r border-slate-200 bg-slate-50/40">
        <div className="p-6 border-b border-slate-200 bg-white" style={{ borderTop: '4px solid var(--color-primary)' }}>
          <div className="flex items-center gap-2 text-slate-500 mb-1">
            <LayoutGrid className="h-3.5 w-3.5" />
            <span className="text-[10px] font-bold uppercase tracking-widest leading-none">Institutional Setup</span>
          </div>
          <h1 className="text-base font-bold text-slate-900 tracking-tight">Academic Subjects</h1>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-8 space-y-8">
          
          {/* New Subject Form (Embedded) */}
          <section className="space-y-4">
            <div className="flex items-center gap-2 mb-2">
              <BookOpen className="h-3.5 w-3.5 text-slate-400" />
              <h2 className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Registry Entry</h2>
            </div>
            
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-3 p-4 bg-white border border-slate-200 rounded-lg shadow-sm">
                
                <div className="space-y-1.5">
                  <label className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Subject Name</label>
                  <Input
                    value={newSubjectName}
                    onChange={(e) => setNewSubjectName(e.target.value)}
                    placeholder="e.g., Computer Science"
                    className="h-9 text-sm border-slate-200 focus:ring-2 focus:ring-blue-500/10 transition-all font-medium"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Code</label>
                    <Input
                      value={newSubjectCode}
                      onChange={(e) => setNewSubjectCode(e.target.value.toUpperCase())}
                      placeholder="e.g., CS-101"
                      className="h-9 font-mono text-sm border-slate-200"
                      maxLength={10}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Category</label>
                    <select
                      value={newSubjectCategory}
                      onChange={(e) => setNewSubjectCategory(e.target.value as SubjectCategory)}
                      className="w-full h-9 px-2 border border-slate-200 rounded-md bg-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/10"
                    >
                      {Object.entries(SUBJECT_CATEGORIES).map(([key, val]) => (
                        <option key={key} value={key}>{val.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="pt-2">
                  <label className="flex items-center gap-2 cursor-pointer p-2 rounded-md hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100">
                    <input
                      type="checkbox"
                      checked={isCore}
                      onChange={(e) => setIsCore(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600/20"
                    />
                    <div className="flex flex-col">
                      <span className="text-xs font-bold text-slate-700">Curriculum Core</span>
                      <span className="text-[10px] text-slate-400">Required subject for grading</span>
                    </div>
                  </label>
                </div>
              </div>

              <Button
                type="submit"
                disabled={!newSubjectName.trim() || createMutation.isPending || isSubmitting}
                className="w-full h-10 bg-slate-900 hover:bg-black text-white shadow-md shadow-slate-200 transition-all cursor-pointer rounded-md"
              >
                {createMutation.isPending || isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <Plus className="h-4 w-4 mr-2" />
                    Register Subject
                  </>
                )}
              </Button>
            </form>
          </section>

          {/* Institutional Rules */}
          <section className="pt-6 border-t border-slate-200 space-y-3">
            <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Institutional Rules</h3>
            <ul className="text-[11px] text-slate-500 space-y-2.5 leading-relaxed font-medium">
              <li className="flex items-start gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-blue-400 mt-1 shrink-0" />
                <span><strong className="text-slate-700">Core subjects</strong> are seeded natively via the MoE national curriculum matrix.</span>
              </li>
              <li className="flex items-start gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-slate-300 mt-1 shrink-0" />
                <span>Custom subjects can be registered to accommodate school-specific programs.</span>
              </li>
              <li className="flex items-start gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-slate-300 mt-1 shrink-0" />
                <span>Deactivating a subject removes it from future grade assignment pools.</span>
              </li>
            </ul>
          </section>
        </div>
      </aside>

      {/* ── Right Main Content: Directory ─────────────────────────────────── */}
      <main className="flex-1 flex flex-col bg-white overflow-hidden">
        
        {/* Registry Toolbar */}
        <header className="h-14 flex items-center justify-between px-8 border-b border-slate-200 bg-white shadow-sm z-10 shrink-0">
          <div className="flex items-center gap-3">
            <BookOpen className="h-4 w-4 text-slate-400" />
            <h2 className="text-xs font-bold text-slate-900 uppercase tracking-[0.1em]">Subject Directory</h2>
            <span className="text-slate-200 px-1">/</span>
            <span className="text-xs text-slate-500 font-medium">
              {subjects.filter(s => s.is_active).length} Active records
            </span>
          </div>
          <button
            onClick={() => refetch()}
            disabled={isLoading}
            className="flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh Directory
          </button>
        </header>

        {/* Directory Tables */}
        <div className="flex-1 overflow-y-auto p-8 bg-slate-50/20">
          
          {isLoading ? (
            <div className="border border-slate-100 rounded-xl bg-white shadow-sm overflow-hidden">
              <table className="w-full text-left">
                <tbody><SkeletonRow /><SkeletonRow /><SkeletonRow /></tbody>
              </table>
            </div>
          ) : isError ? (
            <div className="flex flex-col items-center justify-center py-20 text-center text-red-500">
              <AlertTriangle className="h-10 w-10 mb-2" />
              <p className="text-sm font-bold">Failed to load directory</p>
              <Button variant="outline" size="sm" onClick={() => refetch()} className="mt-4 h-8 text-xs">Retry</Button>
            </div>
          ) : subjects.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-32 text-center">
              <BookOpen className="h-12 w-12 text-slate-200 mb-4" />
              <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">Directory Empty</p>
              <p className="text-xs text-slate-400 mt-1">Register a subject using the form or run system migrations.</p>
            </div>
          ) : (
            <div className="space-y-6 pb-12">
              {(Object.keys(SUBJECT_CATEGORIES) as SubjectCategory[]).map((category) => {
                const categorySubjects = groupedSubjects[category];
                if (!categorySubjects?.length) return null;

                const CategoryIcon = CATEGORY_ICONS[category];
                const colors = CATEGORY_COLORS[category];

                return (
                  <div key={category} className="border border-slate-200 rounded-xl bg-white shadow-sm overflow-hidden">
                    {/* Category Header (Acts as table thead wrapper) */}
                    <div className={`px-6 py-3 border-b border-slate-200 flex items-center gap-3 ${colors.bg}`}>
                      <div className={`h-6 w-6 rounded-md flex items-center justify-center bg-white shadow-sm border ${colors.border}`}>
                        <CategoryIcon className={`h-3.5 w-3.5 ${colors.text}`} />
                      </div>
                      <h3 className="text-xs font-bold uppercase tracking-widest text-slate-700">
                        {SUBJECT_CATEGORIES[category].label}
                      </h3>
                      <span className="text-[10px] font-bold text-slate-400 bg-white/60 px-1.5 py-0.5 rounded-sm">
                        {categorySubjects.length}
                      </span>
                    </div>

                    {/* Table Body */}
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-100 hidden">
                           {/* Hidden headers for accessibility and column sizing alignment if needed in future */}
                           <th>Subject</th>
                           <th>Code</th>
                           <th>Status</th>
                           <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {categorySubjects.map((subject) => {
                          const isActive = subject.is_active;
                          return (
                            <tr 
                              key={subject.id} 
                              className={`transition-colors group ${isActive ? 'hover:bg-slate-50/50' : 'bg-slate-50/50 opacity-75 grayscale-[0.2]'}`}
                            >
                              <td className="px-6 py-4 w-[40%]">
                                <div className="flex items-center gap-2">
                                  <span className={`text-sm font-bold tracking-tight ${isActive ? 'text-slate-900' : 'text-slate-500 line-through'}`}>
                                    {subject.name}
                                  </span>
                                  {subject.is_core && (
                                    <span className="inline-flex items-center px-1.5 py-0.5 rounded-sm text-[9px] font-black uppercase tracking-widest bg-emerald-50 text-emerald-600 border border-emerald-100 ml-1">
                                      Core
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="px-6 py-4 w-[20%]">
                                <span className={`font-mono text-xs font-bold ${isActive ? 'text-slate-600' : 'text-slate-400'}`}>
                                  {subject.code || '—'}
                                </span>
                              </td>
                              <td className="px-6 py-4 w-[20%]">
                                {isActive ? (
                                  <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-emerald-600 uppercase tracking-wider">
                                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                    Active
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                    <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                                    Deactivated
                                  </span>
                                )}
                              </td>
                              <td className="px-6 py-4 text-right">
                                <Button
                                  size="sm"
                                  onClick={() => setModal({ open: true, subject })}
                                  disabled={toggleMutation.isPending}
                                  className={`h-7 text-[11px] font-bold uppercase tracking-wider gap-1.5 px-3 shadow-none transition-all cursor-pointer ${
                                    isActive 
                                      ? 'bg-transparent border border-slate-200 text-slate-500 hover:bg-red-50 hover:text-red-600 hover:border-red-200' 
                                      : 'bg-transparent border border-emerald-200 text-emerald-600 hover:bg-emerald-50'
                                  }`}
                                >
                                  {isActive ? (
                                    <><PowerOff className="h-3 w-3" /> Deactivate</>
                                  ) : (
                                    <><Power className="h-3 w-3" /> Activate</>
                                  )}
                                </Button>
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

      {/* ── State Transition Confirmation Dialog ─────────────────────────── */}
      <Dialog 
        open={modal.open} 
        onClose={() => !toggleMutation.isPending && setModal({ open: false, subject: null })} 
        title={modal.subject?.is_active ? 'Confirm Subject Deactivation' : 'Confirm Subject Activation'}
        className="max-w-[400px]"
      >
        <div className="space-y-6 pt-2">
          
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
             <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500">Registry Item</span>
                <span className="font-bold text-slate-900">{modal.subject?.name}</span>
             </div>
             {modal.subject?.code && (
               <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-500">Subject Code</span>
                  <span className="font-mono font-bold text-slate-600">{modal.subject.code}</span>
               </div>
             )}
             <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200/60">
                <span className="text-slate-500">New State Target</span>
                {modal.subject?.is_active ? (
                  <span className="font-bold text-red-600 uppercase tracking-widest text-[10px]">Deactivated</span>
                ) : (
                  <span className="font-bold text-emerald-600 uppercase tracking-widest text-[10px]">Active</span>
                )}
             </div>
          </div>

          <div className="text-xs text-slate-500 leading-relaxed">
            {modal.subject?.is_active ? (
              <p>
                Deactivating <strong className="text-slate-700">{modal.subject.name}</strong> will remove it from the selectable pool for future grade assignments. Existing historical data will not be modified.
              </p>
            ) : (
              <p>
                Activating <strong className="text-slate-700">{modal.subject?.name}</strong> will make it immediately available for grade assignment and curriculum planning.
              </p>
            )}
          </div>

          <div className="flex gap-3 pt-2">
            <Button 
               variant="ghost" 
               onClick={() => setModal({ open: false, subject: null })} 
               disabled={toggleMutation.isPending}
               className="flex-1 h-10 text-slate-500 cursor-pointer"
            >
              Cancel
            </Button>
            <Button 
              onClick={handleToggleConfirm} 
              disabled={toggleMutation.isPending} 
              className={`flex-1 h-10 cursor-pointer text-white shadow-md transition-all ${
                 modal.subject?.is_active 
                   ? 'bg-red-600 hover:bg-red-700 shadow-red-200' 
                   : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200'
              }`}
            >
              {toggleMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : modal.subject?.is_active ? (
                'Confirm Deactivation'
              ) : (
                'Confirm Activation'
              )}
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Create Subject Confirmation Modal */}
      <Dialog
        open={createConfirmModal.open}
        onClose={() => !createMutation.isPending && handleCreateCancel()}
        title="Register_New_Subject"
        className="max-w-[420px]"
      >
        <div className="space-y-6 pt-2">
          <div className="p-5 rounded-lg border border-blue-200 bg-blue-50">
            <div className="flex justify-between items-center mb-4">
               <span className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-700">Subject_Details</span>
            </div>
            <div className="grid grid-cols-2 gap-4">
               <div className="p-3 bg-white border border-blue-200 rounded text-center">
                 <p className="text-[9px] font-black text-blue-600 uppercase tracking-widest mb-1">Name</p>
                 <p className="text-[12px] font-bold text-blue-800 truncate">{createConfirmModal.name}</p>
               </div>
               <div className="p-3 bg-white border border-blue-200 rounded text-center">
                 <p className="text-[9px] font-black text-blue-600 uppercase tracking-widest mb-1">Category</p>
                 <p className="text-[12px] font-bold text-blue-800 uppercase">
                   {SUBJECT_CATEGORIES[createConfirmModal.category]?.label || createConfirmModal.category}
                 </p>
               </div>
            </div>
            {createConfirmModal.code && (
              <div className="mt-3 p-3 bg-white border border-blue-200 rounded text-center">
                <p className="text-[9px] font-black text-blue-600 uppercase tracking-widest mb-1">Code</p>
                <p className="text-[12px] font-bold text-blue-800 font-mono">{createConfirmModal.code}</p>
              </div>
            )}
            {createConfirmModal.isCore && (
              <div className="mt-3 flex items-center justify-center gap-2 p-2 bg-amber-100 border border-amber-200 rounded">
                <span className="text-[10px] font-bold text-amber-700 uppercase">Curriculum Core</span>
              </div>
            )}
          </div>

          <p className="text-[12px] text-slate-500 font-medium leading-relaxed bg-slate-50 p-4 rounded border-l-2 border-blue-500">
            You are about to register "<strong>{createConfirmModal.name}</strong>" to your school's subject catalog. This subject will be available for curriculum mapping. Continue?
          </p>

          <div className="flex gap-4">
            <Button
              variant="ghost"
              onClick={handleCreateCancel}
              disabled={createMutation.isPending}
              className="flex-1 h-11 text-[11px] font-bold uppercase tracking-widest text-slate-400"
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreateConfirm}
              disabled={createMutation.isPending}
              className="flex-1 h-11 text-[11px] font-bold uppercase tracking-widest bg-blue-600 hover:bg-blue-700 text-white shadow-lg"
            >
              {createMutation.isPending
                ? <Loader2 className="h-4 w-4 animate-spin" />
                : 'Register Subject'
              }
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
