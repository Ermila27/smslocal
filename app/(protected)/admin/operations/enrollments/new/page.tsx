'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import { getAllStudentsAction } from '@/modules/student/actions/student.actions';
import { enrollStudentAction, getEnrollmentSuggestionsAction } from '@/modules/enrollment/actions/enrollment.actions';
import type { StudentRow } from '@/modules/student/types/student.types';
import type { EnrollmentSuggestion } from '@/modules/enrollment/types/enrollment.types';
import {
  Search, Loader2, Users, ChevronRight, LayoutGrid, ArrowLeft,
  School, CheckCircle, AlertCircle, GraduationCap, Plus, X,
} from 'lucide-react';

export default function NewEnrollmentPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const year = searchParams.get('year');
  const preselectedStudentId = searchParams.get('student');

  const [studentQuery, setStudentQuery] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(preselectedStudentId);
  const [selectedSectionId, setSelectedSectionId] = useState('');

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
    queryKey: ['enrollment-suggestions', selectedStudentId],
    queryFn: () => getEnrollmentSuggestionsAction(selectedStudentId!),
    enabled: !!selectedStudentId,
  });

  const enrollMutation = useMutation({
    mutationFn: (sectionId: string) =>
      enrollStudentAction({ student_id: selectedStudentId!, section_id: sectionId }),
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

  const suggestion: EnrollmentSuggestion | undefined = suggestionQuery.data?.success
    ? suggestionQuery.data.data
    : undefined;

  const selectedStudent = selectedStudentId
    ? allStudents.find(s => s.id === selectedStudentId) ?? null
    : null;

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="border-b border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center gap-4">
            <Link
              href={`/admin/operations/enrollments${year ? `?year=${year}` : ''}`}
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
              <div className="text-center py-8 text-sm text-slate-500">
                No students found matching &ldquo;{studentQuery}&rdquo;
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
                {suggestion.availableGrades.map((grade) => (
                  <div key={grade.id} className="space-y-2">
                    <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
                      <School className="h-4 w-4" />
                      {grade.level_name}
                      {grade.isRecommended && (
                        <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-xs rounded">Recommended</span>
                      )}
                    </div>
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
                  </div>
                ))}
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
