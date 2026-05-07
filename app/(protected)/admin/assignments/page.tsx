'use client';

import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  getAllAcademicYearsAction,
  getGradesWithStatsAction,
  getTermsByAcademicYearAction,
  getSectionsByGradeAction,
} from '@/modules/academic/actions/academic.actions';
import {
  getGradeSubjectAssignmentsAction,
} from '@/modules/academic/actions/subject.actions';
import {
  createAssignmentAction,
  deactivateAssignmentAction,
  activateAssignmentAction,
  getAssignmentsBySectionsAndTermAction,
  reassignTeacherAction,
} from '@/modules/assignments/actions/assignment.actions';
import { getStaffPaginatedAction } from '@/modules/staff/actions/staff.actions';
import { queryKeys } from '@/lib/query-keys';
import type { AssignmentWithJoins } from '@/modules/assignments/repository/assignment.repository.interface';
import { Button } from '@/shared/components/ui/button';
import { Dialog } from '@/shared/components/ui/dialog';
import {
  Users,
  Loader2,
  RefreshCw,
  ChevronRight,
  LayoutGrid,
  UserCheck,
  UserX,
  Filter,
  GraduationCap,
  CheckCircle,
  X,
  ChevronDown,
  ChevronUp,
  UserCog,
} from 'lucide-react';

interface Grade {
  id: string;
  level_name: string;
  is_active: boolean | null;
}

interface Term {
  id: string;
  term_number: number;
  status: string;
}

interface Section {
  id: string;
  label: string;
  grade_id: string;
}

interface GradeSubject {
  id: string;
  subject_name: string;
  subject_code: string;
  subject_category: string;
  grade_name: string;
}

interface Staff {
  id: string;
  first_name: string;
  middle_name: string;
  last_name: string;
}

interface Assignment {
  id: string;
  staff_id: string | null;
  grade_subject_id: string;
  section_id: string;
  term_id: string;
  is_active: boolean | null;
  subject_name?: string;
  subject_code?: string;
  subject_category?: string;
  staff_name?: string;
}

