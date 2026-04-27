'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { getStudentWithGuardiansAction } from '@/modules/student/actions/student.actions';
import type { StudentWithGuardians } from '@/modules/student/types/student.types';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import {
  ChevronRight,
  LayoutGrid,
  Loader2,
  GraduationCap,
  Plus,
  Calendar,
  BookOpen,
  History,
} from 'lucide-react';

export default function StudentEnrollmentsPage() {
  const params = useParams();
  const studentId = params.id as string;

  const { data: studentResult, isLoading } = useQuery({
    queryKey: ['student', studentId],
    queryFn: () => getStudentWithGuardiansAction(studentId),
    enabled: !!studentId,
  });

  const student: StudentWithGuardians | null = studentResult?.success
    ? (studentResult.data as StudentWithGuardians)
    : null;

  if (isLoading) {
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
            <span className="text-slate-900 font-semibold">Enrollments</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/admin/students/${studentId}/enrollments/new`}>
            <Button size="sm" className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700">
              <Plus className="mr-2 h-3 w-3" />
              New Enrollment
            </Button>
          </Link>
        </div>
      </div>

      <div className="flex-1 p-6 max-w-4xl mx-auto w-full">
        <Card className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
              <History className="h-5 w-5" />
              Enrollment History
            </h2>
          </div>

          <div className="text-center py-16">
            <GraduationCap className="h-16 w-16 mx-auto mb-4 text-slate-200" />
            <h3 className="text-lg font-medium text-slate-700 mb-2">No Enrollment Records</h3>
            <p className="text-sm text-slate-500 mb-6 max-w-md mx-auto">
              This student has not been enrolled in any academic year yet.
              Enroll them to start tracking their academic progress.
            </p>
            <Link href={`/admin/students/${studentId}/enrollments/new`}>
              <Button className="bg-emerald-600 hover:bg-emerald-700">
                <Plus className="mr-2 h-4 w-4" />
                Enroll Student
              </Button>
            </Link>
          </div>
        </Card>

        <Card className="p-6 mt-6">
          <h3 className="text-sm font-semibold text-slate-700 mb-4">What is Enrollment?</h3>
          <div className="space-y-3 text-sm text-slate-600">
            <p>
              <strong>Enrollment</strong> links a student to a specific section (grade + class) 
              for an academic year. Each student needs to be enrolled every year they attend school.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
              <div className="p-4 bg-slate-50 rounded-md">
                <Calendar className="h-6 w-6 text-indigo-600 mb-2" />
                <h4 className="font-medium text-slate-900">Academic Year</h4>
                <p className="text-xs mt-1">Links student to a specific school year</p>
              </div>
              <div className="p-4 bg-slate-50 rounded-md">
                <BookOpen className="h-6 w-6 text-indigo-600 mb-2" />
                <h4 className="font-medium text-slate-900">Section</h4>
                <p className="text-xs mt-1">Assigns student to a grade and class</p>
              </div>
              <div className="p-4 bg-slate-50 rounded-md">
                <GraduationCap className="h-6 w-6 text-indigo-600 mb-2" />
                <h4 className="font-medium text-slate-900">Progress Tracking</h4>
                <p className="text-xs mt-1">Enables marks and assessment recording</p>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
