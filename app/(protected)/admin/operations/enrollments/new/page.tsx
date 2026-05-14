'use client';

import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import { getAllStudentsAction } from '@/modules/student/actions/student.actions';
import { getAllAcademicYearsAction } from '@/modules/academic/actions/academic.actions';
import { enrollStudentAction, getEnrollmentSuggestionsAction } from '@/modules/enrollment/actions/enrollment.actions';
import type { StudentRow } from '@/modules/student/types/student.types';
import type { AcademicYear } from '@/modules/academic/types/academic.types';
import type { EnrollmentSuggestion } from '@/modules/enrollment/types/enrollment.types';
import {
  Search, Loader2, Users, ChevronRight, LayoutGrid, ArrowLeft,
  School, CheckCircle, AlertCircle, GraduationCap, Plus, X, Calendar,
} from 'lucide-react';

function phaseBadgeColor(phase: string | null): string {
  switch (phase) {
    case 'PLANNING': return 'bg-slate-100 text-slate-700';
    case 'REGISTRATION': return 'bg-blue-50 text-blue-700';
    case 'ACTIVE': return 'bg-emerald-50 text-emerald-700';
    case 'FINALIZED': return 'bg-amber-50 text-amber-700';
    case 'ARCHIVED': return 'bg-slate-100 text-slate-500';
    default: return 'bg-slate-100 text-slate-600';
  }
}

