'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  getGradesWithStatsAction,
  getAllSubjectsAction,
  getGradeSubjectsByGradesAction,
  assignSubjectsToGradeAction,
  removeGradeSubjectAction,
  getAssessmentSchemesAction,
} from '@/modules/academic/actions/academic.actions';
import {
  SUBJECT_CATEGORIES,
  type SubjectCategory,
} from '@/modules/academic/validation/subject.schema';
import type { GradeWithStats, GradeSubjectWithDetails, Subject } from '@/modules/academic/types/academic.types';
import { queryKeys } from '@/shared/lib/query-keys';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { Dialog } from '@/shared/components/ui/dialog';
import {
  GraduationCap,
  CheckCircle,
  Loader2,
  Plus,
  X,
  BookOpen,
  Check,
  ChevronRight,
  LayoutGrid,
  Trash2,
  RefreshCw,
} from 'lucide-react';

const CATEGORY_COLORS: Record<SubjectCategory, { bg: string; text: string }> = {
  languages: { bg: 'bg-blue-100', text: 'text-blue-700' },
  sciences: { bg: 'bg-green-100', text: 'text-green-700' },
  mathematics: { bg: 'bg-purple-100', text: 'text-purple-700' },
  social_sciences: { bg: 'bg-amber-100', text: 'text-amber-700' },
  arts: { bg: 'bg-pink-100', text: 'text-pink-700' },
  technical: { bg: 'bg-orange-100', text: 'text-orange-700' },
  other: { bg: 'bg-gray-100', text: 'text-gray-700' },
};

