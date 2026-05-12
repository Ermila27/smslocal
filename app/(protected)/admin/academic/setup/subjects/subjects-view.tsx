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
import { Input } from '@/shared/components/ui/input';
import {
  BookOpen, Loader2, Plus, Globe, Atom, Calculator, Palette, Wrench, MoreHorizontal,
  RefreshCw, Search, ChevronRight,
} from 'lucide-react';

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
  languages:       { bg: 'bg-blue-50', border: 'border-blue-100', text: 'text-blue-700' },
  sciences:        { bg: 'bg-emerald-50', border: 'border-emerald-100', text: 'text-emerald-700' },
  mathematics:     { bg: 'bg-purple-50', border: 'border-purple-100', text: 'text-purple-700' },
  social_sciences: { bg: 'bg-amber-50', border: 'border-amber-100', text: 'text-amber-700' },
  arts:            { bg: 'bg-pink-50', border: 'border-pink-100', text: 'text-pink-700' },
  technical:       { bg: 'bg-orange-50', border: 'border-orange-100', text: 'text-orange-700' },
  other:           { bg: 'bg-slate-50', border: 'border-slate-200', text: 'text-slate-700' },
};

function StatusBadge({ isActive }: { isActive: boolean | null }) {
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
      isActive 
        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
        : 'bg-slate-100 text-slate-500 border border-slate-200'
    }`}>
      <span className={`h-1.5 w-1.5 rounded-full ${isActive ? 'bg-emerald-500' : 'bg-slate-400'}`} />
      {isActive ? 'Active' : 'Inactive'}
    </span>
  );
}

function CategoryHeader({ category, count }: { category: SubjectCategory; count: number }) {
  const Icon = CATEGORY_ICONS[category];
  const colors = CATEGORY_COLORS[category];
  return (
    <div className={`flex items-center gap-3 px-5 py-2.5 ${colors.bg} border-b`} style={{ borderColor: 'var(--color-border)' }}>
      <div className={`h-7 w-7 rounded-lg flex items-center justify-center bg-white shadow-sm border ${colors.border}`}>
        <Icon className={`h-3.5 w-3.5 ${colors.text}`} />
      </div>
      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
        {SUBJECT_CATEGORIES[category].label}
      </h3>
      <span className="text-[10px] font-semibold text-slate-500 bg-white/80 px-1.5 py-0.5 rounded-full">
        {count}
      </span>
    </div>
  );
}

export function SubjectsView() {
  const queryClient = useQueryClient();
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectCode, setNewSubjectCode] = useState('');
  const [newSubjectCategory, setNewSubjectCategory] = useState<SubjectCategory>('other');
  const [isCore, setIsCore] = useState(false);
  const [isSubmitting, startSubmit] = useTransition();
  const [searchTerm, setSearchTerm] = useState('');
  const [modal, setModal] = useState<{ open: boolean; subject: Subject | null }>({ open: false, subject: null });
  const [createConfirmModal, setCreateConfirmModal] = useState({ 
    open: false, name: '', code: '', category: 'other' as SubjectCategory, isCore: false 
  });

  const { data: subjects = [], isLoading, isError, refetch } = useQuery({
    queryKey: queryKeys.academic.subjects,
    queryFn: getAllSubjectsAction,
    select: (result) => (result.success && result.data ? (result.data as Subject[]) : []),
    staleTime: 30 * 60 * 1000,
  });

  const filteredSubjects = useMemo(() => {
    const term = searchTerm.toLowerCase();
    return subjects.filter(s => 
      s.name.toLowerCase().includes(term) || 
      (s.code && s.code.toLowerCase().includes(term))
    );
  }, [subjects, searchTerm]);

  const groupedSubjects = useMemo(() => {
    return filteredSubjects.reduce((acc, s) => {
      const cat = (s.category || 'other') as SubjectCategory;
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(s);
      return acc;
    }, {} as Record<SubjectCategory, Subject[]>);
  }, [filteredSubjects]);

  const createMutation = useMutation({
    mutationFn: createSubjectAction,
    onSuccess: (res) => {
      if (res.success) {
        toast.success('Subject created');
        setNewSubjectName(''); 
        setNewSubjectCode(''); 
        setNewSubjectCategory('other'); 
        setIsCore(false);
        setCreateConfirmModal({ open: false, name: '', code: '', category: 'other', isCore: false });
        queryClient.invalidateQueries({ queryKey: queryKeys.academic.subjects });
      } else {
        toast.error(res.error?.message || 'Failed to create');
      }
    },
  });

  const toggleMutation = useMutation({
    mutationFn: toggleSubjectStatusAction,
    onSuccess: (res) => {
      if (res.success) {
        toast.success('Status updated');
        setModal({ open: false, subject: null });
        queryClient.invalidateQueries({ queryKey: queryKeys.academic.subjects });
      } else {
        toast.error('Failed to update status');
      }
    },
  });

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--color-background)' }}>
      {/* Header */}
      <div className="sticky top-12 z-20 border-b shadow-sm" style={{ backgroundColor: 'var(--color-card)', borderColor: 'var(--color-border)' }}>
        <div className="px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl flex items-center justify-center" style={{ backgroundColor: 'var(--color-primary)' }}>
              <BookOpen className="h-4 w-4 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight" style={{ color: 'var(--color-foreground)' }}>
                Subject Registry
              </h1>
              <p className="text-[11px] font-medium" style={{ color: 'var(--color-sidebar-text)' }}>
                Catalog of academic offerings
              </p>
            </div>
          </div>
          <button 
            onClick={() => refetch()} 
            className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            disabled={isLoading}
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="px-6 py-6 max-w-[1600px] mx-auto">
        <div className="grid grid-cols-12 gap-6">
          {/* Left Column - Create Form */}
          <div className="col-span-12 lg:col-span-4">
            <div className="rounded-xl border shadow-sm overflow-hidden" style={{ backgroundColor: 'var(--color-card)', borderColor: 'var(--color-border)' }}>
              <div className="px-5 py-3 border-b flex items-center gap-2" style={{ backgroundColor: 'rgba(99, 102, 241, 0.02)', borderColor: 'var(--color-border)' }}>
                <Plus className="h-4 w-4" style={{ color: 'var(--color-primary)' }} />
                <h2 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--color-foreground)' }}>
                  Register Subject
                </h2>
              </div>
              
              <form onSubmit={(e) => { 
                e.preventDefault(); 
                setCreateConfirmModal({ 
                  open: true, 
                  name: newSubjectName, 
                  code: newSubjectCode, 
                  category: newSubjectCategory, 
                  isCore 
                }); 
              }} className="p-5 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Name *</label>
                  <Input 
                    value={newSubjectName} 
                    onChange={(e) => setNewSubjectName(e.target.value)} 
                    placeholder="e.g., Mathematics" 
                    className="h-9"
                  />
                </div>
                
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Code</label>
                  <Input 
                    value={newSubjectCode} 
                    onChange={(e) => setNewSubjectCode(e.target.value.toUpperCase())} 
                    placeholder="MATH" 
                    className="h-9 font-mono"
                  />
                </div>
                
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Category</label>
                  <select 
                    value={newSubjectCategory} 
                    onChange={(e) => setNewSubjectCategory(e.target.value as SubjectCategory)} 
                    className="w-full h-9 px-3 border rounded-lg text-sm bg-white cursor-pointer"
                    style={{ borderColor: 'var(--color-border)' }}
                  >
                    <option value="languages">Languages</option>
                    <option value="sciences">Sciences</option>
                    <option value="mathematics">Mathematics</option>
                    <option value="social_sciences">Social Sciences</option>
                    <option value="arts">Arts</option>
                    <option value="technical">Technical</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                
                <label className="flex items-center gap-3 cursor-pointer p-2 rounded-lg hover:bg-slate-50">
                  <input 
                    type="checkbox" 
                    checked={isCore} 
                    onChange={(e) => setIsCore(e.target.checked)} 
                    className="w-4 h-4 cursor-pointer"
                    style={{ accentColor: 'var(--color-primary)' }}
                  />
                  <span className="text-sm font-medium" style={{ color: 'var(--color-foreground)' }}>
                    Curriculum Core
                  </span>
                </label>
                
                <button 
                  type="submit" 
                  disabled={!newSubjectName.trim() || createMutation.isPending} 
                  className="w-full mt-4 py-2.5 text-white text-sm font-semibold rounded-lg cursor-pointer disabled:opacity-50 transition-opacity"
                  style={{ backgroundColor: 'var(--color-primary)' }}
                  onMouseEnter={(e) => e.currentTarget.style.opacity = '0.9'}
                  onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
                >
                  {createMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mx-auto" /> : 'Register Subject'}
                </button>
              </form>
            </div>
          </div>

          {/* Right Column - Subject List */}
          <div className="col-span-12 lg:col-span-8">
            <div className="rounded-xl border shadow-sm overflow-hidden flex flex-col" style={{ backgroundColor: 'var(--color-card)', borderColor: 'var(--color-border)' }}>
              {/* Search Bar */}
              <div className="px-5 py-3 border-b relative" style={{ borderColor: 'var(--color-border)' }}>
                <Search className="absolute left-7 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input 
                  type="text" 
                  value={searchTerm} 
                  onChange={(e) => setSearchTerm(e.target.value)} 
                  placeholder="Search subjects..." 
                  className="w-full pl-9 pr-3 py-2 text-sm border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  style={{ borderColor: 'var(--color-border)' }}
                />
              </div>

              {/* Subject List - Fixed Height, Proper Scroll */}
              <div className="divide-y" style={{ borderColor: 'var(--color-border)', maxHeight: 'calc(100vh - 280px)', overflowY: 'auto' }}>
                {isLoading ? (
                  <div className="p-6 space-y-3">
                    {[1, 2, 3, 4].map(i => (
                      <div key={i} className="h-16 bg-slate-100 rounded-lg animate-pulse" />
                    ))}
                  </div>
                ) : Object.keys(SUBJECT_CATEGORIES).length > 0 ? (
                  (Object.keys(SUBJECT_CATEGORIES) as SubjectCategory[]).map(cat => {
                    const list = groupedSubjects[cat];
                    if (!list?.length) return null;
                    return (
                      <div key={cat}>
                        <CategoryHeader category={cat} count={list.length} />
                        <div className="divide-y" style={{ borderColor: 'var(--color-border)' }}>
                          {list.map(s => (
                            <div 
                              key={s.id} 
                              className={`flex items-center justify-between px-5 py-3 hover:bg-slate-50 transition-colors ${!s.is_active ? 'opacity-60' : ''}`}
                            >
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className={`text-sm font-semibold ${s.is_active ? 'text-slate-900' : 'text-slate-500 line-through'}`}>
                                    {s.name}
                                  </span>
                                  {s.is_core && (
                                    <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
                                      Core
                                    </span>
                                  )}
                                </div>
                                {s.code && (
                                  <div className="mt-0.5 text-[10px] font-mono text-slate-400">
                                    {s.code}
                                  </div>
                                )}
                              </div>
                              
                              <div className="flex items-center gap-3 shrink-0">
                                <StatusBadge isActive={s.is_active} />
                                <button 
                                  onClick={() => setModal({ open: true, subject: s })} 
                                  className={`px-3 py-1.5 text-[10px] font-bold uppercase rounded-md cursor-pointer transition-colors ${
                                    s.is_active 
                                      ? 'text-slate-500 hover:bg-red-50 hover:text-red-600' 
                                      : 'hover:bg-emerald-50'
                                  }`}
                                  style={!s.is_active ? { color: 'var(--color-primary)' } : {}}
                                >
                                  {s.is_active ? 'Deactivate' : 'Activate'}
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="flex flex-col items-center justify-center py-16 text-center">
                    <div className="p-3 bg-slate-100 rounded-full mb-3">
                      <BookOpen className="h-8 w-8 text-slate-300" />
                    </div>
                    <p className="text-sm text-slate-400 font-medium">No subjects found</p>
                    <p className="text-xs text-slate-400 mt-1">Create your first subject to get started</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Toggle Status Modal */}
      {modal.open && modal.subject && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setModal({ open: false, subject: null })}>
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 space-y-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-start gap-3">
              <div className={`p-2 rounded-lg ${modal.subject.is_active ? 'bg-amber-50' : 'bg-emerald-50'}`}>
                {modal.subject.is_active ? (
                  <svg className="h-5 w-5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                ) : (
                  <svg className="h-5 w-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-slate-900">
                  {modal.subject.is_active ? 'Deactivate Subject?' : 'Activate Subject?'}
                </h3>
                <p className="text-sm text-slate-500 mt-1">
                  {modal.subject.is_active 
                    ? `"${modal.subject.name}" will no longer be available for selection.`
                    : `"${modal.subject.name}" will become available for assignment.`}
                </p>
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <button 
                onClick={() => setModal({ open: false, subject: null })} 
                className="flex-1 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button 
                onClick={() => toggleMutation.mutate(modal.subject!.id)} 
                className={`flex-1 py-2 text-sm font-medium text-white rounded-lg transition-colors cursor-pointer ${
                  modal.subject.is_active ? 'bg-amber-600 hover:bg-amber-700' : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {toggleMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mx-auto" /> : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Confirmation Modal */}
      {createConfirmModal.open && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setCreateConfirmModal(m => ({ ...m, open: false }))}>
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 space-y-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg" style={{ backgroundColor: 'rgba(99, 102, 241, 0.1)' }}>
                <Plus className="h-5 w-5" style={{ color: 'var(--color-primary)' }} />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-slate-900">Confirm Registration</h3>
                <p className="text-sm text-slate-500 mt-1">Review the subject details before creating.</p>
              </div>
            </div>
            
            <div className="p-4 bg-slate-50 rounded-lg space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Name:</span>
                <span className="font-medium text-slate-900">{createConfirmModal.name}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Category:</span>
                <span className="font-medium text-slate-900">
                  {SUBJECT_CATEGORIES[createConfirmModal.category]?.label}
                </span>
              </div>
              {createConfirmModal.code && (
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Code:</span>
                  <span className="font-mono font-medium text-slate-900">{createConfirmModal.code}</span>
                </div>
              )}
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Type:</span>
                <span className="font-medium text-slate-900">
                  {createConfirmModal.isCore ? 'Core Curriculum' : 'Elective'}
                </span>
              </div>
            </div>
            
            <div className="flex gap-3 pt-2">
              <button 
                onClick={() => setCreateConfirmModal(m => ({ ...m, open: false }))} 
                className="flex-1 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button 
                onClick={() => createMutation.mutate({ 
                  name: createConfirmModal.name, 
                  code: createConfirmModal.code || undefined, 
                  category: createConfirmModal.category, 
                  is_core: createConfirmModal.isCore 
                })} 
                className="flex-1 py-2 text-sm font-medium text-white rounded-lg transition-colors cursor-pointer"
                style={{ backgroundColor: 'var(--color-primary)' }}
                onMouseEnter={(e) => e.currentTarget.style.opacity = '0.9'}
                onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
              >
                {createMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mx-auto" /> : 'Create Subject'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}