export default function NewEnrollmentPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const year = searchParams.get('year');
  const preselectedStudentId = searchParams.get('student');
  const preselectedSectionId = searchParams.get('section');

  const [studentQuery, setStudentQuery] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(preselectedStudentId);
  const [selectedSectionId, setSelectedSectionId] = useState('');

  const yearsQuery = useQuery({
    queryKey: ['academic-years'],
    queryFn: () => getAllAcademicYearsAction(),
  });

  const allYears: AcademicYear[] = yearsQuery.data?.success
    ? (yearsQuery.data.data as AcademicYear[])
    : [];

  const studentsQuery = useQuery({
    queryKey: ['students'],
    queryFn: () => getAllStudentsAction({ is_active: true }),
  });

  const allStudents: StudentRow[] = studentsQuery.data?.success
    ? (studentsQuery.data.data as StudentRow[])
    : [];

  const students = allStudents.filter(s =>
    !studentQuery ||
    `${s.first_name} ${s.father_name} ${s.grand_father_name || ''} ${s.student_id}`
      .toLowerCase()
      .includes(studentQuery.toLowerCase())
  );

  const suggestionQuery = useQuery({
    queryKey: ['enrollment-suggestions', selectedStudentId, year],
    queryFn: () => getEnrollmentSuggestionsAction(selectedStudentId!, year!),
    enabled: !!selectedStudentId && !!year,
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
      enrollStudentAction({ student_id: selectedStudentId!, section_id: sectionId, academic_year_id: year! }),
    onSuccess: (result) => {
      if (result.success) {
        toast.success(result.message || 'Student enrolled successfully');
        router.push(`/admin/operations/enrollments?year=${year}`);
      } else {
        toast.error(result.error || 'Failed to enroll student');
      }
    },
    onError: () => toast.error('An unexpected error occurred'),
  });

  const selectedStudent = selectedStudentId
    ? allStudents.find(s => s.id === selectedStudentId) ?? null
    : null;

  const selectedYear = allYears.find(y => y.id === year);

  if (yearsQuery.isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
      </div>
    );
  }

  // Step 0: No year selected → force picker
  if (!year || !selectedYear) {
    return (
      <div className="min-h-screen bg-slate-50 p-6">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-4 mb-6">
            <Link
              href="/admin/operations/enrollments"
              className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-xl font-semibold text-slate-900">New Enrollment</h1>
              <p className="text-sm text-slate-500">Select an academic year first</p>
            </div>
          </div>

          {allYears.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-8 text-center">
              <Calendar className="h-12 w-12 text-slate-300 mx-auto mb-3" />
              <p className="text-sm text-slate-500">No academic years configured yet.</p>
              <Link
                href="/admin/academic/setup/years"
                className="inline-flex items-center text-sm font-medium text-indigo-600 hover:text-indigo-700 mt-3"
              >
                Create Academic Year
              </Link>
            </div>
          ) : (
            <div className="grid gap-3">
              {allYears.map((y) => {
                const isActive = y.status === 'REGISTRATION' || y.status === 'ACTIVE';
                return (
                  <Link
                    key={y.id}
                    href={`/admin/operations/enrollments/new?year=${y.id}${preselectedStudentId ? `&student=${preselectedStudentId}` : ''}${preselectedSectionId ? `&section=${preselectedSectionId}` : ''}`}
                    className={`flex items-center justify-between rounded-lg border bg-white px-5 py-4 transition-all hover:shadow-sm group ${
                      isActive ? 'border-indigo-200 hover:border-indigo-400' : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex flex-col">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-slate-900">{y.label}</span>
                          {y.is_current && (
                            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">Current</span>
                          )}
                        </div>
                        <span className={`inline-flex mt-1 text-[10px] font-medium ${phaseBadgeColor(y.status)}`}>
                          {y.status ?? 'Unknown'}
                        </span>
                      </div>
                    </div>
                    <ChevronRight size={16} className="text-slate-300 group-hover:translate-x-0.5 transition-transform" />
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Year selected — show header with the chosen year
  return (
    <div className="min-h-screen bg-slate-50">
      <div className="border-b border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center gap-4">
            <Link
              href={`/admin/operations/enrollments/new${year ? `?year=${year}` : ''}`}
              className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <nav className="flex items-center gap-2 text-sm text-slate-500">
              <LayoutGrid className="h-4 w-4" />
              <Link href={`/admin/operations${year ? `?year=${year}` : ''}`} className="hover:text-slate-700">Operations</Link>
              <ChevronRight className="h-3 w-3" />
              <Link href={`/admin/operations/enrollments${year ? `?year=${year}` : ''}`} className="hover:text-slate-700">Enrollments</Link>
              <ChevronRight className="h-3 w-3" />
              <span className="text-slate-900 font-semibold">New Enrollment</span>
            </nav>
            <div className="ml-auto flex items-center gap-2 text-xs text-slate-500">
              <Calendar className="h-3.5 w-3.5" />
              <span>{selectedYear.label}</span>
              <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-medium ${phaseBadgeColor(selectedYear.status)}`}>
                {selectedYear.status}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-6 py-6">
        {/* Step 1: Select Student */}
        {!selectedStudentId && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-3 bg-indigo-100 rounded-full">
                <Users className="h-6 w-6 text-indigo-600" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-slate-800">Select Student</h2>
                <p className="text-sm text-slate-500">Search for the student to enroll</p>
              </div>
            </div>

            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={studentQuery}
                onChange={(e) => setStudentQuery(e.target.value)}
                placeholder="Search by name or student ID..."
                className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {studentsQuery.isLoading && (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
              </div>
            )}

            {students.length > 0 && (
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {students.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setSelectedStudentId(s.id)}
                    className="w-full flex items-center gap-3 p-3 rounded-lg border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/30 transition-all text-left"
                  >
                    <div className="h-9 w-9 rounded-full bg-indigo-50 flex items-center justify-center text-sm font-medium text-indigo-600">
                      {s.first_name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-slate-900 truncate">
                        {s.first_name} {s.father_name} {s.grand_father_name || ''}
                      </p>
                      <p className="text-xs text-slate-500">ID: {s.student_id}</p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-300 shrink-0" />
                  </button>
                ))}
              </div>
            )}

            {studentQuery && !studentsQuery.isLoading && students.length === 0 && (
              <div className="text-center py-8">
                <p className="text-sm text-slate-500 mb-3">
                  No students found matching &ldquo;{studentQuery}&rdquo;
                </p>
                <Link
                  href={`/admin/academic/students/new?redirect=${encodeURIComponent(`/admin/operations/enrollments/new?year=${year}`)}`}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Register a new student first
                </Link>
              </div>
            )}
          </div>
        )}

        {/* Step 2: Enrollment Form */}
        {selectedStudentId && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-emerald-100 rounded-full">
                  <GraduationCap className="h-6 w-6 text-emerald-600" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-slate-800">Enroll Student</h2>
                  <p className="text-sm text-slate-500">Select a section for enrollment</p>
                </div>
              </div>
              <button
                onClick={() => { setSelectedStudentId(null); setSelectedSectionId(''); }}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                title="Change student"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-2 mb-4 text-xs text-slate-500">
              <Calendar className="h-3.5 w-3.5" />
              <span>Academic Year: <strong>{selectedYear.label}</strong></span>
              <span className={`inline-flex px-1.5 py-0.5 rounded text-[10px] font-medium ${phaseBadgeColor(selectedYear.status)}`}>
                {selectedYear.status}
              </span>
            </div>

            <div className="p-4 bg-slate-50 rounded-lg mb-6">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-full bg-indigo-50 flex items-center justify-center text-sm font-medium text-indigo-600">
                  {selectedStudent?.first_name?.charAt(0) || '?'}
                </div>
                <div>
                  <p className="font-medium text-slate-900">
                    {selectedStudent?.first_name} {selectedStudent?.father_name}
                  </p>
                  <p className="text-sm text-slate-500">
                    ID: {selectedStudent?.student_id}
                  </p>
                </div>
              </div>
            </div>

            {suggestionQuery.isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
                <span className="ml-2 text-slate-500">Loading available sections...</span>
              </div>
            ) : suggestion?.availableGrades && suggestion.availableGrades.length > 0 ? (
              <div className="space-y-4">
                <label className="text-sm font-semibold text-slate-700">Select Section</label>
                {suggestion.availableGrades.map((grade) => {
                  const hasSections = grade.sections.length > 0;
                  return (
                    <div key={grade.id} className="space-y-2">
                      <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
                        <School className="h-4 w-4" />
                        {grade.level_name}
                        {grade.isRecommended && (
                          <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-xs rounded">Recommended</span>
                        )}
                      </div>
                      {hasSections ? (
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                          {grade.sections.map((section) => (
                            <button
                              key={section.id}
                              type="button"
                              onClick={() => setSelectedSectionId(section.id)}
                              className={`p-3 border rounded-lg text-left transition-all cursor-pointer ${
                                selectedSectionId === section.id
                                  ? 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-200'
                                  : 'border-slate-200 hover:border-slate-300'
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-medium text-slate-900">Section {section.label}</span>
                                {selectedSectionId === section.id && (
                                  <CheckCircle className="h-4 w-4 text-emerald-600" />
                                )}
                              </div>
                              <div className="text-xs text-slate-500 mt-1">
                                {section.current_students}/{section.max_capacity} students
                              </div>
                              {section.status === 'Near Full' && (
                                <div className="text-xs text-amber-600 mt-1">Almost full</div>
                              )}
                              {section.status === 'Over Capacity' && (
                                <div className="text-xs text-red-600 mt-1">Full</div>
                              )}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400 pl-1">
                          No sections created for this grade in the current academic year.
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-md">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-amber-600" />
                  <p className="text-sm text-amber-800">
                    {suggestion?.message || 'No sections available for enrollment.'}
                  </p>
                </div>
              </div>
            )}

            <div className="flex justify-between mt-8 pt-4 border-t border-slate-100">
              <button
                onClick={() => { setSelectedStudentId(null); setSelectedSectionId(''); }}
                className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                Change Student
              </button>
              <button
                onClick={() => enrollMutation.mutate(selectedSectionId)}
                disabled={!selectedSectionId || enrollMutation.isPending}
                className="inline-flex items-center gap-2 px-6 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {enrollMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {enrollMutation.isPending ? 'Enrolling...' : 'Enroll Student'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
