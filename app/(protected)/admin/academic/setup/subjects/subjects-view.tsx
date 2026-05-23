'use client';

import React, { useState, useMemo } from 'react';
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
  BookOpen, Loader2, Search, ArrowUpDown, RefreshCw, AlertCircle
} from 'lucide-react';

export function SubjectsView() {
  const queryClient = useQueryClient();
  const [newSubject, setNewSubject] = useState({ name: '', code: '', category: 'other' as SubjectCategory, isCore: false });
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<SubjectCategory | 'all'>('all');

  const { data: subjects = [], isLoading, isError, refetch } = useQuery({
    queryKey: queryKeys.academic.subjects,
    queryFn: getAllSubjectsAction,
    select: (result) => (result.success && result.data ? (result.data as Subject[]) : []),
  });

  const filteredSubjects = useMemo(() => {
    return subjects.filter(s => {
      const matchesSearch = s.name.toLowerCase().includes(searchTerm.toLowerCase()) || s.code?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = selectedCategory === 'all' || s.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [subjects, searchTerm, selectedCategory]);

  const hasNoSubjects = !isLoading && !isError && subjects.length === 0 && searchTerm === '' && selectedCategory === 'all';
  const isFilteredEmpty = !isLoading && !isError && filteredSubjects.length === 0 && (searchTerm !== '' || selectedCategory !== 'all' || subjects.length > 0);

  const createMutation = useMutation({
    mutationFn: createSubjectAction,
    onSuccess: (res) => {
      if (res.success) {
        toast.success('Subject registered successfully');
        setNewSubject({ name: '', code: '', category: 'other', isCore: false });
        queryClient.invalidateQueries({ queryKey: queryKeys.academic.subjects });
      } else {
        toast.error(res.error?.message || 'Failed to create subject');
      }
    },
  });

  const toggleMutation = useMutation({
    mutationFn: toggleSubjectStatusAction,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.academic.subjects }),
    onError: () => toast.error('Failed to update subject status'),
  });

  const skeletonRow = (
    <div className="grid grid-cols-12 px-4 py-3 gap-2">
      <div className="col-span-5 h-4 bg-slate-200 rounded animate-pulse" />
      <div className="col-span-2 h-4 bg-slate-200 rounded animate-pulse" />
      <div className="col-span-2 h-4 bg-slate-200 rounded animate-pulse" />
      <div className="col-span-2 h-4 bg-slate-200 rounded animate-pulse" />
      <div className="col-span-1 h-4 bg-slate-200 rounded animate-pulse" />
    </div>
  );

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white shadow-sm">
            <BookOpen className="h-4 w-4 text-slate-600" />
          </div>
          <div>
            <h1 className="text-sm font-semibold text-slate-900">Subject Registry</h1>
            <p className="text-xs text-slate-500 font-normal">Manage institutional curriculum and academic codes.</p>
          </div>
        </div>
        <button 
          onClick={() => refetch()}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 justify-center rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50 transition-colors cursor-pointer"
        >
          <RefreshCw className={`h-3 w-3 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {isError && (
        <div className="mb-6 flex items-start gap-3 bg-red-50 border border-red-200 rounded-lg p-4">
          <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-semibold text-red-800">Failed to load subjects</p>
            <p className="text-xs text-red-600 mt-0.5">Please try refreshing the page.</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Form */}
        <aside className="lg:col-span-3 space-y-6">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-4">Register New</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1.5 text-slate-700">Subject Name</label>
                <Input 
                  value={newSubject.name}
                  onChange={e => setNewSubject({...newSubject, name: e.target.value})}
                  placeholder="e.g. Advanced Physics" 
                  className="h-8 text-sm border-slate-200 focus:ring-1 focus:ring-slate-950" 
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1.5 text-slate-700">Short Code</label>
                <Input 
                  value={newSubject.code}
                  onChange={e => setNewSubject({...newSubject, code: e.target.value.toUpperCase()})}
                  placeholder="PHY-101" 
                  className="h-8 text-sm font-mono border-slate-200" 
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1.5 text-slate-700">Classification</label>
                <select 
                  value={newSubject.category}
                  onChange={e => setNewSubject({...newSubject, category: e.target.value as SubjectCategory})}
                  className="w-full h-8 px-2 rounded-md border border-slate-200 bg-white text-xs focus:ring-1 focus:ring-slate-950"
                >
                  {Object.entries(SUBJECT_CATEGORIES).map(([val, {label}]) => (
                    <option key={val} value={val}>{label}</option>
                  ))}
                </select>
              </div>
              <label className="flex items-center gap-2 cursor-pointer group">
                <input 
                  type="checkbox" 
                  checked={newSubject.isCore}
                  onChange={e => setNewSubject({...newSubject, isCore: e.target.checked})}
                  className="rounded border-slate-300 text-slate-900 focus:ring-slate-900" 
                />
                <span className="text-xs text-slate-600 group-hover:text-slate-900 transition-colors font-medium">Core Curriculum Subject</span>
              </label>
              <button 
                onClick={() => createMutation.mutate({ ...newSubject, is_core: newSubject.isCore })}
                disabled={!newSubject.name || createMutation.isPending}
                className="w-full h-9 rounded-md bg-slate-900 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50 transition-all shadow-sm cursor-pointer"
              >
                {createMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mx-auto" /> : 'Register Subject'}
              </button>
            </div>
          </div>
        </aside>

        {/* Right Column: List */}
        <section className="lg:col-span-9">
          <div className="rounded-lg border border-slate-200 bg-white shadow-sm overflow-hidden">
            {/* Table Controls */}
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/30 px-4 py-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input 
                  type="text"
                  placeholder="Filter subjects..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="w-full bg-white pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-slate-400"
                />
              </div>
              <div className="flex items-center gap-2">
                <select 
                  value={selectedCategory}
                  onChange={e => setSelectedCategory(e.target.value as SubjectCategory | 'all')}
                  className="h-8 pl-2 pr-8 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-600 hover:border-slate-300 transition-colors"
                >
                  <option value="all">All Categories</option>
                  {Object.entries(SUBJECT_CATEGORIES).map(([val, {label}]) => (
                    <option key={val} value={val}>{label}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Table Header */}
            <div className="grid grid-cols-12 px-4 py-2 bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <div className="col-span-5 flex items-center gap-1">Subject <ArrowUpDown className="h-3 w-3" /></div>
              <div className="col-span-2">Code</div>
              <div className="col-span-2">Category</div>
              <div className="col-span-2">Status</div>
              <div className="col-span-1 text-right">Actions</div>
            </div>

            {/* Table Body */}
            <div className="divide-y divide-slate-100">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => <div key={i}>{skeletonRow}</div>)
              ) : hasNoSubjects ? (
                <div className="py-20 text-center">
                  <p className="text-sm font-semibold text-slate-900">No subjects registered</p>
                  <p className="text-xs text-slate-400 mt-1">Use the form on the left to add your first subject.</p>
                </div>
              ) : isFilteredEmpty ? (
                <div className="py-20 text-center">
                  <p className="text-sm text-slate-400">No subjects match your current filters.</p>
                </div>
              ) : (
                filteredSubjects.map(s => (
                  <div key={s.id} className="grid grid-cols-12 px-4 py-3 text-sm items-center hover:bg-slate-50/50 transition-colors group">
                    <div className="col-span-5 flex items-center gap-2">
                      <span className={`font-medium ${s.is_active ? 'text-slate-900' : 'text-slate-400 line-through'}`}>
                        {s.name}
                      </span>
                      {s.is_core && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded border border-slate-200 bg-slate-100 text-slate-600 font-medium">Core</span>
                      )}
                    </div>
                    <div className="col-span-2 font-mono text-[11px] text-slate-500">{s.code || '—'}</div>
                    <div className="col-span-2">
                      <span className="capitalize text-xs text-slate-600">
                        {s.category?.replace('_', ' ')}
                      </span>
                    </div>
                    <div className="col-span-2">
                      <div className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium border ${
                        s.is_active ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-slate-100 text-slate-500 border-slate-200'
                      }`}>
                        <div className={`h-1 w-1 rounded-full ${s.is_active ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                        {s.is_active ? 'Active' : 'Archived'}
                      </div>
                    </div>
                    <div className="col-span-1 text-right">
                      <button 
                        onClick={() => toggleMutation.mutate(s.id)}
                        title={s.is_active ? 'Archive subject' : 'Activate subject'}
                        className={`p-1.5 rounded-md border transition-all text-xs font-medium ${
                          s.is_active 
                            ? 'border-transparent text-slate-300 hover:border-slate-200 hover:text-slate-600' 
                            : 'border-slate-200 text-slate-600 bg-white hover:bg-slate-50'
                        } opacity-0 group-hover:opacity-100`}
                      >
                        {s.is_active ? 'Archive' : 'Activate'}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
            
            {/* Footer / Count */}
            {!isLoading && (
              <div className="px-4 py-3 bg-slate-50/30 border-t border-slate-100 text-[11px] text-slate-500">
                Showing {filteredSubjects.length} of {subjects.length} subjects
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}