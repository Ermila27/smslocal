// app/(protected)/admin/academic/structure/grades/[gradeId]/subjects/page.tsx
'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { useAcademicSystem } from '@/modules/academic/hooks/use-academic-system';
import {
  getGradeSubjectsPageDataAction,
  linkGradeSubjectAction,
  unlinkGradeSubjectAction,
  updateGradeSubjectStreamTypeAction,
} from '@/modules/academic/actions/subject.actions';
import { Button } from '@/shared/components/ui/button';
import {
  ArrowLeft, ChevronRight, BookOpen, Plus, Trash2,
  Loader2, X, Tag, AlertCircle,
  Search
} from 'lucide-react';
import type { GradeSubjectsPageData, GradeCurriculumDetail, Subject } from '@/modules/academic/types/subject.types';

// ── Helpers ────────────────────────────────────────────────────────────────────
const STREAM_LABELS: Record<string, string> = {
  natural: 'Natural Science',
  social: 'Social Science',
};

const CATEGORY_COLORS: Record<string, string> = {
  languages: 'bg-blue-50 text-blue-700 border-blue-100',
  sciences: 'bg-green-50 text-green-700 border-green-100',
  mathematics: 'bg-orange-50 text-orange-700 border-orange-100',
  social_sciences: 'bg-purple-50 text-purple-700 border-purple-100',
  arts: 'bg-pink-50 text-pink-700 border-pink-100',
  technical: 'bg-yellow-50 text-yellow-700 border-yellow-100',
  other: 'bg-slate-50 text-slate-600 border-slate-100',
};

const isStreamGrade = (levelName: string) => {
  const n = levelName.replace(/\D/g, '');
  return n === '11' || n === '12';
};

