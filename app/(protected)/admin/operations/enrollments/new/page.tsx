'use client';

import React, { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import { getPaginatedStudentsAction, getStudentWithGuardiansAction } from '@/modules/student/actions/student.actions';
import { getAllAcademicYearsAction } from '@/modules/academic/actions/academic.actions';
import { enrollStudentAction, getEnrollmentSuggestionsAction } from '@/modules/enrollment/actions/enrollment.actions';
import { queryKeys } from '@/lib/query-keys';
import { useDebounce } from '@/shared/hooks/use-debounce';
import type { StudentRow } from '@/modules/student/types/student.types';
import type { AcademicYear } from '@/modules/academic/types/academic.types';
import type { EnrollmentSuggestion } from '@/modules/enrollment/types/enrollment.types';
import {
  Search, Loader2, Users, ChevronRight, ChevronLeft, ChevronLast, ArrowLeft,
  School, CheckCircle, AlertCircle, GraduationCap, Plus, X, Calendar,
} from 'lucide-react';

function phaseBadgeColor(phase: string | null): string {
  switch (phase) {
    case 'PLANNING': return 'bg-gray-100 text-gray-600';
    case 'REGISTRATION': return 'bg-blue-50 text-blue-700';
    case 'ACTIVE': return 'bg-green-50 text-green-700';
    case 'FINALIZED': return 'bg-amber-50 text-amber-700';
    case 'ARCHIVED': return 'bg-gray-100 text-gray-500';
    default: return 'bg-gray-100 text-gray-600';
  }
}

export default function NewEnrollmentPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const year = searchParams.get('year');
  const preselectedStudentId = searchParams.get('student');
  const preselectedSectionId = searchParams.get('section');

  const PAGE_SIZE = 20;
  const [studentQuery, setStudentQuery] = useState('');
  const [page, setPage] = useState(1);
  const [selectedStudent, setSelectedStudent] = useState<StudentRow | null>(null);
  const [selectedSectionId, setSelectedSectionId] = useState('');
  const debouncedStudentQuery = useDebounce(studentQuery, 300);

  const yearsQuery = useQuery({
    queryKey: queryKeys.academic.years,
    queryFn: () => getAllAcademicYearsAction(),
  });

  const allYears: AcademicYear[] = yearsQuery.data?.success
    ? (yearsQuery.data.data as AcademicYear[])
    : [];

  const preselectedStudentQuery = useQuery({
    queryKey: ['student', 'preselected', preselectedStudentId],
    queryFn: () => getStudentWithGuardiansAction(preselectedStudentId!),
    enabled: !!preselectedStudentId && !selectedStudent,
    select: (res) => (res.success ? (res.data as StudentRow) : null),
  });

  useEffect(() => {
    if (preselectedStudentQuery.data) {
      setSelectedStudent(preselectedStudentQuery.data);
    }
  }, [preselectedStudentQuery.data]);

  const queryParams = { page, pageSize: PAGE_SIZE, search: debouncedStudentQuery || undefined };
  const studentsQuery = useQuery({
    queryKey: queryKeys.academic.students.list(queryParams),
    queryFn: () => getPaginatedStudentsAction(queryParams),
    select: (res) => {
      if (res.success && res.data) return res.data;
      throw new Error(res.error?.message || 'Failed to load students');
    },
    placeholderData: (previousData) => previousData,
    staleTime: 5 * 60 * 1000,
  });

  const students = studentsQuery.data?.data ?? [];
  const total = studentsQuery.data?.total ?? 0;
  const totalPages = studentsQuery.data?.totalPages ?? 0;
  const isLoadingInitial = studentsQuery.isLoading && !studentsQuery.data;

  const handleStudentSearch = (query: string) => {
    setStudentQuery(query);
    setPage(1);
  };

  const suggestionQuery = useQuery({
    queryKey: queryKeys.academic.enrollmentSuggestions(selectedStudent?.id!, year!),
    queryFn: () => getEnrollmentSuggestionsAction(selectedStudent?.id!, year!),
    enabled: !!selectedStudent?.id && !!year,
  });

  const suggestion: EnrollmentSuggestion | undefined = suggestionQuery.data?.success
    ? suggestionQuery.data.data
    : undefined;

  useEffect(() => {
    if (preselectedSectionId && suggestion) {
      for (const grade of suggestion.availableGrades) {
        const match = grade.sections.find(s => s.id === preselectedSectionId);
        if (match) {
          setSelectedSectionId(match.id);
          break;
        }
      }
    }
  }, [preselectedSectionId, suggestion]);

  const enrollMutation = useMutation({
    mutationFn: (sectionId: string) =>
      enrollStudentAction({ student_id: selectedStudent!.id, section_id: sectionId, academic_year_id: year! }),
    onSuccess: (result) => {
      if (result.success) {
        toast.success(result.message || 'Student enrolled successfully');
        router.push(`/admin/operations/enrollments?year=${year}`);
      } else {
        toast.error(result.error?.message || 'Failed to enroll student');
      }
    },
    onError: () => toast.error('An unexpected error occurred'),
  });

  const selectedYear = allYears.find(y => y.id === year);

  if (yearsQuery.isLoading) {
    return (
      <div className="min-h-screen bg-white">
        <div className="p-6 max-w-6xl animate-pulse">
          <div className="flex items-center gap-3 mb-6">
            <div className="h-8 w-8 rounded bg-gray-100" />
            <div className="h-5 w-32 bg-gray-100 rounded" />
          </div>
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-16 bg-gray-50 rounded border border-gray-100" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!year || !selectedYear) {
    return (
      <div className="min-h-screen bg-white">
        <div className="border-b border-gray-200 bg-white px-6 py-4">
          <div className="flex items-center gap-3">
            <Link
              href="/admin/operations/enrollments"
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-base font-medium text-gray-900">New Enrollment</h1>
              <p className="text-xs text-gray-500 mt-0.5">Select an academic year to continue</p>
            </div>
          </div>
        </div>

        <div className="p-6">
          {allYears.length === 0 ? (
            <div className="border border-gray-200 rounded-lg p-8 text-center bg-gray-50">
              <p className="text-sm text-gray-500 mb-3">No academic years configured.</p>
              <Link
                href="/admin/academic/setup/years"
                className="text-sm text-blue-600 hover:text-blue-700"
              >
                Create academic year →
              </Link>
            </div>
          ) : (
            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <div className="bg-gray-50 px-4 py-2 border-b border-gray-200">
                <span className="text-xs font-medium text-gray-600">Academic years</span>
              </div>
              <div className="divide-y divide-gray-100">
                {allYears.map((y) => {
                  const isActive = y.status === 'REGISTRATION' || y.status === 'ACTIVE';
                  return (
                    <Link
                      key={y.id}
                      href={`/admin/operations/enrollments/new?year=${y.id}${preselectedStudentId ? `&student=${preselectedStudentId}` : ''}${preselectedSectionId ? `&section=${preselectedSectionId}` : ''}`}
                      className="flex items-center justify-between px-4 py-3 hover:bg-gray-50 transition-colors group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="text-sm font-medium text-gray-900">{y.label}</div>
                        {y.is_current && (
                          <span className="text-[10px] font-medium text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">Current</span>
                        )}
                        <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${phaseBadgeColor(y.status)}`}>
                          {y.status ?? 'Unknown'}
                        </span>
                      </div>
                      <ChevronRight className="h-3.5 w-3.5 text-gray-300 group-hover:text-gray-500" />
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header Bar */}
      <div className="border-b border-gray-200 bg-white px-6 py-3">
        <div className="flex items-center gap-4">
          <Link
            href={`/admin/operations/enrollments/new?year=${year}`}
            className="text-gray-400 hover:text-gray-600"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <span>Enrollments</span>
            <ChevronRight className="h-3 w-3" />
            <span className="text-gray-900">New enrollment</span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <span className="text-sm text-gray-600">{selectedYear.label}</span>
            <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${phaseBadgeColor(selectedYear.status)}`}>
              {selectedYear.status}
            </span>
          </div>
        </div>
      </div>

      <div className="p-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Left Column: Student Selection */}
          <div>
            {!selectedStudent ? (
              <div className="border border-gray-200 rounded-lg overflow-hidden">
                <div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-gray-500" />
                    <span className="text-sm font-medium text-gray-900">Select student</span>
                  </div>
                </div>
                
                <div className="p-4">
                  <div className="relative mb-4">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      type="text"
                      value={studentQuery}
                      onChange={(e) => handleStudentSearch(e.target.value)}
                      placeholder="Search by name or ID..."
                      className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-md focus:outline-none focus:border-blue-500"
                    />
                    {studentsQuery.isFetching && studentQuery && (
                      <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400 animate-spin" />
                    )}
                  </div>

                  {isLoadingInitial ? (
                    <div className="space-y-2">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <div key={i} className="h-12 bg-gray-50 rounded animate-pulse" />
                      ))}
                    </div>
                  ) : students.length > 0 ? (
                    <>
                      <div className="space-y-1 max-h-[400px] overflow-y-auto">
                        {students.map((s) => (
                          <button
                            key={s.id}
                            onClick={() => setSelectedStudent(s)}
                            className="w-full flex items-center gap-3 px-3 py-2 rounded-md hover:bg-gray-50 transition-colors text-left group"
                          >
                            <div className="h-8 w-8 rounded-full bg-gray-100 flex items-center justify-center text-xs font-medium text-gray-600">
                              {s.first_name?.charAt(0) || '?'}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-gray-900 truncate">
                                {s.first_name} {s.father_name}
                              </p>
                              <p className="text-xs text-gray-500">ID: {s.student_id}</p>
                            </div>
                            <ChevronRight className="h-3.5 w-3.5 text-gray-300 group-hover:text-gray-500" />
                          </button>
                        ))}
                      </div>

                      {totalPages > 1 && (
                        <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
                          <span className="text-xs text-gray-500">
                            {((page - 1) * PAGE_SIZE) + 1}–{Math.min(page * PAGE_SIZE, total)} of {total}
                          </span>
                          <div className="flex gap-1">
                            <button
                              onClick={() => setPage(1)}
                              disabled={page === 1}
                              className="h-7 w-7 flex items-center justify-center rounded border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40"
                            >
                              <ChevronLast className="h-3 w-3 rotate-180" />
                            </button>
                            <button
                              onClick={() => setPage(page - 1)}
                              disabled={page === 1}
                              className="h-7 w-7 flex items-center justify-center rounded border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40"
                            >
                              <ChevronLeft className="h-3 w-3" />
                            </button>
                            <span className="px-2 text-xs text-gray-600">Page {page}</span>
                            <button
                              onClick={() => setPage(page + 1)}
                              disabled={page === totalPages}
                              className="h-7 w-7 flex items-center justify-center rounded border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40"
                            >
                              <ChevronRight className="h-3 w-3" />
                            </button>
                            <button
                              onClick={() => setPage(totalPages)}
                              disabled={page === totalPages}
                              className="h-7 w-7 flex items-center justify-center rounded border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40"
                            >
                              <ChevronLast className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  ) : debouncedStudentQuery ? (
                    <div className="text-center py-6">
                      <p className="text-sm text-gray-500 mb-2">No students found.</p>
                      <Link
                        href={`/admin/academic/students/new?redirect=${encodeURIComponent(`/admin/operations/enrollments/new?year=${year}`)}`}
                        className="text-sm text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Register new student
                      </Link>
                    </div>
                  ) : (
                    <div className="text-center py-6">
                      <p className="text-sm text-gray-500">Search for a student to enroll.</p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="border border-gray-200 rounded-lg overflow-hidden">
                <div className="bg-gray-50 px-4 py-3 border-b border-gray-200 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <GraduationCap className="h-4 w-4 text-gray-500" />
                    <span className="text-sm font-medium text-gray-900">Selected student</span>
                  </div>
                  <button
                    onClick={() => { setSelectedStudent(null); setSelectedSectionId(''); }}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-gray-100 flex items-center justify-center text-sm font-medium text-gray-600">
                      {selectedStudent?.first_name?.charAt(0) || '?'}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {selectedStudent?.first_name} {selectedStudent?.father_name}
                      </p>
                      <p className="text-xs text-gray-500">ID: {selectedStudent?.student_id}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Enrollment */}
          {selectedStudent && (
            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
                <div className="flex items-center gap-2">
                  <School className="h-4 w-4 text-gray-500" />
                  <span className="text-sm font-medium text-gray-900">Enroll in section</span>
                </div>
              </div>

              <div className="p-4">
                {suggestionQuery.isLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
                  </div>
                ) : suggestion?.availableGrades && suggestion.availableGrades.length > 0 ? (
                  <div className="space-y-4">
                    {suggestion.availableGrades.map((grade) => (
                      <div key={grade.id}>
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-sm font-medium text-gray-900">{grade.level_name}</span>
                          {grade.isRecommended && (
                            <span className="text-[10px] font-medium text-green-700 bg-green-50 px-1.5 py-0.5 rounded">Recommended</span>
                          )}
                        </div>
                        {grade.sections.length > 0 ? (
                          <div className="grid grid-cols-2 gap-2">
                            {grade.sections.map((section) => (
                              <button
                                key={section.id}
                                onClick={() => setSelectedSectionId(section.id)}
                                className={`p-3 rounded-md border text-left transition-all ${
                                  selectedSectionId === section.id
                                    ? 'border-blue-500 bg-blue-50'
                                    : 'border-gray-200 hover:border-gray-300'
                                }`}
                              >
                                <div className="flex items-center justify-between mb-1">
                                  <span className="text-sm font-medium text-gray-900">Section {section.label}</span>
                                  {selectedSectionId === section.id && (
                                    <CheckCircle className="h-3.5 w-3.5 text-blue-600" />
                                  )}
                                </div>
                                <div className="text-xs text-gray-500">
                                  {section.current_students}/{section.max_capacity} students
                                </div>
                                {section.status === 'Near Full' && (
                                  <div className="text-xs text-amber-600 mt-1">Near full</div>
                                )}
                                {section.status === 'Over Capacity' && (
                                  <div className="text-xs text-red-600 mt-1">Full</div>
                                )}
                              </button>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-gray-400">No sections available for this grade.</p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-3 bg-amber-50 rounded-md">
                    <p className="text-sm text-amber-700">
                      {suggestion?.message || 'No sections available for enrollment.'}
                    </p>
                  </div>
                )}

                <div className="flex justify-end mt-6 pt-4 border-t border-gray-100">
                  <button
                    onClick={() => enrollMutation.mutate(selectedSectionId)}
                    disabled={!selectedSectionId || enrollMutation.isPending}
                    className="inline-flex items-center gap-2 px-4 py-1.5 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700 disabled:opacity-50 transition-colors"
                  >
                    {enrollMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    {enrollMutation.isPending ? 'Enrolling...' : 'Enroll student'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}