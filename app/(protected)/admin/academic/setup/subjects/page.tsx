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
  CheckCircle2,
  X,
  ChevronDown,
  Search,
  Filter,
  Grid3x3,
  List,
  ArrowUpDown,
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

const CATEGORY_COLORS: Record<SubjectCategory, { bg: string; border: string; text: string; hover: string }> = {
  languages:       { bg: 'bg-blue-50', border: 'border-blue-100', text: 'text-blue-700', hover: 'hover:bg-blue-100/50' },
  sciences:        { bg: 'bg-emerald-50', border: 'border-emerald-100', text: 'text-emerald-700', hover: 'hover:bg-emerald-100/50' },
  mathematics:     { bg: 'bg-purple-50', border: 'border-purple-100', text: 'text-purple-700', hover: 'hover:bg-purple-100/50' },
  social_sciences: { bg: 'bg-amber-50', border: 'border-amber-100', text: 'text-amber-700', hover: 'hover:bg-amber-100/50' },
  arts:            { bg: 'bg-pink-50', border: 'border-pink-100', text: 'text-pink-700', hover: 'hover:bg-pink-100/50' },
  technical:       { bg: 'bg-orange-50', border: 'border-orange-100', text: 'text-orange-700', hover: 'hover:bg-orange-100/50' },
  other:           { bg: 'bg-slate-50', border: 'border-slate-200', text: 'text-slate-700', hover: 'hover:bg-slate-100/50' },
};

function SkeletonRow() {
  return (
    <div className="flex items-center gap-4 px-6 py-4 border-b border-slate-100">
      <div className="h-5 w-32 rounded bg-slate-100 animate-pulse" />
      <div className="h-5 w-16 rounded bg-slate-100 animate-pulse" />
      <div className="h-5 w-20 rounded bg-slate-100 animate-pulse" />
      <div className="ml-auto h-8 w-24 rounded bg-slate-100 animate-pulse" />
    </div>
  );
}

// ─── Enterprise Status Badge ────────────────────────────────────────────────

function StatusBadge({ isActive }: { isActive: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
      isActive 
        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
        : 'bg-slate-100 text-slate-500 border border-slate-200'
    }`}>
      <span className={`h-1.5 w-1.5 rounded-full ${isActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
      {isActive ? 'Active' : 'Inactive'}
    </span>
  );
}

// ─── Category Header Component ──────────────────────────────────────────────

