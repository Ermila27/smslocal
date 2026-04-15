// app/(protected)/admin/academic/curriculum/grade-subjects/page.tsx
'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import {
  getGradesWithStatsAction,
  getAllSubjectsAction,
  getGradeSubjectAssignmentsAction,
  assignSubjectsToGradeAction,
  removeGradeSubjectAction,
  getAssessmentSchemesAction,
} from '@/modules/academic/actions/academic.actions';
import {
  SUBJECT_CATEGORIES,
  type SubjectCategory,
} from '@/modules/academic/validation/subject.schema';
import type { GradeWithStats, GradeSubjectWithDetails, Subject, AssessmentScheme } from '@/modules/academic/types/academic.types';
import { Button } from '@/shared/components/ui/button';
import { Card, CardContent } from '@/shared/components/ui/card';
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
  List,
  Trash2,
  Settings,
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
  const [grades, setGrades] = useState<GradeWithStats[]>([]);
  const [allSubjects, setAllSubjects] = useState<Subject[]>([]);
  const [assignments, setAssignments] = useState<Record<string, GradeSubjectWithDetails[]>>({});
  const [assessmentSchemes, setAssessmentSchemes] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);

  // Assign modal state
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedGrade, setSelectedGrade] = useState<GradeWithStats | null>(null);
  const [modalAssignments, setModalAssignments] = useState<GradeSubjectWithDetails[]>([]);
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<Set<string>>(new Set());
  const [assigning, setAssigning] = useState(false);
  const [loadingModal, setLoadingModal] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);

    try {
      const [gradesRes, subjectsRes, schemesRes] = await Promise.all([
        getGradesWithStatsAction(),
        getAllSubjectsAction(),
        getAssessmentSchemesAction(),
      ]);

      if (gradesRes.success) setGrades((gradesRes.data as GradeWithStats[]) || []);
      if (subjectsRes.success) setAllSubjects((subjectsRes.data as Subject[]) || []);
      if (schemesRes.success) setAssessmentSchemes((schemesRes.data as AssessmentScheme[]) || []);
    } catch {
      toast.error('Failed to load data');
    }

    setLoading(false);
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const getAssignmentsForGrade = (gradeId: string): GradeSubjectWithDetails[] => {
    return assignments[gradeId] || [];
  };

  const handleOpenAssign = async (grade: GradeWithStats) => {
    setSelectedGrade(grade);
    setSelectedSubjectIds(new Set());
    setModalAssignments([]);
    setLoadingModal(true);
    setShowAssignModal(true);

    // Load assignments for this grade
    const result = await getGradeSubjectAssignmentsAction(grade.id);
    if (result.success && result.data) {
      setModalAssignments(result.data as GradeSubjectWithDetails[]);
    }
    setLoadingModal(false);
  };

  const getUnassignedSubjects = (): Subject[] => {
    const assignedIds = new Set(modalAssignments.map(a => a.subject_id));
    return allSubjects.filter(s => !assignedIds.has(s.id));
  };

  const handleAssign = async () => {
    if (!selectedGrade || selectedSubjectIds.size === 0 || assessmentSchemes.length === 0) return;

    setAssigning(true);

    try {
      const result = await assignSubjectsToGradeAction({
        grade_id: selectedGrade.id,
        assignments: Array.from(selectedSubjectIds).map(subjectId => ({
          subject_id: subjectId,
          scheme_id: assessmentSchemes[0].id,
          is_optional: false,
        })),
      });

      if (result.success) {
        toast.success(result.message || 'Subjects assigned');

        // Reload assignments for this grade
        const assignmentsResult = await getGradeSubjectAssignmentsAction(selectedGrade.id);
        if (assignmentsResult.success && assignmentsResult.data) {
          setAssignments(prev => ({ ...prev, [selectedGrade.id]: assignmentsResult.data as GradeSubjectWithDetails[] }));
        }

        setShowAssignModal(false);
        setSelectedSubjectIds(new Set());
      } else {
        const errorMsg = typeof result.error === 'string' ? result.error : result.error?.message;
        toast.error(errorMsg || 'Failed to assign subjects');
      }
    } catch {
      toast.error('An unexpected error occurred');
    }

    setAssigning(false);
  };

  const handleRemove = async (assignment: GradeSubjectWithDetails) => {
    try {
      const result = await removeGradeSubjectAction(assignment.id);
      if (result.success) {
        toast.success('Subject removed');

        // Update local state
        setAssignments(prev => ({
          ...prev,
          [assignment.grade_id]: prev[assignment.grade_id]?.filter(a => a.id !== assignment.id) || []
        }));
      } else {
        const errorMsg = typeof result.error === 'string' ? result.error : result.error?.message;
        toast.error(errorMsg || 'Failed to remove');
      }
    } catch {
      toast.error('An unexpected error occurred');
    }
  };

  const toggleSubject = (id: string) => {
    setSelectedSubjectIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const unassignedSubjects = getUnassignedSubjects();
  const groupedUnassigned = unassignedSubjects.reduce((acc, subject) => {
    const cat = (subject.category || 'other') as SubjectCategory;
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(subject);
    return acc;
  }, {} as Record<SubjectCategory, Subject[]>);

  return (
    <div className="flex flex-col h-full bg-slate-50 min-h-screen font-sans text-slate-900">
      {/* Top Bar */}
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
          <Button variant="outline" size="sm" onClick={loadData} disabled={loading} className="h-8 text-xs">
            Sync
          </Button>
        </div>
      </div>

      <div className="flex-1 p-6">
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
          </div>
        ) : grades.length === 0 ? (
          <Card className="max-w-md mx-auto">
            <CardContent className="py-12 text-center">
              <GraduationCap className="h-12 w-12 mx-auto text-slate-300 mb-3" />
              <p className="text-slate-500">No grades configured.</p>
              <p className="text-sm text-slate-400 mt-1">Create grades first in the Grades page.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {grades.map((grade) => {
              const gradeAssignments = getAssignmentsForGrade(grade.id);

              return (
                <Card key={grade.id} className="overflow-hidden">
                  <div className="px-4 py-3 bg-slate-50 border-b">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold text-slate-800">{grade.level_name}</h3>
                        <p className="text-xs text-slate-500">
                          {gradeAssignments.length} subjects
                        </p>
                      </div>
                      <Button size="sm" variant="outline" onClick={() => handleOpenAssign(grade)}>
                        <Settings className="h-3 w-3 mr-1" />
                        Manage
                      </Button>
                    </div>
                  </div>

                  <div className="p-3">
                    {gradeAssignments.length === 0 ? (
                      <p className="text-sm text-slate-400 text-center py-4">No subjects linked</p>
                    ) : (
                      <div className="space-y-1">
                        {gradeAssignments.map((assignment) => {
                          const colors = CATEGORY_COLORS[(assignment.subject_category || 'other') as SubjectCategory];
                          return (
                            <div key={assignment.id} className="flex items-center justify-between p-2 bg-slate-50 rounded text-sm">
                              <div className="flex items-center gap-2">
                                <div className={`w-5 h-5 rounded flex items-center justify-center ${colors.bg}`}>
                                  <BookOpen className={`h-3 w-3 ${colors.text}`} />
                                </div>
                                <span className="truncate">{assignment.subject_name}</span>
                              </div>
                              <button
                                onClick={() => handleRemove(assignment)}
                                className="p-1 hover:bg-red-100 rounded text-red-500 shrink-0"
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

      {/* Assign Modal */}
      <Dialog open={showAssignModal} onClose={() => setShowAssignModal(false)} title="" className="max-w-2xl">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-lg flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-indigo-600" />
                Manage Subjects for {selectedGrade?.level_name}
              </h3>
              <p className="text-sm text-slate-500 mt-1">
                Select subjects to add to this grade
              </p>
            </div>
            <button onClick={() => setShowAssignModal(false)} className="p-1 rounded hover:bg-slate-100">
              <X className="h-5 w-5" />
            </button>
          </div>

          {loadingModal ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
            </div>
          ) : unassignedSubjects.length === 0 ? (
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
                            className={`w-full flex items-center gap-3 p-2 rounded transition-all text-left ${
                              isSelected ? 'bg-indigo-50 border border-indigo-200' : 'hover:bg-slate-50'
                            }`}
                          >
                            <div className={`w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 ${
                              isSelected ? 'border-indigo-500 bg-indigo-500' : 'border-slate-300'
                            }`}>
                              {isSelected && <Check className="h-3 w-3 text-white" />}
                            </div>
                            <div className={`w-6 h-6 rounded flex items-center justify-center ${colors.bg}`}>
                              <BookOpen className={`h-3 w-3 ${colors.text}`} />
                            </div>
                            <div className="flex-1">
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
              disabled={selectedSubjectIds.size === 0 || assigning || assessmentSchemes.length === 0}
              className="flex-1 bg-indigo-600 hover:bg-indigo-700"
            >
              {assigning ? (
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
