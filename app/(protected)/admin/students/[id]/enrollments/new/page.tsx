'use client';

import React, { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import { getStudentWithGuardiansAction } from '@/modules/student/actions/student.actions';
import { enrollStudentAction, getEnrollmentSuggestionsAction } from '@/modules/enrollment/actions/enrollment.actions';
import type { StudentWithGuardians } from '@/modules/student/types/student.types';
import type { EnrollmentSuggestion } from '@/modules/enrollment/types/enrollment.types';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Card } from '@/shared/components/ui/card';
import {
  ChevronRight,
  LayoutGrid,
  Loader2,
  GraduationCap,
  Users,
  ArrowLeft,
  CheckCircle,
  AlertCircle,
  School,
} from 'lucide-react';

export default function NewEnrollmentPage() {
  const params = useParams();
  const router = useRouter();
  const studentId = params.id as string;

  const [selectedSectionId, setSelectedSectionId] = useState<string>('');
  const [isConfirmed, setIsConfirmed] = useState(false);

  const { data: studentResult, isLoading: studentLoading } = useQuery({
    queryKey: ['student', studentId],
    queryFn: () => getStudentWithGuardiansAction(studentId),
    enabled: !!studentId,
  });

  const { data: suggestionResult, isLoading: suggestionLoading } = useQuery({
    queryKey: ['enrollment-suggestions', studentId],
    queryFn: () => getEnrollmentSuggestionsAction(studentId),
    enabled: !!studentId,
  });

  const enrollMutation = useMutation({
    mutationFn: (sectionId: string) => 
      enrollStudentAction({ student_id: studentId, section_id: sectionId }),
    onSuccess: (result) => {
      if (result.success) {
        toast.success(result.message || 'Student enrolled successfully');
        router.push(`/admin/students/${studentId}/enrollments`);
      } else {
        toast.error(result.error || 'Failed to enroll student');
      }
    },
    onError: () => {
      toast.error('An unexpected error occurred');
    },
  });

  const student: StudentWithGuardians | null = studentResult?.success
    ? (studentResult.data as StudentWithGuardians)
    : null;

  const suggestion: EnrollmentSuggestion | undefined = suggestionResult?.success
    ? suggestionResult.data
    : undefined;

  if (studentLoading || suggestionLoading) {
    return (
      <div className="flex items-center justify-center h-full min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
      </div>
    );
  }

  if (!student) {
    return (
      <div className="flex flex-col items-center justify-center h-full min-h-[400px]">
        <p className="text-red-500 font-medium">Student not found</p>
      </div>
    );
  }

  const handleEnroll = () => {
    if (!selectedSectionId) {
      toast.error('Please select a section');
      return;
    }
    enrollMutation.mutate(selectedSectionId);
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 min-h-screen font-sans text-slate-900">
      <div className="bg-white border-b px-6 py-3 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-slate-500 text-sm">
            <LayoutGrid className="h-4 w-4" />
            <Link href="/admin/students" className="hover:text-slate-900">Admin</Link>
            <ChevronRight className="h-3 w-3" />
            <Link href="/admin/students" className="hover:text-slate-900">Students</Link>
            <ChevronRight className="h-3 w-3" />
            <Link href={`/admin/students/${studentId}/profile`} className="hover:text-slate-900">
              {student.first_name} {student.father_name}
            </Link>
            <ChevronRight className="h-3 w-3" />
            <Link href={`/admin/students/${studentId}/enrollments`} className="hover:text-slate-900">Enrollments</Link>
            <ChevronRight className="h-3 w-3" />
            <span className="text-slate-900 font-semibold">New Enrollment</span>
          </div>
        </div>
      </div>

      <div className="flex-1 p-6 max-w-3xl mx-auto w-full">
        <Card className="p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-emerald-100 rounded-full">
              <GraduationCap className="h-6 w-6 text-emerald-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-800">Enroll Student</h2>
              <p className="text-sm text-slate-500">
                Select a section to enroll {student.first_name} for the current academic year
              </p>
            </div>
          </div>

          <div className="p-4 bg-slate-50 rounded-lg mb-6">
            <div className="flex items-center gap-3">
              <Users className="h-5 w-5 text-slate-400" />
              <div>
                <p className="font-medium text-slate-900">
                  {student.first_name} {student.father_name} {student.grand_father_name}
                </p>
                <p className="text-sm text-slate-500">ID: {student.student_id_string}</p>
              </div>
            </div>
          </div>

          {!suggestion?.isNewStudent && suggestion?.previousStatus && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-md mb-6">
              <p className="text-sm text-blue-800">
                <strong>Previous Enrollment:</strong> {suggestion.previousStatus} in Grade {suggestion.recommendedGradeName}
              </p>
            </div>
          )}

          {suggestion?.availableGrades && suggestion.availableGrades.length > 0 ? (
            <div className="space-y-4">
              <label className="text-sm font-semibold text-slate-700">
                Select Section *
              </label>
              
              {suggestion.availableGrades.map((grade) => (
                <div key={grade.id} className="space-y-2">
                  <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
                    <School className="h-4 w-4" />
                    {grade.level_name}
                    {grade.isRecommended && (
                      <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-xs rounded">
                        Recommended
                      </span>
                    )}
                  </div>
                  
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {grade.sections.map((section) => (
                      <button
                        key={section.id}
                        type="button"
                        onClick={() => setSelectedSectionId(section.id)}
                        className={`p-3 border rounded-lg text-left transition-all ${
                          selectedSectionId === section.id
                            ? 'border-emerald-500 bg-emerald-50'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-slate-900">{section.label}</span>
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
          ) : suggestionLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
              <span className="ml-2 text-slate-500">Loading available sections...</span>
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

          <div className="flex justify-between mt-8">
            <Link href={`/admin/students/${studentId}/enrollments`}>
              <Button variant="outline">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
              </Button>
            </Link>
            <Button
              onClick={handleEnroll}
              disabled={!selectedSectionId || enrollMutation.isPending}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              {enrollMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Enroll Student
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}