function CategoryHeader({ category, count }: { category: SubjectCategory; count: number }) {
  const CategoryIcon = CATEGORY_ICONS[category];
  const colors = CATEGORY_COLORS[category];
  
  return (
    <div className={`flex items-center gap-3 px-6 py-3 ${colors.bg} border-b border-slate-200`}>
      <div className={`h-7 w-7 rounded-lg flex items-center justify-center bg-white shadow-sm border ${colors.border}`}>
        <CategoryIcon className={`h-3.5 w-3.5 ${colors.text}`} />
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

// ─── Main Page ─────────────────────────────────────────────────────────────

export default function SubjectsPage() {
  const queryClient = useQueryClient();
  
  // Create Form State
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectCode, setNewSubjectCode] = useState('');
  const [newSubjectCategory, setNewSubjectCategory] = useState<SubjectCategory>('other');
  const [isCore, setIsCore] = useState(false);
  const [isSubmitting, startSubmit] = useTransition();
  const [searchTerm, setSearchTerm] = useState('');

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

  // Filter subjects by search
  const filteredSubjects = useMemo(() => {
    if (!searchTerm) return subjects;
    const term = searchTerm.toLowerCase();
    return subjects.filter(s => 
      s.name.toLowerCase().includes(term) || 
      (s.code && s.code.toLowerCase().includes(term))
    );
  }, [subjects, searchTerm]);

  const groupedSubjects = useMemo(() => {
    return filteredSubjects.reduce((acc, subject) => {
      const cat = (subject.category || 'other') as SubjectCategory;
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(subject);
      return acc;
    }, {} as Record<SubjectCategory, Subject[]>);
  }, [filteredSubjects]);

  // Mutations
  const createMutation = useMutation({
    mutationFn: createSubjectAction,
    onSuccess: (result) => {
      if (result.success) {
        toast.success(result.message || 'Subject created');
        setNewSubjectName('');
        setNewSubjectCode('');
        setNewSubjectCategory('other');
        setIsCore(false);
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
        toast.success(result.message || 'Subject status updated');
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

  const activeCount = subjects.filter(s => s.is_active).length;
  const inactiveCount = subjects.length - activeCount;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Enterprise Header Bar */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-20 shadow-sm">
        <div className="px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 bg-gradient-to-br from-indigo-600 to-indigo-700 rounded-xl flex items-center justify-center shadow-sm">
                <BookOpen className="h-4.5 w-4.5 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-slate-900 tracking-tight">Subject Registry</h1>
                <p className="text-[11px] text-slate-500 font-medium">
                  Academic subject catalog • {subjects.length} total records
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              {/* Quick Stats */}
              <div className="hidden md:flex items-center gap-4 px-3 py-1.5 bg-slate-50 rounded-lg border border-slate-200">
                <div className="flex items-center gap-2">
                  <div className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  <span className="text-xs font-medium text-slate-600">Active: {activeCount}</span>
                </div>
                <div className="w-px h-3 bg-slate-200" />
                <div className="flex items-center gap-2">
                  <div className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                  <span className="text-xs font-medium text-slate-600">Inactive: {inactiveCount}</span>
                </div>
              </div>
              
              <button
                onClick={() => refetch()}
                disabled={isLoading}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="px-8 py-6">
        <div className="max-w-[1600px] mx-auto">
          {/* Two-Column Layout */}
          <div className="grid grid-cols-12 gap-6">
            
            {/* LEFT PANEL - Registration Form */}
            <div className="col-span-12 lg:col-span-4">
              <div className="sticky top-24 space-y-5">
                {/* Form Card */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-white">
                    <div className="flex items-center gap-2">
                      <Plus className="h-4 w-4 text-indigo-600" />
                      <h2 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                        Register New Subject
                      </h2>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">
                      Add a subject to the academic catalog
                    </p>
                  </div>
                  
                  <form onSubmit={handleCreate} className="p-5 space-y-4">
                    {/* Subject Name */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                        Subject Name <span className="text-red-500">*</span>
                      </label>
                      <Input
                        value={newSubjectName}
                        onChange={(e) => setNewSubjectName(e.target.value)}
                        placeholder="e.g., Advanced Mathematics"
                        className="h-9 text-sm border-slate-200 focus:border-indigo-300 focus:ring-2 focus:ring-indigo-500/20 transition-all"
                      />
                    </div>

                    {/* Subject Code */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                        Subject Code
                      </label>
                      <Input
                        value={newSubjectCode}
                        onChange={(e) => setNewSubjectCode(e.target.value.toUpperCase())}
                        placeholder="e.g., MATH-401"
                        className="h-9 font-mono text-sm border-slate-200 focus:border-indigo-300 focus:ring-2 focus:ring-indigo-500/20 transition-all"
                        maxLength={10}
                      />
                    </div>

                    {/* Category */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                        Category
                      </label>
                      <select
                        value={newSubjectCategory}
                        onChange={(e) => setNewSubjectCategory(e.target.value as SubjectCategory)}
                        className="w-full h-9 px-3 border border-slate-200 rounded-lg bg-white text-sm font-medium focus:outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-500/20 transition-all cursor-pointer"
                      >
                        {Object.entries(SUBJECT_CATEGORIES).map(([key, val]) => (
                          <option key={key} value={key}>{val.label}</option>
                        ))}
                      </select>
                    </div>

                    {/* Core Checkbox */}
                    <div className="pt-2">
                      <label className="flex items-center gap-3 cursor-pointer p-2 rounded-lg hover:bg-slate-50 transition-colors">
                        <input
                          type="checkbox"
                          checked={isCore}
                          onChange={(e) => setIsCore(e.target.checked)}
                          className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500/20 cursor-pointer"
                        />
                        <div>
                          <span className="text-sm font-medium text-slate-700">Curriculum Core</span>
                          <p className="text-[10px] text-slate-400">Required subject for all students</p>
                        </div>
                      </label>
                    </div>

                    <button
                      type="submit"
                      disabled={!newSubjectName.trim() || createMutation.isPending || isSubmitting}
                      className="w-full mt-4 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white text-sm font-semibold rounded-lg shadow-sm transition-all cursor-pointer disabled:cursor-not-allowed"
                    >
                      {createMutation.isPending || isSubmitting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          <Plus className="h-4 w-4" />
                          Register Subject
                        </>
                      )}
                    </button>
                  </form>
                </div>

                {/* Info Card */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                  <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3">
                    System Information
                  </h3>
                  <ul className="space-y-2 text-[11px] text-slate-500">
                    <li className="flex items-start gap-2">
                      <div className="h-1 w-1 rounded-full bg-indigo-400 mt-1.5" />
                      <span>Core subjects are part of the national curriculum</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="h-1 w-1 rounded-full bg-slate-400 mt-1.5" />
                      <span>Custom subjects can be created for school-specific programs</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="h-1 w-1 rounded-full bg-slate-400 mt-1.5" />
                      <span>Deactivating removes subject from future assignments</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            {/* RIGHT PANEL - Subject Directory */}
            <div className="col-span-12 lg:col-span-8">
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                {/* Search Bar */}
                <div className="px-5 py-3 border-b border-slate-200 bg-slate-50/50">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Search subjects by name or code..."
                      className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-500/20 transition-all"
                    />
                  </div>
                </div>

                {/* Content Area */}
                <div className="max-h-[calc(100vh-280px)] overflow-y-auto">
                  {isLoading ? (
                    <div className="p-4 space-y-2">
                      <SkeletonRow />
                      <SkeletonRow />
                      <SkeletonRow />
                      <SkeletonRow />
                    </div>
                  ) : isError ? (
                    <div className="flex flex-col items-center justify-center py-20 text-center">
                      <AlertTriangle className="h-10 w-10 text-red-400 mb-3" />
                      <p className="text-sm font-medium text-slate-700">Failed to load directory</p>
                      <button
                        onClick={() => refetch()}
                        className="mt-4 px-4 py-2 text-sm font-medium text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                      >
                        Retry
                      </button>
                    </div>
                  ) : filteredSubjects.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 text-center">
                      <BookOpen className="h-12 w-12 text-slate-200 mb-4" />
                      <p className="text-sm font-bold text-slate-400 uppercase tracking-wider">Empty Directory</p>
                      <p className="text-xs text-slate-400 mt-1">Register a subject using the form</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {(Object.keys(SUBJECT_CATEGORIES) as SubjectCategory[]).map((category) => {
                        const categorySubjects = groupedSubjects[category];
                        if (!categorySubjects?.length) return null;

                        return (
                          <div key={category}>
                            <CategoryHeader category={category} count={categorySubjects.length} />
                            <div className="divide-y divide-slate-100">
                              {categorySubjects.map((subject) => {
                                const isActive = subject.is_active;
                                const colors = CATEGORY_COLORS[subject.category as SubjectCategory] || CATEGORY_COLORS.other;
                                
                                return (
                                  <div
                                    key={subject.id}
                                    className={`flex items-center justify-between px-6 py-4 transition-all ${colors.hover} ${
                                      !isActive ? 'opacity-60' : ''
                                    }`}
                                  >
                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-center gap-2 flex-wrap">
                                        <span className={`text-sm font-semibold ${isActive ? 'text-slate-900' : 'text-slate-500 line-through'}`}>
                                          {subject.name}
                                        </span>
                                        {subject.is_core && (
                                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
                                            <CheckCircle2 className="h-2.5 w-2.5" />
                                            Core
                                          </span>
                                        )}
                                      </div>
                                      <div className="flex items-center gap-3 mt-1">
                                        {subject.code && (
                                          <span className="text-[10px] font-mono font-medium text-slate-400">
                                            {subject.code}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                    
                                    <div className="flex items-center gap-4 shrink-0">
                                      <StatusBadge isActive={isActive} />
                                      
                                      <button
                                        onClick={() => setModal({ open: true, subject })}
                                        disabled={toggleMutation.isPending}
                                        className={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-md transition-all cursor-pointer ${
                                          isActive
                                            ? 'text-slate-500 hover:text-red-600 hover:bg-red-50'
                                            : 'text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50'
                                        }`}
                                      >
                                        {isActive ? 'Deactivate' : 'Activate'}
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Activation/Deactivation Modal */}
      {modal.open && modal.subject && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => !toggleMutation.isPending && setModal({ open: false, subject: null })}>
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${modal.subject.is_active ? 'bg-amber-50' : 'bg-emerald-50'}`}>
                  {modal.subject.is_active ? (
                    <PowerOff className="h-5 w-5 text-amber-600" />
                  ) : (
                    <Power className="h-5 w-5 text-emerald-600" />
                  )}
                </div>
                <h3 className="text-lg font-semibold text-slate-900">
                  {modal.subject.is_active ? 'Deactivate Subject' : 'Activate Subject'}
                </h3>
              </div>

              <div className="p-4 bg-slate-50 rounded-lg space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Subject</span>
                  <span className="font-semibold text-slate-900">{modal.subject.name}</span>
                </div>
                {modal.subject.code && (
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Code</span>
                    <span className="font-mono text-slate-700">{modal.subject.code}</span>
                  </div>
                )}
                <div className="pt-2 border-t border-slate-200 flex justify-between text-sm">
                  <span className="text-slate-500">New Status</span>
                  <span className={`font-bold ${modal.subject.is_active ? 'text-amber-600' : 'text-emerald-600'}`}>
                    {modal.subject.is_active ? 'Inactive' : 'Active'}
                  </span>
                </div>
              </div>

              <p className="text-sm text-slate-500">
                {modal.subject.is_active
                  ? `Deactivating "${modal.subject.name}" will remove it from future grade assignments. Existing data remains unchanged.`
                  : `Activating "${modal.subject.name}" will make it available for curriculum mapping and grade assignments.`}
              </p>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setModal({ open: false, subject: null })}
                  disabled={toggleMutation.isPending}
                  className="flex-1 px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleToggleConfirm}
                  disabled={toggleMutation.isPending}
                  className={`flex-1 px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors cursor-pointer ${
                    modal.subject.is_active
                      ? 'bg-amber-600 hover:bg-amber-700'
                      : 'bg-emerald-600 hover:bg-emerald-700'
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  {toggleMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin mx-auto" />
                  ) : modal.subject.is_active ? (
                    'Confirm Deactivation'
                  ) : (
                    'Confirm Activation'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Confirmation Modal */}
      {createConfirmModal.open && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => !createMutation.isPending && handleCreateCancel()}>
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-indigo-50">
                  <BookOpen className="h-5 w-5 text-indigo-600" />
                </div>
                <h3 className="text-lg font-semibold text-slate-900">Confirm Registration</h3>
              </div>

              <div className="grid grid-cols-2 gap-3 p-4 bg-slate-50 rounded-lg">
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Subject</p>
                  <p className="text-sm font-semibold text-slate-900 mt-1">{createConfirmModal.name}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Category</p>
                  <p className="text-sm font-semibold text-slate-900 mt-1">
                    {SUBJECT_CATEGORIES[createConfirmModal.category]?.label}
                  </p>
                </div>
                {createConfirmModal.code && (
                  <>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Code</p>
                      <p className="text-sm font-mono font-semibold text-slate-900 mt-1">{createConfirmModal.code}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Core</p>
                      <p className="text-sm font-semibold text-slate-900 mt-1">{createConfirmModal.isCore ? 'Yes' : 'No'}</p>
                    </div>
                  </>
                )}
              </div>

              <p className="text-sm text-slate-500">
                Register "{createConfirmModal.name}" to the subject catalog? It will be available for curriculum mapping immediately.
              </p>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={handleCreateCancel}
                  disabled={createMutation.isPending}
                  className="flex-1 px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateConfirm}
                  disabled={createMutation.isPending}
                  className="flex-1 px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {createMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin mx-auto" />
                  ) : (
                    'Confirm Registration'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}