export default function AssignmentsPage() {
  const queryClient = useQueryClient();

  const [selectedGradeId, setSelectedGradeId] = useState<string | null>(null);
  const [selectedTermId, setSelectedTermId] = useState<string | null>(null);
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());

  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignForm, setAssignForm] = useState({
    section_id: '',
    subject_id: '',
    teacher_id: '',
  });

  const { data: years = [], isLoading: yearsLoading } = useQuery({
    queryKey: queryKeys.academic.years,
    queryFn: getAllAcademicYearsAction,
    select: (result) => {
      if (result.success && result.data) {
        return result.data as { id: string; label: string; is_current: boolean }[];
      }
      throw new Error('Failed to load years');
    },
  });

  const currentYear = years.find((y) => y.is_current);

  const { data: grades = [], isLoading: gradesLoading } = useQuery({
    queryKey: queryKeys.academic.grades(),
    queryFn: getGradesWithStatsAction,
    select: (result) => {
      if (result.success && result.data) {
        return result.data as Grade[];
      }
      throw new Error('Failed to load grades');
    },
  });

  const { data: terms = [], isLoading: termsLoading } = useQuery({
    queryKey: queryKeys.academic.terms(currentYear?.id || ''),
    queryFn: () => getTermsByAcademicYearAction(currentYear?.id || ''),
    enabled: !!currentYear?.id,
    select: (result) => {
      if (result.success && result.data) {
        return (result.data as Term[]).filter((t) => t.status !== 'closed');
      }
      return [];
    },
  });

  const selectedGrade = grades.find((g) => g.id === selectedGradeId);

  const { data: sections = [], isLoading: sectionsLoading } = useQuery({
    queryKey: queryKeys.academic.sections(selectedGradeId || ''),
    queryFn: () => getSectionsByGradeAction(selectedGradeId!),
    enabled: !!selectedGradeId,
    select: (result) => {
      if (result.success && result.data) {
        return result.data as Section[];
      }
      return [];
    },
  });

  const { data: gradeSubjects = [], isLoading: gradeSubjectsLoading } = useQuery({
    queryKey: queryKeys.academic.gradeSubjects(selectedGradeId || ''),
    queryFn: () => getGradeSubjectAssignmentsAction(selectedGradeId!),
    enabled: !!selectedGradeId,
    select: (result) => {
      if (result.success && result.data) {
        return result.data as GradeSubject[];
      }
      return [];
    },
  });

  const { data: teachersResponse } = useQuery({
    queryKey: ['teachers', 'all'] as const,
    queryFn: () => getStaffPaginatedAction({ role: 'teacher', pageSize: 100 }),
    select: (result) => {
      if (result.success && result.data) {
        return result.data.data as Staff[];
      }
      return [];
    },
  });

  const { data: assignmentsData, isLoading: assignmentsLoading, refetch: refetchAssignments } = useQuery({
    queryKey: queryKeys.assignments.bySectionsAndTerm(
      sections.map((s) => s.id),
      selectedTermId || ''
    ),
    queryFn: () => getAssignmentsBySectionsAndTermAction(
      sections.map((s) => s.id),
      selectedTermId!
    ),
    enabled: !!selectedTermId && sections.length > 0,
    select: (result) => {
      if (result.success && result.data) {
        return result.data as AssignmentWithJoins[];
      }
      return [];
    },
  });

  const assignments = useMemo(() => {
    return (assignmentsData || []).map((a): Assignment => ({
      id: a.id,
      staff_id: a.staff_id,
      grade_subject_id: a.grade_subject_id,
      section_id: a.section_id,
      term_id: a.term_id,
      is_active: a.is_active,
      subject_name: a.subject_name,
      subject_code: a.subject_code,
      subject_category: a.subject_category,
      staff_name: a.staff_first_name 
        ? `${a.staff_first_name} ${a.staff_middle_name || ''}`.trim() 
        : undefined,
    }));
  }, [assignmentsData]);

  const teachers = teachersResponse || [];
  const teacherMap = useMemo(() => {
    return teachers.reduce((acc, t) => {
      acc[t.id] = `${t.first_name} ${t.middle_name || ''}`.trim();
      return acc;
    }, {} as Record<string, string>);
  }, [teachers]);

  const createMutation = useMutation({
    mutationFn: createAssignmentAction,
    onSuccess: (result) => {
      if (result.success) {
        toast.success('Assignment created successfully');
        setShowAssignModal(false);
        setAssignForm({ section_id: '', subject_id: '', teacher_id: '' });
        queryClient.invalidateQueries({ queryKey: queryKeys.assignments.all });
      } else {
        toast.error(result.error?.message || 'Failed to create assignment');
      }
    },
    onError: () => toast.error('An unexpected error occurred'),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, activate }: { id: string; activate: boolean }) =>
      activate ? activateAssignmentAction(id) : deactivateAssignmentAction(id),
    onSuccess: (result) => {
      if (result.success) {
        toast.success(result.message || 'Assignment updated');
        queryClient.invalidateQueries({ queryKey: queryKeys.assignments.all });
      } else {
        toast.error(result.error?.message || 'Failed to update');
      }
    },
    onError: () => toast.error('An unexpected error occurred'),
  });

  const reassignMutation = useMutation({
    mutationFn: ({ assignmentId, newStaffId }: { assignmentId: string; newStaffId: string }) =>
      reassignTeacherAction(assignmentId, newStaffId),
    onSuccess: (result) => {
      if (result.success) {
        toast.success('Teacher reassigned');
        queryClient.invalidateQueries({ queryKey: queryKeys.assignments.all });
      } else {
        toast.error(result.error?.message || 'Failed to reassign');
      }
    },
    onError: () => toast.error('An unexpected error occurred'),
  });

  const isLoading = yearsLoading || gradesLoading || termsLoading || sectionsLoading || gradeSubjectsLoading || assignmentsLoading;
  const isTermClosed = terms.find((t) => t.id === selectedTermId)?.status === 'closed';
  const isTermGrading = terms.find((t) => t.id === selectedTermId)?.status === 'grading';

  const getAssignmentsForSection = (sectionId: string) => {
    return assignments.filter((a) => a.section_id === sectionId);
  };

  const getUnassignedSubjectsForSection = (sectionId: string) => {
    const assignedSubjectIds = assignments
      .filter((a) => a.section_id === sectionId)
      .map((a) => a.grade_subject_id);
    return gradeSubjects.filter((gs) => !assignedSubjectIds.includes(gs.id));
  };

  const toggleSection = (sectionId: string) => {
    const newExpanded = new Set(expandedSections);
    if (newExpanded.has(sectionId)) {
      newExpanded.delete(sectionId);
    } else {
      newExpanded.add(sectionId);
    }
    setExpandedSections(newExpanded);
  };

  const openAssignModal = (sectionId: string) => {
    setAssignForm({ section_id: sectionId, subject_id: '', teacher_id: '' });
    setShowAssignModal(true);
  };

  const stats = useMemo(() => ({
    total: assignments.length,
    withTeacher: assignments.filter((a) => a.staff_id).length,
    unassigned: assignments.filter((a) => !a.staff_id).length,
    active: assignments.filter((a) => a.is_active).length,
  }), [assignments]);

  const selectedSectionData = sections.find((s) => s.id === assignForm.section_id);
  const unassignedSubjects = selectedSectionData ? getUnassignedSubjectsForSection(selectedSectionData.id) : [];

  return (
    <div className="flex flex-col h-full bg-slate-50 min-h-screen font-sans text-slate-900">
      <div className="bg-white border-b px-6 py-3 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-slate-500 text-sm">
            <LayoutGrid className="h-4 w-4" />
            <span>Admin</span>
            <ChevronRight className="h-3 w-3" />
            <span className="text-slate-900 font-semibold">Teacher Assignments</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => {
              queryClient.invalidateQueries({ queryKey: queryKeys.academic.years });
              queryClient.invalidateQueries({ queryKey: queryKeys.academic.grades() });
              queryClient.invalidateQueries({ queryKey: queryKeys.academic.terms(currentYear?.id || '') });
              queryClient.invalidateQueries({ queryKey: queryKeys.academic.sections(selectedGradeId || '') });
              queryClient.invalidateQueries({ queryKey: queryKeys.academic.gradeSubjects(selectedGradeId || '') });
              refetchAssignments();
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
        <div className="bg-white border rounded-md shadow-sm mb-6">
          <div className="px-4 py-3 border-b bg-slate-50/50">
            <h2 className="text-sm font-bold text-slate-700 flex items-center gap-2">
              <Filter className="h-4 w-4" />
              Filters
            </h2>
          </div>
          <div className="p-4 grid grid-cols-4 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-500">Academic Year</label>
              <select
                value={currentYear?.id || ''}
                disabled
                className="w-full h-9 px-3 border rounded text-sm bg-slate-50"
              >
                <option value="">{currentYear?.label || 'Select Year'}</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-500">Grade</label>
              <select
                value={selectedGradeId || ''}
                onChange={(e) => {
                  setSelectedGradeId(e.target.value || null);
                  setSelectedTermId(null);
                }}
                className="w-full h-9 px-3 border rounded text-sm bg-white"
              >
                <option value="">Select Grade</option>
                {grades.filter((g) => g.is_active).map((grade) => (
                  <option key={grade.id} value={grade.id}>
                    {grade.level_name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-500">Term</label>
              <select
                value={selectedTermId || ''}
                onChange={(e) => setSelectedTermId(e.target.value || null)}
                className="w-full h-9 px-3 border rounded text-sm bg-white"
                disabled={!selectedGradeId}
              >
                <option value="">Select Term</option>
                {terms.map((term) => (
                  <option key={term.id} value={term.id}>
                    Term {term.term_number} ({term.status})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-500">Stats</label>
              <div className="h-9 px-3 border rounded text-sm bg-slate-50 flex items-center gap-3">
                <span className="text-emerald-600">{stats.withTeacher}/{stats.total}</span>
                <span className="text-amber-600">{stats.unassigned} free</span>
              </div>
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="bg-white border rounded-md p-20 flex justify-center">
            <Loader2 className="h-10 w-10 animate-spin text-slate-400" />
          </div>
        ) : !selectedGradeId || !selectedTermId ? (
          <div className="bg-white border rounded-md flex flex-col items-center justify-center py-20">
            <GraduationCap className="h-16 w-16 text-slate-200 mb-4" />
            <p className="text-slate-500 font-medium text-lg">Select Grade and Term</p>
            <p className="text-slate-400 text-sm mt-1">Choose filters above to manage teacher assignments</p>
          </div>
        ) : sections.length === 0 ? (
          <div className="bg-white border rounded-md flex flex-col items-center justify-center py-20">
            <Users className="h-12 w-12 text-slate-200 mb-3" />
            <p className="text-slate-500 font-medium">No sections found</p>
            <p className="text-slate-400 text-sm mt-1">Create sections in Academic Structure first</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-800">
                {selectedGrade?.level_name} - {terms.find((t) => t.id === selectedTermId) && `Term ${terms.find((t) => t.id === selectedTermId)?.term_number}`}
              </h2>
              {isTermGrading && (
                <span className="px-2 py-1 text-xs font-medium bg-amber-100 text-amber-700 rounded">
                  Grading in progress - Assignments locked
                </span>
              )}
            </div>

            {sections.map((section) => {
              const isExpanded = expandedSections.has(section.id);
              const sectionAssignments = getAssignmentsForSection(section.id);
              const unassigned = getUnassignedSubjectsForSection(section.id);

              return (
                <div key={section.id} className="bg-white border rounded-md overflow-hidden">
                  <div
                    className="px-4 py-3 bg-slate-50 border-b flex items-center justify-between cursor-pointer hover:bg-slate-100"
                    onClick={() => toggleSection(section.id)}
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center">
                        <Users className="h-5 w-5 text-indigo-600" />
                      </div>
                      <div>
                        <div className="font-bold text-slate-800">{section.label}</div>
                        <div className="text-sm text-slate-500">
                          {sectionAssignments.length} assignments • {sectionAssignments.filter(a => a.staff_id).length} with teachers
                          {unassigned.length > 0 && <span className="text-amber-600 ml-2">({unassigned.length} to assign)</span>}
                        </div>
                      </div>
                    </div>
                    <Button variant="ghost" size="sm" className="h-8">
                      {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </Button>
                  </div>

                  {isExpanded && (
                    <div className="p-4">
                      {sectionAssignments.length > 0 && (
                        <div className="mb-4">
                          <h4 className="text-sm font-semibold text-slate-600 mb-2">Assigned Subjects</h4>
                          <table className="w-full">
                            <thead className="bg-slate-50 border-b">
                              <tr>
                                <th className="px-3 py-2 text-left text-xs font-semibold text-slate-500">Subject</th>
                                <th className="px-3 py-2 text-left text-xs font-semibold text-slate-500">Category</th>
                                <th className="px-3 py-2 text-left text-xs font-semibold text-slate-500">Teacher</th>
                                <th className="px-3 py-2 text-left text-xs font-semibold text-slate-500">Status</th>
                                <th className="px-3 py-2 text-right text-xs font-semibold text-slate-500">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y">
                              {sectionAssignments.map((assignment) => (
                                <tr key={assignment.id} className="hover:bg-slate-50/50">
                                  <td className="px-3 py-3">
                                    <div className="font-medium text-slate-900">{assignment.subject_name}</div>
                                    <div className="text-xs text-slate-400">{assignment.subject_code}</div>
                                  </td>
                                  <td className="px-3 py-3">
                                    <span className="text-sm text-slate-600 capitalize">{assignment.subject_category}</span>
                                  </td>
                                  <td className="px-3 py-3">
                                    {assignment.staff_name ? (
                                      <span className="text-sm text-slate-900">{assignment.staff_name}</span>
                                    ) : (
                                      <span className="text-sm text-amber-600 italic">Unassigned</span>
                                    )}
                                  </td>
                                  <td className="px-3 py-3">
                                    {assignment.is_active ? (
                                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-emerald-100 text-emerald-700">
                                        <CheckCircle className="h-3 w-3 mr-1" />Active
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-600">
                                        <X className="h-3 w-3 mr-1" />Inactive
                                      </span>
                                    )}
                                  </td>
                                  <td className="px-3 py-3 text-right">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        if (toggleMutation.isPending) return;
                                        toggleMutation.mutate({ 
                                          id: assignment.id, 
                                          activate: !assignment.is_active 
                                        });
                                      }}
                                      disabled={toggleMutation.isPending}
                                      className={`h-7 text-xs ${
                                        assignment.is_active
                                          ? 'text-red-600 hover:text-red-700 hover:bg-red-50'
                                          : 'text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50'
                                      }`}
                                    >
                                      {toggleMutation.isPending && toggleMutation.variables?.id === assignment.id ? (
                                        <Loader2 className="h-3 w-3 animate-spin" />
                                      ) : assignment.is_active ? (
                                        <UserX className="h-3 w-3" />
                                      ) : (
                                        <UserCheck className="h-3 w-3" />
                                      )}
                                      {assignment.is_active ? 'Deactivate' : 'Activate'}
                                    </Button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}

                      {unassigned.length > 0 ? (
                        <Button 
                          onClick={() => openAssignModal(section.id)} 
                          variant="outline" 
                          className="w-full h-10 border-dashed"
                          disabled={isTermGrading || isTermClosed}
                        >
                          <UserCog className="h-4 w-4 mr-2" />
                          {isTermGrading || isTermClosed ? 'Assignments Locked' : `Assign Teacher for ${section.label}`}
                        </Button>
                      ) : (
                        <div className="text-center py-4 text-sm text-slate-500 bg-slate-50 rounded">
                          <CheckCircle className="h-4 w-4 inline mr-1" />
                          All curriculum subjects assigned to this section
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Dialog open={showAssignModal} onClose={() => setShowAssignModal(false)} title="Assign Teacher to Subject">
        <div className="space-y-4">
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-md">
            <p className="text-xs text-amber-700">
              <strong>How this works:</strong> You are assigning a TEACHER to a subject that already exists in the grade curriculum. 
              The subject was added in <strong>Academic &gt; Curriculum &gt; Grade Subjects</strong>.
              You can assign a teacher now or leave unassigned and do it later.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-500">Grade</label>
              <div className="h-10 px-3 border rounded bg-slate-50 flex items-center text-sm">
                {selectedGrade?.level_name}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-500">Section</label>
              <div className="h-10 px-3 border rounded bg-slate-50 flex items-center text-sm">
                {selectedSectionData?.label}
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-500">Curriculum Subject *</label>
            <select
              value={assignForm.subject_id}
              onChange={(e) => setAssignForm({ ...assignForm, subject_id: e.target.value })}
              className="w-full h-10 px-3 border rounded text-sm bg-white"
            >
              <option value="">Select from Curriculum</option>
              {unassignedSubjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.subject_name} ({subject.subject_code}) - {subject.subject_category}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-500">Teacher</label>
            <select
              value={assignForm.teacher_id}
              onChange={(e) => setAssignForm({ ...assignForm, teacher_id: e.target.value })}
              className="w-full h-10 px-3 border rounded text-sm bg-white"
            >
              <option value="">-- No teacher assigned --</option>
              {teachers.map((teacher) => (
                <option key={teacher.id} value={teacher.id}>
                  {teacherMap[teacher.id]}
                </option>
              ))}
            </select>
            <p className="text-[10px] text-slate-400">You can assign a teacher later in Teacher Assignments</p>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button variant="outline" onClick={() => setShowAssignModal(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (isTermGrading) {
                  toast.error('Cannot modify assignments during grading period');
                  return;
                }
                if (isTermClosed) {
                  toast.error('Cannot modify assignments for closed terms');
                  return;
                }
                createMutation.mutate({
                  staff_id: assignForm.teacher_id || null,
                  grade_subject_id: assignForm.subject_id,
                  section_id: assignForm.section_id,
                  term_id: selectedTermId!,
                });
              }}
              disabled={createMutation.isPending || !assignForm.subject_id}
              className="bg-indigo-600 hover:bg-indigo-700"
            >
              {createMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Create Assignment
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}