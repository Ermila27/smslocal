'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import {
  getGradeSubjectsPageDataAction,
  linkGradeSubjectAction,
  unlinkGradeSubjectAction,
  updateGradeSubjectStreamTypeAction,
} from '@/modules/academic/actions/subject.actions';
import { queryKeys } from '@/lib/query-keys';
import { withYear } from '@/lib/url';
import { Button } from '@/shared/components/ui/button';
import { Plus, Loader2, Trash2, Search } from 'lucide-react';
import type { GradeSubjectsPageData, GradeCurriculumDetail } from '@/modules/academic/types/subject.types';

const CATEGORY_COLORS: Record<string, string> = {
  languages: 'bg-blue-50 text-blue-700 border-blue-100',
  sciences: 'bg-emerald-50 text-emerald-700 border-emerald-100',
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

interface Props {
  gradeId: string;
  yearId: string;
  initialData: GradeSubjectsPageData;
}

export function GradeSubjectsView({ gradeId, yearId, initialData }: Props) {
  const queryClient = useQueryClient();

  const [showAddPanel, setShowAddPanel] = useState(false);
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [selectedSchemeId, setSelectedSchemeId] = useState('');
  const [selectedStream, setSelectedStream] = useState<'natural' | 'social' | null>(null);
  const [isOptional, setIsOptional] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const resetForm = () => {
    setSelectedSubjectId('');
    setSelectedSchemeId('');
    setSelectedStream(null);
    setIsOptional(false);
  };

  const { data: pageData } = useQuery({
    queryKey: queryKeys.academic.gradeSubjects(gradeId, yearId),
    queryFn: async () => {
      if (!yearId) return null;
      const res = await getGradeSubjectsPageDataAction(gradeId, yearId);
      if (!res.success) throw new Error(res.error?.message || 'Failed to load curriculum data');
      return res.data as GradeSubjectsPageData;
    },
    initialData: initialData,
    enabled: !!yearId,
    staleTime: 5 * 60 * 1000,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.academic.gradeSubjects(gradeId, yearId) });
  };

  const linkMutation = useMutation({
    mutationFn: () => {
      if (!yearId) throw new Error("No academic year selected");
      return linkGradeSubjectAction({
        grade_id: gradeId,
        subject_id: selectedSubjectId,
        academic_year_id: yearId,
        scheme_id: selectedSchemeId || undefined,
        is_optional: isOptional,
        stream_type: selectedStream,
      });
    },
    onSuccess: (res) => {
      if (res.success) {
        toast.success('Subject added');
        setShowAddPanel(false);
        resetForm();
        invalidate();
      } else {
        toast.error(res.error?.message || 'Failed to assign subject');
      }
    },
  });

  const unlinkMutation = useMutation({
    mutationFn: (subjectId: string) => {
      if (!yearId) throw new Error("No academic year selected");
      return unlinkGradeSubjectAction(gradeId, subjectId, yearId);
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

  const streamMutation = useMutation({
    mutationFn: ({ subjectId, stream }: { subjectId: string; stream: 'natural' | 'social' | null }) => {
        if (!yearId) throw new Error("No academic year selected");
        return updateGradeSubjectStreamTypeAction(gradeId, subjectId, yearId, stream);
    },
    onSuccess: (res) => {
      if (res.success) {
        invalidate();
      } else {
        toast.error(res.error?.message || 'Failed to update stream');
      }
    },
  });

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

  if (!pageData) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <p className="text-sm text-slate-500 mb-3">Failed to load curriculum data.</p>
        <Button variant="outline" size="sm" onClick={() => invalidate()}>Retry</Button>
      </div>
    );
  }

  return (
    <div className="bg-slate-50">
      <div className="border-b border-slate-200 bg-white px-6 py-2 text-xs text-slate-500">
        <Link href={withYear('/admin/operations', yearId)} className="hover:text-slate-700">Operations</Link>
        <span className="mx-1.5">/</span>
        <Link href={withYear(`/admin/operations/grades/${gradeId}`, yearId)} className="hover:text-slate-700">{pageData.grade.level_name}</Link>
        <span className="mx-1.5">/</span>
        <span className="text-slate-800 font-medium">Subjects</span>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-6 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1">
            <h1 className="text-sm font-semibold text-slate-900">Curriculum Management</h1>
            <div className="relative flex-1 max-w-xs">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Filter..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-8 pl-8 pr-3 border border-slate-200 rounded text-xs bg-white focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400 outline-none"
              />
            </div>
          </div>
          <Button
            size="sm"
            onClick={() => setShowAddPanel(true)}
            className="h-8 bg-indigo-600 hover:bg-indigo-700 text-white gap-1.5 px-4 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            Assign
          </Button>
        </div>

        {showAddPanel && (
          <div className="border border-slate-200 rounded-lg bg-white p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">Assign Subject</h2>
              <button
                onClick={() => { setShowAddPanel(false); resetForm(); }}
                className="text-xs text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-600">Subject</label>
                <select
                  value={selectedSubjectId}
                  onChange={(e) => setSelectedSubjectId(e.target.value)}
                  className="w-full h-9 px-3 border border-slate-200 rounded text-sm bg-white focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400 outline-none"
                >
                  <option value="">Select...</option>
                  {pageData.available.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}{s.code ? ` [${s.code}]` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-600">Scheme</label>
                <select
                  value={selectedSchemeId}
                  onChange={(e) => setSelectedSchemeId(e.target.value)}
                  className="w-full h-9 px-3 border border-slate-200 rounded text-sm bg-white focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400 outline-none"
                >
                  <option value="">Default</option>
                  {pageData.schemes.map((sc) => (
                    <option key={sc.id} value={sc.id}>{sc.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-600">Optional</label>
                <div className="flex items-center h-9">
                  <input
                    type="checkbox"
                    checked={isOptional}
                    onChange={(e) => setIsOptional(e.target.checked)}
                    className="h-4 w-4 accent-indigo-600 rounded cursor-pointer"
                  />
                  <span className="ml-2 text-xs text-slate-500">Optional subject</span>
                </div>
              </div>

              {isStream && (
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-slate-600">Stream</label>
                  <div className="flex h-9 border border-slate-200 rounded overflow-hidden">
                    {(['all', 'natural', 'social'] as const).map((opt) => (
                      <button
                        key={opt}
                        onClick={() => setSelectedStream(opt === 'all' ? null : opt)}
                        className={`flex-1 text-xs font-medium transition-colors cursor-pointer ${
                          (opt === 'all' ? selectedStream === null : selectedStream === opt)
                            ? 'bg-indigo-600 text-white'
                            : 'bg-white text-slate-500 hover:bg-slate-50'
                        }`}
                      >
                        {opt === 'all' ? 'Common' : opt}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                size="sm"
                disabled={!selectedSubjectId || linkMutation.isPending}
                onClick={() => linkMutation.mutate()}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 text-xs disabled:opacity-50"
              >
                {linkMutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Confirm'}
              </Button>
            </div>
          </div>
        )}

        {pageData.assigned.length === 0 ? (
          <div className="border border-slate-200 rounded-lg bg-white py-12 text-center">
            <p className="text-sm text-slate-500 mb-4">No subjects assigned to this grade.</p>
            <Button
              size="sm"
              onClick={() => setShowAddPanel(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 text-xs"
            >
              Assign First Subject
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            <SubjectTable
              title="Core"
              rows={coreSubjects}
              isStream={isStream}
              onUnlink={(id: string) => unlinkMutation.mutate(id)}
                onStreamChange={(id: string, st: 'natural' | 'social' | null) => streamMutation.mutate({ subjectId: id, stream: st })}
            />

            {optionalSubjects.length > 0 && (
              <SubjectTable
                title="Electives"
                rows={optionalSubjects}
                isStream={isStream}
                onUnlink={(id: string) => unlinkMutation.mutate(id)}
              onStreamChange={(id: string, st: 'natural' | 'social' | null) => streamMutation.mutate({ subjectId: id, stream: st })}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function SubjectTable({
  title, rows, isStream, onUnlink, onStreamChange,
}: {
  title: string;
  rows: GradeCurriculumDetail[];
  isStream: boolean;
  onUnlink: (id: string) => void;
  onStreamChange: (id: string, stream: 'natural' | 'social' | null) => void;
}) {
  if (rows.length === 0) return null;

  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{title}</h2>
        <span className="text-[11px] text-slate-400">({rows.length})</span>
      </div>

      <div className="border border-slate-200 rounded-lg overflow-hidden bg-white">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="px-4 py-2.5 text-[11px] font-medium text-slate-500">Subject</th>
              <th className="px-4 py-2.5 text-[11px] font-medium text-slate-500">Category</th>
              <th className="px-4 py-2.5 text-[11px] font-medium text-slate-500">Scheme</th>
              {isStream && <th className="px-4 py-2.5 text-[11px] font-medium text-slate-500">Stream</th>}
              <th className="px-4 py-2.5 text-[11px] font-medium text-slate-500 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => (
              <tr key={row.id} className="hover:bg-slate-50 transition-colors">
                <td className="px-4 py-3">
                  <div className="font-medium text-sm text-slate-900">{row.subject_name}</div>
                  {row.subject_code && (
                    <div className="text-[11px] text-slate-400 font-mono">{row.subject_code}</div>
                  )}
                </td>
                <td className="px-4 py-3">
                  <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-medium border ${CATEGORY_COLORS[row.subject_category] || CATEGORY_COLORS.other}`}>
                    {row.subject_category.replace(/_/g, ' ')}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm text-slate-600">{row.scheme_name || 'Standard'}</td>
                {isStream && (
                  <td className="px-4 py-3">
                    <div className="flex border border-slate-200 rounded overflow-hidden w-fit">
                      {(['all', 'natural', 'social'] as const).map(opt => {
                        const isActive = opt === 'all' ? row.stream_type === null : row.stream_type === opt;
                        return (
                          <button
                            key={opt}
                            onClick={() => onStreamChange(row.subject_id, opt === 'all' ? null : opt)}
                            className={`px-2.5 py-1 text-[10px] font-medium transition-colors cursor-pointer ${
                              isActive
                                ? 'bg-indigo-600 text-white'
                                : 'bg-white text-slate-500 hover:bg-slate-50'
                            }`}
                          >
                            {opt === 'all' ? 'Common' : opt === 'natural' ? 'Natural' : 'Social'}
                          </button>
                        );
                      })}
                    </div>
                  </td>
                )}
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => onUnlink(row.subject_id)}
                    className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-red-600 transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