// ── Page ───────────────────────────────────────────────────────────────────────
export default function GradeSubjectsPage() {
  const params = useParams();
  const gradeId = params.gradeId as string;
  const queryClient = useQueryClient();
  const { viewingYearId } = useAcademicSystem();

  // Local UI State
  const [showAddPanel, setShowAddPanel] = useState(false);
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [selectedSchemeId, setSelectedSchemeId] = useState('');
  const [selectedStream, setSelectedStream] = useState<'natural' | 'social' | null>(null);
  const [isOptional, setIsOptional] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // ── Unified Query ─────────────────────────────────────────────────────────────
  // This is the "Industry Standard" way: Fetching everything in one go to eliminate waterfalls.
  const { data: pageData, isLoading, error } = useQuery({
    queryKey: ['gradeSubjectsPage', gradeId, viewingYearId],
    queryFn: async () => {
      if (!viewingYearId) return null;
      const res = await getGradeSubjectsPageDataAction(gradeId, viewingYearId);
      if (!res.success) throw new Error(res.error?.message || 'Failed to load curriculum data');
      return res.data as GradeSubjectsPageData;
    },
    enabled: !!viewingYearId,
    staleTime: 5 * 60 * 1000,
  });

  // ── Mutations ─────────────────────────────────────────────────────────────────
  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['gradeSubjectsPage', gradeId, viewingYearId] });
  };

  const linkMutation = useMutation({
    mutationFn: () => {
      if (!viewingYearId) throw new Error("No academic year selected");
      return linkGradeSubjectAction({
        grade_id: gradeId,
        subject_id: selectedSubjectId,
        academic_year_id: viewingYearId,
        scheme_id: selectedSchemeId || undefined,
        is_optional: isOptional,
        stream_type: selectedStream,
      });
    },
    onSuccess: (res) => {
      if (res.success) {
        toast.success('Subject added to curriculum');
        setShowAddPanel(false);
        setSelectedSubjectId('');
        invalidate();
      } else {
        toast.error(res.error?.message || 'Failed to assign subject');
      }
    },
  });

  const unlinkMutation = useMutation({
    mutationFn: (subjectId: string) => {
      if (!viewingYearId) throw new Error("No academic year selected");
      return unlinkGradeSubjectAction(gradeId, subjectId, viewingYearId);
    },
    onSuccess: (res) => {
      if (res.success) {
        toast.success('Subject removed');
        invalidate();
      } else {
        toast.error(res.error?.message || 'Failed to remove subject');
      }
    },
  });

  // OPTIMISTIC MUTATION: This makes the stream toggles feel instant
  const streamMutation = useMutation({
    mutationFn: ({ subjectId, stream }: { subjectId: string; stream: 'natural' | 'social' | null }) => {
        if (!viewingYearId) throw new Error("No academic year selected");
        return updateGradeSubjectStreamTypeAction(gradeId, subjectId, viewingYearId, stream);
    },
    onMutate: async ({ subjectId, stream }) => {
      await queryClient.cancelQueries({ queryKey: ['gradeSubjectsPage', gradeId, viewingYearId] });
      const previousData = queryClient.getQueryData(['gradeSubjectsPage', gradeId, viewingYearId]);

      // Optimistically update the cache
      queryClient.setQueryData(['gradeSubjectsPage', gradeId, viewingYearId], (old: any) => {
        if (!old) return old;
        return {
          ...old,
          assigned: old.assigned.map((s: GradeCurriculumDetail) => 
            s.subject_id === subjectId ? { ...s, stream_type: stream } : s
          )
        };
      });

      return { previousData };
    },
    onError: (err, variables, context) => {
      if (context?.previousData) {
        queryClient.setQueryData(['gradeSubjectsPage', gradeId, viewingYearId], context.previousData);
      }
      toast.error('Failed to update stream');
    },
    onSettled: () => {
      invalidate();
    }
  });

  // ── Derived State ─────────────────────────────────────────────────────────────
  const isStream = useMemo(() => pageData ? isStreamGrade(pageData.grade.level_name) : false, [pageData]);
  
  const filteredAssigned = useMemo(() => {
    if (!pageData) return [];
    return pageData.assigned.filter(s => 
      s.subject_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.subject_code?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [pageData, searchQuery]);

  const coreSubjects = filteredAssigned.filter(s => !s.is_optional);
  const optionalSubjects = filteredAssigned.filter(s => s.is_optional);

  // ── Loading & Error States ────────────────────────────────────────────────────
  if (isLoading) {
    return <PageSkeleton />;
  }

  if (error || !pageData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 p-6">
        <AlertCircle className="h-12 w-12 text-red-500 mb-4" />
        <h2 className="text-xl font-bold text-slate-900">Failed to load curriculum</h2>
        <p className="text-slate-500 mb-6">{error?.message || 'Please check your connection.'}</p>
        <Button onClick={() => invalidate()}>Retry Loading</Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-slate-50/50 font-sans text-slate-900">
      {/* ── Top Navigation Bar ── */}
      <div className="bg-white/80 backdrop-blur-md border-b px-6 py-3 flex items-center justify-between sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" asChild className="h-9 w-9 p-0 hover:bg-slate-100 rounded-full">
            <Link href={`/admin/academic/structure/grades/${gradeId}`}>
              <ArrowLeft className="h-5 w-5 text-slate-600" />
            </Link>
          </Button>
          <div className="flex flex-col">
            <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider font-bold text-slate-400">
              <Link href="/admin/academic/structure/grades" className="hover:text-indigo-600 transition-colors">Grades</Link>
              <ChevronRight className="h-3 w-3" />
              <span className="text-slate-600">{pageData.grade.level_name}</span>
            </div>
            <h1 className="text-sm font-black text-slate-900">Curriculum Management</h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative hidden md:block">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Filter subjects..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-9 pl-9 pr-4 rounded-full border bg-slate-50 text-sm w-48 focus:w-64 transition-all focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none"
            />
          </div>
          <Button
            size="sm"
            onClick={() => setShowAddPanel(true)}
            className="h-9 bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm shadow-indigo-200 gap-2 rounded-full px-5"
          >
            <Plus className="h-4 w-4" />
            Assign Subject
          </Button>
        </div>
      </div>

      <div className="flex-1 p-6 max-w-6xl mx-auto w-full space-y-6">
        
        {/* ── Add Subject Slide-over / Panel ── */}
        {showAddPanel && (
          <div className="bg-white border-2 border-indigo-100 rounded-2xl shadow-xl shadow-indigo-100/50 p-6 animate-in slide-in-from-top duration-300">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600">
                  <Plus className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="font-black text-slate-900 leading-tight">Assign New Subject</h2>
                  <p className="text-xs text-slate-500">Adding to {pageData.grade.level_name} Curriculum</p>
                </div>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setShowAddPanel(false)} className="rounded-full h-8 w-8 p-0">
                <X className="h-5 w-5" />
              </Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Subject picker */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Select Subject</label>
                  <select
                    value={selectedSubjectId}
                    onChange={(e) => setSelectedSubjectId(e.target.value)}
                    className="w-full h-11 px-4 border-2 border-slate-100 rounded-xl text-sm bg-slate-50 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50 outline-none transition-all appearance-none"
                  >
                    <option value="">— Choose a subject —</option>
                    {pageData.available.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} {s.code ? `[${s.code}]` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Scheme picker */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Assessment Scheme</label>
                  <select
                    value={selectedSchemeId}
                    onChange={(e) => setSelectedSchemeId(e.target.value)}
                    className="w-full h-11 px-4 border-2 border-slate-100 rounded-xl text-sm bg-slate-50 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50 outline-none transition-all"
                  >
                    <option value="">— Use System Default —</option>
                    {pageData.schemes.map((sc) => (
                      <option key={sc.id} value={sc.id}>{sc.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="bg-slate-50 rounded-xl p-4 flex flex-col justify-center space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-600">Optional Subject</span>
                  <input
                    type="checkbox"
                    checked={isOptional}
                    onChange={(e) => setIsOptional(e.target.checked)}
                    className="w-5 h-5 accent-indigo-600 rounded-md cursor-pointer"
                  />
                </div>

                {isStream && (
                  <div className="space-y-2">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Stream Assignment</span>
                    <div className="flex gap-2">
                      {(['all', 'natural', 'social'] as const).map((opt) => (
                        <button
                          key={opt}
                          onClick={() => setSelectedStream(opt === 'all' ? null : opt)}
                          className={`flex-1 py-2 rounded-lg text-[10px] font-bold uppercase tracking-tight border-2 transition-all ${
                            (opt === 'all' ? selectedStream === null : selectedStream === opt)
                              ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-100'
                              : 'bg-white text-slate-500 border-slate-200 hover:border-indigo-200'
                          }`}
                        >
                          {opt === 'all' ? 'Common' : opt}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-slate-100">
              <Button variant="ghost" onClick={() => setShowAddPanel(false)} className="rounded-xl font-bold text-slate-500">Discard</Button>
              <Button
                disabled={!selectedSubjectId || linkMutation.isPending}
                onClick={() => linkMutation.mutate()}
                className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl px-8 font-bold shadow-lg shadow-indigo-100 disabled:opacity-50"
              >
                {linkMutation.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Confirm Assignment'}
              </Button>
            </div>
          </div>
        )}

        {/* ── Main Dashboard Content ── */}
        {pageData.assigned.length === 0 ? (
          <EmptyState onAdd={() => setShowAddPanel(true)} />
        ) : (
          <div className="space-y-10">
            <CurriculumTable 
              title="Core Curriculum" 
              icon={<BookOpen className="h-4 w-4" />}
              rows={coreSubjects} 
              isStream={isStream}
              onUnlink={(id) => unlinkMutation.mutate(id)}
              onStreamChange={(id, st) => streamMutation.mutate({ subjectId: id, stream: st })}
              isPending={unlinkMutation.isPending || streamMutation.isPending}
            />

            {optionalSubjects.length > 0 && (
              <CurriculumTable 
                title="Optional Electives" 
                icon={<Tag className="h-4 w-4" />}
                rows={optionalSubjects} 
                isStream={isStream}
                onUnlink={(id) => unlinkMutation.mutate(id)}
                onStreamChange={(id, st) => streamMutation.mutate({ subjectId: id, stream: st })}
                isPending={unlinkMutation.isPending || streamMutation.isPending}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────────

interface CurriculumTableProps {
  title: string;
  icon: React.ReactNode;
  rows: GradeCurriculumDetail[];
  isStream: boolean;
  onUnlink: (id: string) => void;
  onStreamChange: (subjectId: string, stream: 'natural' | 'social' | null) => void;
  isPending: boolean;
}

function CurriculumTable({ title, icon, rows, isStream, onUnlink, onStreamChange, isPending }: CurriculumTableProps) {
  if (rows.length === 0) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between px-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-white border shadow-sm flex items-center justify-center text-slate-500">
            {icon}
          </div>
          <h2 className="font-black text-slate-800 text-lg">{title}</h2>
        </div>
        <span className="text-[10px] font-black text-slate-400 bg-slate-100 px-2 py-1 rounded-full uppercase tracking-widest">
          {rows.length} Subjects
        </span>
      </div>

      <div className="bg-white border rounded-2xl shadow-sm overflow-hidden border-slate-200/60">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/50 border-b border-slate-100">
              <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Subject Information</th>
              <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Classification</th>
              <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Assessment Schema</th>
              {isStream && <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Stream Context</th>}
              <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row: GradeCurriculumDetail) => (
              <tr key={row.id} className="group hover:bg-slate-50/40 transition-colors">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center border text-sm font-bold shadow-sm ${row.is_core ? 'bg-indigo-50 border-indigo-100 text-indigo-600' : 'bg-slate-50 border-slate-100 text-slate-400'}`}>
                      {row.subject_name.charAt(0)}
                    </div>
                    <div>
                      <div className="font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">{row.subject_name}</div>
                      <div className="text-[10px] font-mono text-slate-400 uppercase tracking-tighter">{row.subject_code || 'No Code'}</div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-tight border ${CATEGORY_COLORS[row.subject_category] || CATEGORY_COLORS.other}`}>
                    {row.subject_category.replace('_', ' ')}
                  </span>
                </td>
                <td className="px-6 py-4">
                   <div className="flex items-center gap-2">
                     <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                     <span className="text-sm font-medium text-slate-600">{row.scheme_name || 'Standard Scheme'}</span>
                   </div>
                </td>
                {isStream && (
                  <td className="px-6 py-4">
                    <div className="flex bg-slate-100 p-0.5 rounded-lg w-fit">
                        {(['all', 'natural', 'social'] as const).map(opt => {
                            const isActive = opt === 'all' ? row.stream_type === null : row.stream_type === opt;
                            return (
                                <button
                                    key={opt}
                                    onClick={() => onStreamChange(row.subject_id, opt === 'all' ? null : opt)}
                                    className={`px-3 py-1 rounded-md text-[9px] font-black uppercase tracking-tighter transition-all ${
                                        isActive 
                                        ? 'bg-white text-indigo-600 shadow-sm' 
                                        : 'text-slate-400 hover:text-slate-600'
                                    }`}
                                >
                                    {opt === 'all' ? 'Com' : opt === 'natural' ? 'Nat' : 'Soc'}
                                </button>
                            )
                        })}
                    </div>
                  </td>
                )}
                <td className="px-6 py-4 text-right">
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => onUnlink(row.subject_id)}
                    className="opacity-0 group-hover:opacity-100 h-8 text-red-500 hover:text-red-600 hover:bg-red-50 rounded-lg font-bold text-xs"
                  >
                    <Trash2 className="h-3.5 w-3.5 mr-1" />
                    Unlink
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="bg-white border-2 border-dashed border-slate-200 rounded-3xl flex flex-col items-center justify-center py-24 text-center">
        <div className="w-20 h-20 rounded-3xl bg-slate-50 flex items-center justify-center text-slate-300 mb-6">
            <BookOpen className="h-10 w-10" />
        </div>
        <h3 className="text-xl font-black text-slate-900 mb-2">Curriculum is empty</h3>
        <p className="text-slate-500 max-w-xs mx-auto mb-8 text-sm">
            This grade doesn't have any subjects assigned yet. Start building the academic framework.
        </p>
        <Button onClick={onAdd} className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-full px-8 font-bold">
            Initialize Curriculum
        </Button>
    </div>
  )
}

function PageSkeleton() {
    return (
        <div className="flex flex-col min-h-screen bg-slate-50">
            <div className="h-14 bg-white border-b" />
            <div className="p-6 space-y-8 max-w-6xl mx-auto w-full">
                <div className="h-24 bg-white border rounded-2xl animate-pulse" />
                <div className="space-y-4">
                    <div className="h-8 w-48 bg-slate-200 rounded animate-pulse" />
                    <div className="h-64 bg-white border rounded-2xl animate-pulse" />
                </div>
            </div>
        </div>
    )
}
