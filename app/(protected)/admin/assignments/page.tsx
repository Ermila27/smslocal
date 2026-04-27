'use client';

import React, { useState, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  getAllAcademicYearsAction,
  getGradesWithStatsAction,
  getTermsByAcademicYearAction,
  getSectionsByGradeAction,
  getGradeSubjectDetailsAction,
} from '@/modules/academic/actions';
import {
  getAssignmentsBySectionsAndTermAction,
  createAssignmentAction,
  deactivateAssignmentAction,
  activateAssignmentAction,
} from '@/modules/assignments/actions/assignment.actions';
import { getStaffPaginatedAction } from '@/modules/staff/actions/staff.actions';
import { queryKeys } from '@/lib/query-keys';
import { Button } from '@/shared/components/ui/button';
import {
  Users,
  Loader2,
  RefreshCw,
  LayoutGrid,
  UserCheck,
  UserX,
  Plus,
  X,
  Save,
  ChevronDown,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface Section {
  id: string;
  label: string;
  grade_id: string;
}

interface GradeSubject {
  subject_id: string;
  subject_name: string;
  subject_code: string;
}

interface Assignment {
  id: string;
  staff_id: string | null;
  staff_first_name: string | null;
  staff_last_name: string | null;
  section_id: string;
  section_label: string;
  grade_id: string;
  subject_id: string;
  subject_name: string;
  is_active: boolean;
}

interface Teacher {
  id: string;
  first_name: string;
  middle_name?: string;
  last_name: string;
}

interface CellAssignment {
  assignmentId?: string;
  staffId?: string;
  staffName?: string;
  isActive: boolean;
}

function PageLoader({ message }: { message?: string }) {
  return (
    <div className="flex items-center justify-center h-64">
      <div className="text-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600 mx-auto" />
        <p className="text-sm text-slate-500 mt-2">{message || 'Loading...'}</p>
      </div>
    </div>
  );
}

export default function AssignmentsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const urlYearId = searchParams?.get('yearId') || null;
  const urlGradeId = searchParams?.get('gradeId') || null;
  const urlTermId = searchParams?.get('termId') || null;

  // ===== 1. YEARS =====
  const { data: years = [], isLoading: loadingYears } = useQuery({
    queryKey: queryKeys.academic.years,
    queryFn: getAllAcademicYearsAction,
    select: (result: any) => result.success ? result.data : [],
  });

  const selectedYearId = urlYearId || years[0]?.id || null;

  React.useEffect(() => {
    if (!loadingYears && years.length > 0 && !urlYearId) {
      router.push(`/admin/assignments?yearId=${years[0].id}`);
    }
  }, [loadingYears, years, urlYearId, router]);

  // ===== 2. GRADES =====
  const { data: allGrades = [], isLoading: loadingGrades } = useQuery({
    queryKey: queryKeys.academic.grades,
    queryFn: getGradesWithStatsAction,
    enabled: !!selectedYearId,
    select: (result: any) => result.success ? result.data : [],
  });

  const selectedGradeId = urlGradeId || allGrades[0]?.id || null;

  // ===== 3. TERMS =====
  const { data: allTerms = [], isLoading: loadingTerms } = useQuery({
    queryKey: queryKeys.academic.terms(selectedYearId || ''),
    queryFn: () => selectedYearId ? getTermsByAcademicYearAction(selectedYearId) : Promise.resolve({ success: true, data: [] }),
    enabled: !!selectedYearId,
    select: (result: any) => result.success ? result.data : [],
  });

  const selectedTermId = urlTermId || (allTerms as any[]).filter(t => t.status !== 'closed')[0]?.id || null;

  // ===== 4. SECTIONS =====
  const { data: sections = [], isLoading: loadingSections } = useQuery({
    queryKey: queryKeys.academic.sections(selectedGradeId || ''),
    queryFn: () => selectedGradeId ? getSectionsByGradeAction(selectedGradeId) : Promise.resolve({ success: true, data: [] }),
    enabled: !!selectedGradeId,
    select: (result: any) => result.success ? result.data : [],
  });

  const sectionIds = (sections as Section[]).map(s => s.id);

  // ===== 5. GRADE-SUBJECTS =====
  const { data: gradeSubjects = [], isLoading: loadingSubjects } = useQuery({
    queryKey: ['gradeSubjects', selectedGradeId],
    queryFn: () => selectedGradeId ? getGradeSubjectDetailsAction(selectedGradeId) : Promise.resolve({ success: true, data: [] }),
    enabled: !!selectedGradeId,
    select: (result: any) => result.success ? result.data : [],
  });

  const subjects = useMemo(() => {
    const seen = new Set<string>();
    return (gradeSubjects as any[]).filter((gs: any) => {
      if (seen.has(gs.subject_id)) return false;
      seen.add(gs.subject_id);
      return true;
    }).map((gs: any) => ({
      subject_id: gs.subject_id,
      subject_name: gs.subject_name,
      subject_code: gs.subject_code,
    }));
  }, [gradeSubjects]);

  // ===== 6. ASSIGNMENTS =====
  const { data: assignments = [], isLoading: loadingAssignments, refetch } = useQuery({
    queryKey: ['assignments', sectionIds, selectedTermId],
    queryFn: () => {
      if (!selectedTermId || sectionIds.length === 0) {
        return Promise.resolve({ success: true, data: [] });
      }
      return getAssignmentsBySectionsAndTermAction(sectionIds, selectedTermId);
    },
    enabled: !!selectedTermId && sectionIds.length > 0,
    select: (result: any) => result.success ? result.data : [],
  });

  // ===== 7. TEACHERS =====
  const { data: teachers = [] } = useQuery({
    queryKey: ['staff', 'teachers'],
    queryFn: () => getStaffPaginatedAction({ role: 'teacher', pageSize: 100 }),
    select: (result: any) => result.success ? result.data?.data || [] : [],
  });

  const teachersList = teachers as Teacher[];

  // Build assignment matrix
  const assignmentMatrix = useMemo(() => {
    const matrix: Record<string, Record<string, CellAssignment>> = {};
    for (const section of sections as Section[]) {
      matrix[section.id] = {};
      for (const subject of subjects) {
        matrix[section.id][subject.subject_id] = { isActive: false };
      }
    }
    for (const a of assignments as Assignment[]) {
      if (matrix[a.section_id] && matrix[a.section_id][a.subject_id]) {
        matrix[a.section_id][a.subject_id] = {
          assignmentId: a.id,
          staffId: a.staff_id || undefined,
          staffName: a.staff_first_name ? `${a.staff_first_name} ${a.staff_last_name || ''}` : undefined,
          isActive: a.is_active,
        };
      }
    }
    return matrix;
  }, [sections, subjects, assignments]);

  // Pending changes
  const [pendingChanges, setPendingChanges] = useState<Record<string, Record<string, string | null>>>({});

  const handleTeacherSelect = (sectionId: string, subjectId: string, staffId: string | null) => {
    setPendingChanges(prev => ({
      ...prev,
      [sectionId]: {
        ...prev[sectionId],
        [subjectId]: staffId,
      },
    }));
  };

  const getCellAssignment = (sectionId: string, subjectId: string): CellAssignment => {
    const pending = pendingChanges[sectionId]?.[subjectId];
    if (pending !== undefined) {
      const teacher = teachersList.find(t => t.id === pending);
      return {
        assignmentId: assignmentMatrix[sectionId]?.[subjectId]?.assignmentId,
        staffId: pending === null ? undefined : pending,
        staffName: teacher ? `${teacher.first_name} ${teacher.last_name}` : undefined,
        isActive: pending !== null,
      };
    }
    return assignmentMatrix[sectionId]?.[subjectId] || { isActive: false };
  };

  const hasChanges = Object.keys(pendingChanges).length > 0;

  const saveMutation = useMutation({
    mutationFn: async () => {
      const changes = Object.entries(pendingChanges);
      for (const [sectionId, subjectMap] of changes) {
        for (const [subjectId, staffId] of Object.entries(subjectMap)) {
          const existing = assignmentMatrix[sectionId]?.[subjectId];
          if (existing?.assignmentId) {
            // Update existing - for now just activate/deactivate
            if (staffId === null) {
              await deactivateAssignmentAction(existing.assignmentId);
            } else if (!existing.isActive) {
              await activateAssignmentAction(existing.assignmentId);
            }
          } else if (staffId !== null) {
            // Create new assignment
            const gradeSubject = (gradeSubjects as any[]).find(
              (gs: any) => gs.subject_id === subjectId && gs.grade_id === (sections as Section[]).find(s => s.id === sectionId)?.grade_id
            );
            if (gradeSubject?.id) {
              await createAssignmentAction({
                staff_id: staffId,
                grade_subject_id: gradeSubject.id,
                section_id: sectionId,
                term_id: selectedTermId!,
              });
            }
          }
        }
      }
    },
    onSuccess: () => {
      toast.success('Assignments saved');
      setPendingChanges({});
      queryClient.invalidateQueries({ queryKey: ['assignments'] });
    },
    onError: () => {
      toast.error('Failed to save assignments');
    },
  });

  const cancelChanges = () => setPendingChanges({});

  if (loadingYears || loadingGrades || loadingTerms) {
    return <PageLoader message="Loading..." />;
  }

  const currentYear = years.find((y: any) => y.id === selectedYearId);
  const currentGrade = allGrades.find((g: any) => g.id === selectedGradeId);

  return (
    <div className="flex flex-col h-full bg-slate-50 min-h-screen font-sans">
      {/* Header */}
      <div className="bg-white border-b px-6 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <LayoutGrid className="h-5 w-5 text-slate-500" />
            <h1 className="text-lg font-bold text-slate-900">Staff Assignments</h1>
            <span className="text-sm text-slate-500">{currentYear?.label} - {currentGrade?.level_name}</span>
          </div>
          <div className="flex items-center gap-2">
            {hasChanges && (
              <>
                <Button variant="outline" size="sm" onClick={cancelChanges}>
                  <X className="h-4 w-4 mr-1" /> Cancel
                </Button>
                <Button size="sm" onClick={() => saveMutation.mutate()}>
                  <Save className="h-4 w-4 mr-1" /> Save Changes
                </Button>
              </>
            )}
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              <RefreshCw className={cn("h-4 w-4", loadingAssignments && "animate-spin")} />
            </Button>
          </div>
        </div>
      </div>

      {/* Selectors */}
      <div className="bg-white border-b px-6 py-3 flex flex-wrap gap-4">
        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-slate-500">Year:</label>
          <select
            value={selectedYearId || ''}
            onChange={(e) => router.push(`/admin/assignments?yearId=${e.target.value}`)}
            className="h-8 px-2 text-sm border rounded"
          >
            {(years as any[]).map((y: any) => (
              <option key={y.id} value={y.id}>{y.label}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-slate-500">Grade:</label>
          <select
            value={selectedGradeId || ''}
            onChange={(e) => router.push(`/admin/assignments?yearId=${selectedYearId}&gradeId=${e.target.value}`)}
            className="h-8 px-2 text-sm border rounded"
          >
            {allGrades.filter((g: any) => g.is_active).map((g: any) => (
              <option key={g.id} value={g.id}>{g.level_name}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-slate-500">Term:</label>
          <select
            value={selectedTermId || ''}
            onChange={(e) => router.push(`/admin/assignments?yearId=${selectedYearId}&gradeId=${selectedGradeId}&termId=${e.target.value}`)}
            className="h-8 px-2 text-sm border rounded"
          >
            {(allTerms as any[]).filter(t => t.status !== 'closed').map((t: any) => (
              <option key={t.id} value={t.id}>Term {t.term_number}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Matrix Grid */}
      <div className="flex-1 p-6 overflow-auto">
        {loadingSections || loadingSubjects || loadingAssignments ? (
          <PageLoader message="Loading assignments..." />
        ) : subjects.length === 0 ? (
          <div className="text-center py-12">
            <LayoutGrid className="h-12 w-12 text-slate-300 mx-auto" />
            <p className="text-slate-500 mt-2">No subjects linked to this grade</p>
            <Button
              variant="outline"
              className="mt-4"
              onClick={() => router.push(`/admin/academic/curriculum/grade-subjects/${selectedGradeId}`)}
            >
              Link Subjects
            </Button>
          </div>
        ) : (sections as Section[]).length === 0 ? (
          <div className="text-center py-12">
            <Users className="h-12 w-12 text-slate-300 mx-auto" />
            <p className="text-slate-500 mt-2">No sections created for this grade</p>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b">
                    <th className="sticky left-0 bg-slate-50 px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase w-32">
                      Section
                    </th>
                    {subjects.map((s) => (
                      <th key={s.subject_id} className="px-3 py-3 text-left text-xs font-semibold text-slate-500 uppercase min-w-[120px]">
                        <div>
                          <span className="text-slate-700">{s.subject_name}</span>
                          <span className="block text-[10px] text-slate-400">{s.subject_code}</span>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {(sections as Section[]).map((section) => (
                    <tr key={section.id} className="hover:bg-slate-50/50">
                      <td className="sticky left-0 bg-white px-4 py-3">
                        <span className="font-medium text-slate-900">{section.label}</span>
                      </td>
                      {subjects.map((subject) => {
                        const cell = getCellAssignment(section.id, subject.subject_id);
                        const hasPending = pendingChanges[section.id]?.[subject.subject_id] !== undefined;
                        
                        return (
                          <td key={subject.subject_id} className="px-3 py-2">
                            <TeacherSelect
                              teachers={teachersList}
                              value={cell.staffId}
                              pending={hasPending}
                              onChange={(staffId) => handleTeacherSelect(section.id, subject.subject_id, staffId)}
                            />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Teacher Select Component
function TeacherSelect({
  teachers,
  value,
  pending,
  onChange,
}: {
  teachers: Teacher[];
  value?: string;
  pending: boolean;
  onChange: (staffId: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  
  const selectedTeacher = teachers.find(t => t.id === value);
  const displayName = selectedTeacher 
    ? `${selectedTeacher.first_name} ${selectedTeacher.last_name}`
    : value ? 'Unknown' : null;

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className={cn(
          "w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded text-sm border transition-colors",
          pending && "bg-amber-50 border-amber-200",
          !pending && value && "bg-emerald-50 border-emerald-200",
          !value && !pending && "bg-white border-slate-200 hover:border-slate-300"
        )}
      >
        {displayName ? (
          <span className="flex items-center gap-1.5 truncate">
            <UserCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
            <span className="truncate">{displayName}</span>
          </span>
        ) : (
          <span className="flex items-center gap-1.5 text-slate-400">
            <UserX className="h-3.5 w-3.5 shrink-0" />
            <span>Assign</span>
          </span>
        )}
        <ChevronDown className="h-3.5 w-3.5 text-slate-400 shrink-0" />
      </button>
      
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute top-full left-0 mt-1 w-56 bg-white rounded-lg shadow-lg border z-20 max-h-64 overflow-y-auto">
            <button
              onClick={() => { onChange(null); setOpen(false); }}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-500 hover:bg-slate-50"
            >
              <UserX className="h-4 w-4" /> Unassign
            </button>
            <div className="border-t" />
            {teachers.map((teacher) => (
              <button
                key={teacher.id}
                onClick={() => { onChange(teacher.id); setOpen(false); }}
                className={cn(
                  "w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-slate-50",
                  teacher.id === value && "bg-indigo-50 text-indigo-700"
                )}
              >
                <Users className="h-4 w-4" />
                {teacher.first_name} {teacher.last_name}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}