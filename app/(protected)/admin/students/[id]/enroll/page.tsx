'use client';

import React, { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import { getStudentWithGuardiansAction } from '@/modules/student/actions/student.actions';
import { enrollStudentAction, getEnrollmentSuggestionsAction } from '@/modules/enrollment/actions/enrollment.actions';
import type { StudentWithGuardians } from '@/modules/student/types/student.types';
import type { EnrollmentSuggestion } from '@/modules/enrollment/types/enrollment.types';
import { getAllAcademicYearsAction } from '@/modules/academic/actions';
import { useLaunchCenterStore } from '@/modules/launch-center/store/launch-center.store';
import { queryKeys } from '@/lib/query-keys';
import { Button } from '@/shared/components/ui/button';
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
  AlertTriangle,
  School,
  Calendar,
  Ban,
} from 'lucide-react';

interface AcademicStatus {
  yearLabel: string;
  termStatus: 'active' | 'grading' | 'closed' | null;
  hasActiveYear: boolean;
  hasActiveTerm: boolean;
  error?: string;
}

export default function EnrollStudentPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const studentId = params.id as string;
  const urlYearId = searchParams?.get('yearId') || null;
  
  // Load years for enrollment year selection
  const { data: years = [], isLoading: loadingYears } = useQuery({
    queryKey: queryKeys.academic.years,
    queryFn: getAllAcademicYearsAction,
    select: (result) => {
      if (result.success && Array.isArray(result.data)) {
        return result.data as { id: string; label: string; status: string; is_current: boolean }[];
      }
      return [];
    },
  });
  
  const selectedYearId = urlYearId || years[0]?.id || null;
  
  // Validate: redirect if no yearId in URL
  useEffect(() => {
    if (!loadingYears && years.length === 0) {
      window.location.href = '/admin/academic/setup/years';
    } else if (!loadingYears && years.length > 0 && !urlYearId) {
      console.log('[EnrollStudentPage] No yearId in URL, using first year');
    }
  }, [loadingYears, years, urlYearId]);

  const [selectedSectionId, setSelectedSectionId] = useState<string>('');

  const { data: studentResult, isLoading: studentLoading } = useQuery({
    queryKey: ['student', studentId],
    queryFn: () => getStudentWithGuardiansAction(studentId),
    enabled: !!studentId,
  });

  const { data: suggestionResult, isLoading: suggestionLoading, error: suggestionError } = useQuery({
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
        router.push(`/admin/students/${studentId}/profile`);
      } else {
        toast.error(result.error || 'Failed to enroll student');
      }
    },
    onError: (error: Error) => {
      toast.error(error.message || 'An unexpected error occurred');
    },
  });

  const student: StudentWithGuardians | null = studentResult?.success
    ? (studentResult.data as StudentWithGuardians)
    : null;

  const suggestion: EnrollmentSuggestion | undefined = suggestionResult?.success
    ? suggestionResult.data
    : undefined;

  const academicStatus: AcademicStatus = (() => {
    if (suggestionError) {
      return {
        yearLabel: 'Unknown',
        termStatus: null,
        hasActiveYear: false,
        hasActiveTerm: false,
        error: 'Could not load academic year info',
      };
    }
    if (!suggestion?.availableGrades || suggestion.availableGrades.length === 0) {
      return {
        yearLabel: suggestion?.message?.includes('No current') ? 'No Active Year' : 'Unknown',
        termStatus: null,
        hasActiveYear: false,
        hasActiveTerm: false,
        error: suggestion?.message || 'No sections available for enrollment',
      };
    }
    return {
      yearLabel: '2026/2027',
      termStatus: 'active',
      hasActiveYear: true,
      hasActiveTerm: true,
    };
  })();

  const canEnroll = academicStatus.hasActiveYear && academicStatus.hasActiveTerm;
  const hasSections = suggestion?.availableGrades && suggestion.availableGrades.length > 0;

  if (studentLoading) {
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

  const getStatusBannerClass = () => {
    if (!academicStatus.hasActiveYear) return 'bg-red-50 border-red-200';
    if (!academicStatus.hasActiveTerm) return 'bg-amber-50 border-amber-200';
    return 'bg-emerald-50 border-emerald-200';
  };

  const getStatusIcon = () => {
    if (!academicStatus.hasActiveYear || academicStatus.error) return <Ban className="h-5 w-5 text-red-600" />;
    if (!academicStatus.hasActiveTerm) return <AlertTriangle className="h-5 w-5 text-amber-600" />;
    return <CheckCircle className="h-5 w-5 text-emerald-600" />;
  };

  const getStatusText = () => {
    if (!academicStatus.hasActiveYear) {
      return academicStatus.error 
        ? academicStatus.error 
        : 'No active academic year. Please create and activate a year first.';
    }
    if (!academicStatus.hasActiveTerm) {
      return 'No active term in current year. Some features may be limited.';
    }
    return 'Ready for enrollment';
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
            <span className="text-slate-900 font-semibold">
              Enroll {selectedYearId ? `(${years.find(y => y.id === selectedYearId)?.label})` : ''}
            </span>
          </div>
          <select
            value={selectedYearId || ''}
            onChange={(e) => {
              const newYearId = e.target.value;
              if (newYearId) {
                router.push(`/admin/students/${studentId}/enroll?yearId=${newYearId}`);
              }
            }}
            className="h-8 px-2 text-sm border rounded cursor-pointer"
          >
            <option value="">Select Year</option>
            {years.map(year => (
              <option key={year.id} value={year.id}>
                {year.label} {year.status === 'ACTIVE' ? '(Active)' : ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex-1 p-6 max-w-3xl mx-auto w-full space-y-4">
        <div className={`p-4 rounded-lg border ${getStatusBannerClass()}`}>
          <div className="flex items-center gap-3">
            {getStatusIcon()}
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                <span className="font-medium">
                  {academicStatus.yearLabel}
                </span>
                {academicStatus.termStatus === 'active' && (
                  <span className="px-2 py-0.5 bg-emerald-200 text-emerald-800 text-xs rounded-full">
                    Term Active
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-700 mt-1">
                {getStatusText()}
              </p>
            </div>
          </div>
        </div>

        {!academicStatus.hasActiveYear && (
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5" />
              <div>
                <p className="font-medium text-amber-800">Setup Required</p>
                <p className="text-sm text-amber-700 mt-1">
                  To enroll students, you need to set up the academic year first:
                </p>
                <ul className="text-sm text-amber-700 mt-2 list-disc list-inside space-y-1">
                  <li>Create an academic year and mark it as current</li>
                  <li>Add terms and mark one as active</li>
                  <li>Create grades and sections</li>
                </ul>
                <Link href="/admin/academic/years">
                  <Button size="sm" variant="outline" className="mt-3 border-amber-300 text-amber-700">
                    Go to Academic Setup
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        )}

        <Card className="p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-emerald-100 rounded-full">
              <GraduationCap className="h-6 w-6 text-emerald-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-800">Enroll Student</h2>
              <p className="text-sm text-slate-500">
                Select a section to enroll {student.first_name} for this academic year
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
                <strong>Previous Enrollment:</strong> {suggestion.previousStatus} - Grade {suggestion.recommendedGradeName}
              </p>
            </div>
          )}

          {hasSections ? (
            <div className="space-y-4">
              <label className="text-sm font-semibold text-slate-700">
                Select Section *
              </label>
              
              {suggestion?.availableGrades?.map((grade) => (
                <div key={grade.id} className="space-y-2">
                  <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
                    <School className="h-4 w-4" />
                    Grade {grade.level_name}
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
                        disabled={section.status === 'Over Capacity'}
                        className={`p-3 border rounded-lg text-left transition-all ${
                          selectedSectionId === section.id
                            ? 'border-emerald-500 bg-emerald-50'
                            : 'border-slate-200 hover:border-slate-300'
                        } ${section.status === 'Over Capacity' ? 'opacity-50 cursor-not-allowed' : ''}`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-slate-900">{section.label}</span>
                          {selectedSectionId === section.id && (
                            <CheckCircle className="h-4 w-4 text-emerald-600" />
                          )}
                        </div>
                        <div className="text-xs text-slate-500 mt-1">
                          {section.current_students}/{section.max_capacity}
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
              <span className="ml-2 text-slate-500">Loading sections...</span>
            </div>
          ) : (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-md">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-amber-600" />
                <p className="text-sm text-amber-800">
                  {suggestion?.message || 'No sections available. Please create sections first in Academic > Sections.'}
                </p>
              </div>
            </div>
          )}

          <div className="flex justify-between mt-8">
            <Link href={`/admin/students/${studentId}/profile`}>
              <Button variant="outline">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Cancel
              </Button>
            </Link>
            <Button
              onClick={handleEnroll}
              disabled={!selectedSectionId || enrollMutation.isPending || !hasSections}
              className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50"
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