export default function GradeSubjectsPage() {
  const queryClient = useQueryClient();

  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedGrade, setSelectedGrade] = useState<GradeWithStats | null>(null);
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<Set<string>>(new Set());

  const { data: grades = [], isLoading: gradesLoading, refetch: refetchGrades } = useQuery({
    queryKey: queryKeys.academic.grades,
    queryFn: getGradesWithStatsAction,
    select: (result) => {
      if (result.success && result.data) {
        return result.data as GradeWithStats[];
      }
      throw new Error('Failed to load grades');
    },
  });

  const gradeIds = useMemo(() => grades.map((g) => g.id), [grades]);

  const { data: allGradeSubjects = {}, isLoading: gradeSubjectsLoading } = useQuery({
    queryKey: queryKeys.academic.gradeSubjectsByGrades(gradeIds),
    queryFn: () => getGradeSubjectsByGradesAction(gradeIds),
    enabled: gradeIds.length > 0,
    select: (result) => {
      if (result.success && result.data) {
        return result.data as Record<string, GradeSubjectWithDetails[]>;
      }
      return {};
    },
  });

  const { data: allSubjects = [], isLoading: subjectsLoading } = useQuery({
    queryKey: ['academic', 'allSubjects'] as const,
    queryFn: getAllSubjectsAction,
    select: (result) => {
      if (result.success && result.data) {
        return result.data as Subject[];
      }
      throw new Error('Failed to load subjects');
    },
  });

  const { data: assessmentSchemes = [] } = useQuery({
    queryKey: ['academic', 'assessmentSchemes'] as const,
    queryFn: getAssessmentSchemesAction,
    select: (result) => {
      if (result.success && result.data) {
        return result.data as { id: string; name: string }[];
      }
      return [];
    },
  });

  const modalAssignments = selectedGrade ? (allGradeSubjects[selectedGrade.id] || []) : [];
  const unassignedSubjects = useMemo(() => {
    const assignedIds = new Set(modalAssignments.map((a) => a.subject_id));
    return allSubjects.filter((s) => !assignedIds.has(s.id));
  }, [modalAssignments, allSubjects]);

  const groupedUnassigned = useMemo(() => {
    return unassignedSubjects.reduce((acc, subject) => {
      const cat = (subject.category || 'other') as SubjectCategory;
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(subject);
      return acc;
    }, {} as Record<SubjectCategory, Subject[]>);
  }, [unassignedSubjects]);

  const assignMutation = useMutation({
    mutationFn: assignSubjectsToGradeAction,
    onSuccess: (result) => {
      if (result.success) {
        toast.success(result.message || 'Subjects assigned successfully');
        queryClient.invalidateQueries({ queryKey: queryKeys.academic.gradeSubjectsByGrades(gradeIds) });
        setSelectedSubjectIds(new Set());
      } else {
        toast.error(result.error?.message || 'Failed to assign subjects');
      }
    },
    onError: () => toast.error('An unexpected error occurred'),
  });

  const removeMutation = useMutation({
    mutationFn: removeGradeSubjectAction,
    onSuccess: (result) => {
      if (result.success) {
        toast.success('Subject removed');
        queryClient.invalidateQueries({ queryKey: queryKeys.academic.gradeSubjectsByGrades(gradeIds) });
      } else {
        toast.error(result.error?.message || 'Failed to remove');
      }
    },
    onError: () => toast.error('An unexpected error occurred'),
  });

  const handleOpenAssign = (grade: GradeWithStats) => {
    setSelectedGrade(grade);
    setSelectedSubjectIds(new Set());
    setShowAssignModal(true);
  };

  const toggleSubject = (id: string) => {
    setSelectedSubjectIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleAssign = () => {
    if (!selectedGrade || selectedSubjectIds.size === 0 || assessmentSchemes.length === 0) {
      toast.error('Please select at least one subject');
      return;
    }

    assignMutation.mutate({
      grade_id: selectedGrade.id,
      assignments: Array.from(selectedSubjectIds).map((subjectId) => ({
        subject_id: subjectId,
        scheme_id: assessmentSchemes[0].id,
        is_optional: false,
      })),
    });
  };

  const handleRemove = (assignment: GradeSubjectWithDetails) => {
    removeMutation.mutate(assignment.id);
  };

  const isLoading = gradesLoading || subjectsLoading || gradeSubjectsLoading;

  return (
    <div className="flex flex-col h-full bg-slate-50 min-h-screen font-sans text-slate-900">
      <div className="bg-white border-b px-6 py-3 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-slate-500 text-sm">
            <LayoutGrid className="h-4 w-4" />
            <span>Academic</span>
            <ChevronRight className="h-3 w-3" />
            <Link href="/admin/academic/curriculum" className="hover:text-slate-700">Curriculum</Link>
            <ChevronRight className="h-3 w-3" />
            <span className="text-slate-900 font-semibold">Grade Subjects</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => {
              queryClient.invalidateQueries({ queryKey: queryKeys.academic.grades });
              queryClient.invalidateQueries({ queryKey: queryKeys.academic.gradeSubjectsByGrades(gradeIds) });
              queryClient.invalidateQueries({ queryKey: ['academic', 'allSubjects'] });
            }} 
            disabled={isLoading} 
            className="h-8 text-xs"
          >
            <RefreshCw className={`mr-2 h-3 w-3 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      <div className="flex-1 p-6">
        {isLoading ? (
          <div className="flex justify-center items-center py-20">
            <Loader2 className="h-10 w-10 animate-spin text-slate-400" />
          </div>
        ) : grades.length === 0 ? (
          <Card className="max-w-md mx-auto">
            <div className="py-12 text-center">
              <GraduationCap className="h-12 w-12 mx-auto text-slate-300 mb-3" />
              <p className="text-slate-500">No grades configured.</p>
              <p className="text-sm text-slate-400 mt-1">Create grades first in Academic Structure.</p>
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {grades.map((grade) => {
              const subjects = allGradeSubjects[grade.id] || [];
              const isLoadingGrade = !allGradeSubjects[grade.id] && gradeSubjectsLoading;

              return (
                <Card key={grade.id} className="overflow-hidden">
                  <div className="px-4 py-3 bg-slate-50 border-b">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold text-slate-800">{grade.level_name}</h3>
                        <p className="text-xs text-slate-500">
                          {isLoadingGrade ? (
                            <span className="inline-flex items-center gap-1">
                              <Loader2 className="h-3 w-3 animate-spin" /> Loading...
                            </span>
                          ) : (
                            `${subjects.length} subjects`
                          )}
                        </p>
                      </div>
                      <Button size="sm" variant="outline" onClick={() => handleOpenAssign(grade)} className="h-7 text-xs">
                        <Plus className="h-3 w-3 mr-1" />
                        Manage
                      </Button>
                    </div>
                  </div>

                  <div className="p-3 min-h-[120px]">
                    {isLoadingGrade ? (
                      <div className="flex justify-center items-center h-full">
                        <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
                      </div>
                    ) : subjects.length === 0 ? (
                      <p className="text-sm text-slate-400 text-center py-6">No subjects linked</p>
                    ) : (
                      <div className="space-y-1 max-h-[200px] overflow-y-auto">
                        {subjects.map((assignment) => {
                          const colors = CATEGORY_COLORS[(assignment.subject_category || 'other') as SubjectCategory];
                          return (
                            <div key={assignment.id} className="flex items-center justify-between p-2 bg-slate-50 rounded text-sm">
                              <div className="flex items-center gap-2 min-w-0">
                                <div className={`w-5 h-5 rounded flex items-center justify-center shrink-0 ${colors.bg}`}>
                                  <BookOpen className={`h-3 w-3 ${colors.text}`} />
                                </div>
                                <span className="truncate">{assignment.subject_name}</span>
                              </div>
                              <button
                                onClick={() => handleRemove(assignment)}
                                disabled={removeMutation.isPending}
                                className="p-1 hover:bg-red-100 rounded text-red-500 shrink-0 cursor-pointer disabled:opacity-50"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <Dialog open={showAssignModal} onClose={() => setShowAssignModal(false)} title="" className="max-w-2xl">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-lg flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-indigo-600" />
                Manage Subjects for {selectedGrade?.level_name}
              </h3>
              <p className="text-sm text-slate-500 mt-1">
                Select subjects to add to this grade curriculum
              </p>
            </div>
            <button onClick={() => setShowAssignModal(false)} className="p-1 rounded hover:bg-slate-100 cursor-pointer">
              <X className="h-5 w-5" />
            </button>
          </div>

          {unassignedSubjects.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              <CheckCircle className="h-12 w-12 mx-auto text-emerald-400 mb-3" />
              <p className="font-medium">All subjects assigned!</p>
              <p className="text-sm mt-1">This grade has all available subjects.</p>
            </div>
          ) : (
            <div className="max-h-80 overflow-y-auto space-y-4">
              {(Object.keys(SUBJECT_CATEGORIES) as SubjectCategory[]).map((category) => {
                const categorySubjects = groupedUnassigned[category];
                if (!categorySubjects?.length) return null;

                const colors = CATEGORY_COLORS[category];

                return (
                  <div key={category}>
                    <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                      {SUBJECT_CATEGORIES[category].label}
                    </div>
                    <div className="space-y-1">
                      {categorySubjects.map((subject) => {
                        const isSelected = selectedSubjectIds.has(subject.id);
                        return (
                          <button
                            key={subject.id}
                            onClick={() => toggleSubject(subject.id)}
                            className={`w-full flex items-center gap-3 p-2 rounded transition-all text-left cursor-pointer ${
                              isSelected ? 'bg-indigo-50 border border-indigo-200' : 'hover:bg-slate-50'
                            }`}
                          >
                            <div className={`w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 ${
                              isSelected ? 'border-indigo-500 bg-indigo-500' : 'border-slate-300'
                            }`}>
                              {isSelected && <Check className="h-3 w-3 text-white" />}
                            </div>
                            <div className={`w-6 h-6 rounded flex items-center justify-center shrink-0 ${colors.bg}`}>
                              <BookOpen className={`h-3 w-3 ${colors.text}`} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <span className="text-sm">{subject.name}</span>
                              {subject.code && <span className="text-xs text-slate-400 ml-2">{subject.code}</span>}
                            </div>
                            {subject.is_core && (
                              <span className="text-xs px-1.5 py-0.5 bg-amber-100 text-amber-700 rounded shrink-0">Core</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {selectedSubjectIds.size > 0 && (
            <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-lg">
              <p className="text-sm text-indigo-700">
                <strong>{selectedSubjectIds.size}</strong> subject(s) selected
              </p>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <Button variant="outline" onClick={() => setShowAssignModal(false)} className="flex-1">
              Close
            </Button>
            <Button
              onClick={handleAssign}
              disabled={selectedSubjectIds.size === 0 || assignMutation.isPending || assessmentSchemes.length === 0}
              className="flex-1 bg-indigo-600 hover:bg-indigo-700"
            >
              {assignMutation.isPending ? (
                <><Loader2 className="h-4 w-4 animate-spin mr-2" />Assigning...</>
              ) : (
                <>Assign {selectedSubjectIds.size > 0 ? `(${selectedSubjectIds.size})` : ''}</>
              )}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
