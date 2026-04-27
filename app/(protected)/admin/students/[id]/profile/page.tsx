'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { getStudentWithGuardiansAction } from '@/modules/student/actions/student.actions';
import type { StudentWithGuardians } from '@/modules/student/types/student.types';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import {
  ChevronRight,
  LayoutGrid,
  Loader2,
  User,
  Phone,
  MapPin,
  Calendar,
  Shield,
  GraduationCap,
  Edit,
  History,
  Plus,
} from 'lucide-react';

export default function StudentProfilePage() {
  const params = useParams();
  const router = useRouter();
  const studentId = params.id as string;

  const { data: studentResult, isLoading, isError, refetch } = useQuery({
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

  if (isError || !student) {
    return (
      <div className="flex flex-col items-center justify-center h-full min-h-[400px]">
        <p className="text-red-500 font-medium">Failed to load student</p>
        <Button variant="outline" size="sm" onClick={() => refetch()} className="mt-3">
          Try Again
        </Button>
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
            <span className="text-slate-900 font-semibold">
              {student.first_name} {student.father_name}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/admin/students/${studentId}/enroll`}>
            <Button size="sm" className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700">
              <Plus className="mr-2 h-3 w-3" />
              Enroll
            </Button>
          </Link>
          <Link href={`/admin/students/${studentId}/edit`}>
            <Button variant="outline" size="sm" className="h-8 text-xs">
              <Edit className="mr-2 h-3 w-3" />
              Edit
            </Button>
          </Link>
        </div>
      </div>

      <div className="flex-1 p-6 max-w-5xl mx-auto w-full">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card className="p-6">
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 rounded-full bg-indigo-100 flex items-center justify-center">
                  <User className="h-8 w-8 text-indigo-600" />
                </div>
                <div className="flex-1">
                  <h1 className="text-2xl font-bold text-slate-900">
                    {student.first_name} {student.father_name}
                    {student.grand_father_name && (
                      <span className="text-slate-500"> {student.grand_father_name}</span>
                    )}
                  </h1>
                  <div className="flex items-center gap-3 mt-2">
                    <span className="font-mono text-sm bg-slate-100 px-2 py-1 rounded">
                      {student.student_id_string}
                    </span>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      student.gender === 'Male'
                        ? 'bg-blue-100 text-blue-700'
                        : 'bg-pink-100 text-pink-700'
                    }`}>
                      {student.gender}
                    </span>
                  </div>
                </div>
              </div>
            </Card>

            <Card className="p-6">
              <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
                <User className="h-5 w-5" />
                Personal Information
              </h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-slate-500">Date of Birth</label>
                  <p className="text-sm text-slate-900 mt-1">
                    {student.date_of_birth
                      ? new Date(student.date_of_birth).toLocaleDateString('en-ET', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })
                      : 'Not provided'}
                  </p>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-500">Phone</label>
                  <p className="text-sm text-slate-900 mt-1">
                    {student.phone || 'Not provided'}
                  </p>
                </div>
                <div className="col-span-2">
                  <label className="text-xs font-medium text-slate-500">Address</label>
                  <p className="text-sm text-slate-900 mt-1">
                    {student.address || 'Not provided'}
                  </p>
                </div>
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                  <GraduationCap className="h-5 w-5" />
                  Enrollment History
                </h2>
                <Link href={`/admin/students/${studentId}/enrollments`}>
                  <Button variant="ghost" size="sm" className="h-8 text-xs">
                    <History className="mr-2 h-3 w-3" />
                    View All
                  </Button>
                </Link>
              </div>
              <div className="text-center py-8 text-slate-400">
                <GraduationCap className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No enrollment records found</p>
                <p className="text-xs mt-1">Student needs to be enrolled in an academic year</p>
              </div>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="p-6">
              <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Guardians ({student.guardians?.length || 0})
              </h2>
              {student.guardians && student.guardians.length > 0 ? (
                <div className="space-y-3">
                  {student.guardians.map((guardian, index) => (
                    <div
                      key={index}
                      className="p-3 border border-slate-200 rounded-md bg-slate-50/50"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-sm text-slate-900">
                          {guardian.full_name}
                        </span>
                        {guardian.is_primary && (
                          <span className="px-2 py-0.5 bg-indigo-100 text-indigo-700 text-xs rounded">
                            Primary
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
                        <span className="capitalize">{guardian.relation}</span>
                        {guardian.phone && (
                          <>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              <Phone className="h-3 w-3" />
                              {guardian.phone}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-4 text-slate-400 text-sm">
                  No guardians registered
                </div>
              )}
            </Card>

            <Card className="p-4">
              <h3 className="text-sm font-semibold text-slate-700 mb-3">Quick Actions</h3>
              <div className="space-y-2">
                <Link href={`/admin/students/${studentId}/enroll`}>
                  <Button variant="outline" className="w-full justify-start h-9 text-xs">
                    <Plus className="mr-2 h-3 w-3" />
                    Enroll in Section
                  </Button>
                </Link>
                <Link href={`/admin/students/${studentId}/edit`}>
                  <Button variant="outline" className="w-full justify-start h-9 text-xs">
                    <Edit className="mr-2 h-3 w-3" />
                    Edit Information
                  </Button>
                </Link>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
