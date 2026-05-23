'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { getStudentWithGuardiansAction } from '@/modules/student/actions/student.actions';
import { queryKeys } from '@/lib/query-keys';
import { Button } from '@/shared/components/ui/button';
import {
  ArrowLeft,
  RefreshCw,
  User,
  Phone,
  MapPin,
  Calendar,
  Shield,
  GraduationCap,
  Edit,
  Plus,
  BookOpen,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

export default function StudentProfilePage() {
  const params = useParams();
  const studentId = params.id as string;

  const { data: student, isLoading, isError, refetch } = useQuery({
    queryKey: queryKeys.academic.students.detail(studentId),
    queryFn: async () => {
      const res = await getStudentWithGuardiansAction(studentId);
      if (!res.success || !res.data) {
        throw new Error(res.error?.message || 'Student not found');
      }
      return res.data;
    },
    enabled: !!studentId,
  });

  const formatDate = (date: string | null) => {
    if (!date) return 'Not provided';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  if (isLoading) {
    return <ProfileSkeleton />;
  }

  if (isError || !student) {
    return <ProfileError onRetry={refetch} />;
  }

  return (
    <div className="space-y-6 p-6">
      {/* Back link */}
      <div>
        <Link
          href="/admin/academic/students"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Students
        </Link>
      </div>

      {/* Header Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="flex items-start gap-5">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-indigo-50 border border-indigo-100">
              <User className="h-7 w-7 text-indigo-600" />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl font-bold text-slate-900">
                {student.first_name} {student.father_name}
                {student.grand_father_name && (
                  <span className="text-slate-400 font-normal"> {student.grand_father_name}</span>
                )}
              </h1>
              <div className="flex items-center gap-2 mt-1.5">
                <code className="text-xs px-2 py-0.5 rounded font-mono bg-indigo-50 text-indigo-700 border border-indigo-200">
                  {student.student_id}
                </code>
                <span className="text-xs text-slate-300">•</span>
                <span className="text-xs text-slate-500 capitalize">{student.gender?.toLowerCase() || 'Not specified'}</span>
              </div>
            </div>
          </div>

          <div className="flex gap-3 shrink-0">
            <Link href={`/admin/operations/enrollments/new?student=${studentId}`}>
              <Button size="sm" className="h-8 px-3 text-xs font-medium cursor-pointer bg-indigo-600 hover:bg-indigo-700">
                <Plus className="mr-1.5 h-3 w-3" />
                Enroll
              </Button>
            </Link>
            <Link href={`/admin/academic/students/${studentId}/edit`}>
              <Button variant="outline" size="sm" className="h-8 px-3 text-xs font-medium cursor-pointer">
                <Edit className="mr-1.5 h-3 w-3" />
                Edit
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-5">
          {/* Personal Information Card */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="border-b border-slate-200 px-6 py-4">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <User className="h-4 w-4 text-indigo-600" />
                Personal Information
              </h2>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <InfoItem label="Full Name" value={`${student.first_name} ${student.father_name}${student.grand_father_name ? ` ${student.grand_father_name}` : ''}`} />
                <InfoItem label="Student ID" value={student.student_id} mono />
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Date of Birth</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <p className="text-sm font-semibold text-slate-800">{formatDate(student.date_of_birth)}</p>
                  </div>
                </div>
                <InfoItem label="Gender" value={student.gender?.toLowerCase() || 'Not specified'} />
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Phone</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <p className="text-sm font-semibold text-slate-800">{student.phone || '—'}</p>
                  </div>
                </div>
                <div className="md:col-span-2">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Address</p>
                  <div className="flex items-start gap-2 mt-1">
                    <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                    <p className="text-sm font-semibold text-slate-800">{student.address || '—'}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Enrollment History Card */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="border-b border-slate-200 px-6 py-4 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-indigo-600" />
                Enrollment History
              </h2>
              <Link href={`/admin/operations/enrollments?student=${studentId}`}>
                <Button variant="ghost" size="sm" className="h-7 text-[10px] font-medium cursor-pointer">
                  View All
                </Button>
              </Link>
            </div>
            <div className="py-12 text-center">
              <div className="h-12 w-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-3">
                <BookOpen className="h-5 w-5 text-slate-400" />
              </div>
              <p className="text-sm font-semibold text-slate-500">No enrollment records</p>
              <p className="text-xs text-slate-400 mt-1">Student needs to be enrolled in an academic year</p>
              <Link href={`/admin/operations/enrollments/new?student=${studentId}`}>
                <Button variant="outline" size="sm" className="mt-4 h-8 text-xs cursor-pointer">
                  <Plus className="mr-1.5 h-3 w-3" />
                  Enroll Now
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="space-y-5">
          {/* Guardians Card */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="border-b border-slate-200 px-6 py-4">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Shield className="h-4 w-4 text-indigo-600" />
                Guardians
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 ml-1">
                  {student.guardians?.length || 0}
                </span>
              </h2>
            </div>
            <div className="p-4">
              {student.guardians && student.guardians.length > 0 ? (
                <div className="space-y-3">
                  {student.guardians.map((guardian, index) => (
                    <div key={index} className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-slate-800">
                          {guardian.first_name} {guardian.last_name}
                        </span>
                        {guardian.is_primary && (
                          <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                            Primary
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-xs">
                        <span className="text-slate-500 capitalize">{guardian.relation_type?.replace('_', ' ') || 'Guardian'}</span>
                        {guardian.phone && (
                          <>
                            <span className="text-slate-300">•</span>
                            <span className="flex items-center gap-1 text-slate-500">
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
                <div className="text-center py-6">
                  <div className="h-10 w-10 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-2">
                    <Shield className="h-4 w-4 text-slate-400" />
                  </div>
                  <p className="text-xs font-semibold text-slate-500">No guardians registered</p>
                </div>
              )}
            </div>
          </div>

          {/* Quick Actions Card */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="border-b border-slate-200 px-6 py-4">
              <h2 className="text-sm font-bold text-slate-900">Quick Actions</h2>
            </div>
            <div className="p-4 space-y-2">
              <Link href={`/admin/operations/enrollments/new?student=${studentId}`}>
                <Button variant="outline" className="w-full justify-start h-9 text-sm font-normal cursor-pointer">
                  <Plus className="mr-2 h-3.5 w-3.5 text-indigo-600" />
                  Enroll in Section
                </Button>
              </Link>
              <Link href={`/admin/academic/students/${studentId}/edit`}>
                <Button variant="outline" className="w-full justify-start h-9 text-sm font-normal cursor-pointer">
                  <Edit className="mr-2 h-3.5 w-3.5 text-indigo-600" />
                  Edit Information
                </Button>
              </Link>
              <Link href={`/admin/academic/students/${studentId}/transcript`}>
                <Button variant="outline" className="w-full justify-start h-9 text-sm font-normal cursor-pointer">
                  <GraduationCap className="mr-2 h-3.5 w-3.5 text-indigo-600" />
                  View Transcript
                </Button>
              </Link>
            </div>
          </div>

          {/* Status Card */}
          <div className="rounded-xl border border-slate-200 bg-indigo-50/50 p-5">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle2 className="h-3.5 w-3.5 text-indigo-600" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Status</span>
            </div>
            <p className="text-sm font-bold text-slate-900">Active Student</p>
            <p className="text-xs text-slate-400 mt-1">ID: {student.student_id}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <div className="animate-pulse space-y-6 p-6">
      <div className="flex items-center gap-3">
        <div className="h-8 w-8 bg-slate-200 rounded-lg" />
        <div className="h-5 w-40 bg-slate-200 rounded" />
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-start gap-5">
          <div className="h-16 w-16 rounded-full bg-slate-200 shrink-0" />
          <div className="flex-1 space-y-3">
            <div className="h-7 w-64 bg-slate-200 rounded" />
            <div className="h-4 w-32 bg-slate-200 rounded" />
          </div>
          <div className="flex gap-3 shrink-0">
            <div className="h-8 w-20 bg-slate-200 rounded-lg" />
            <div className="h-8 w-20 bg-slate-200 rounded-lg" />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="h-5 w-40 bg-slate-200 rounded mb-5" />
            <div className="grid grid-cols-2 gap-5">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className={`space-y-1 ${i >= 4 ? 'md:col-span-2' : ''}`}>
                  <div className="h-3 w-20 bg-slate-200 rounded" />
                  <div className="h-4 w-40 bg-slate-200 rounded" />
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="h-5 w-40 bg-slate-200 rounded mb-4" />
            <div className="flex flex-col items-center py-8">
              <div className="h-12 w-12 bg-slate-200 rounded-full mb-3" />
              <div className="h-4 w-36 bg-slate-200 rounded mb-2" />
              <div className="h-3 w-48 bg-slate-200 rounded" />
            </div>
          </div>
        </div>
        <div className="space-y-5">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="h-5 w-24 bg-slate-200 rounded mb-4" />
            <div className="space-y-3">
              {Array.from({ length: 2 }).map((_, i) => (
                <div key={i} className="p-3 rounded-lg bg-slate-50">
                  <div className="h-4 w-32 bg-slate-200 rounded mb-2" />
                  <div className="h-3 w-24 bg-slate-200 rounded" />
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="h-5 w-24 bg-slate-200 rounded mb-4" />
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-9 bg-slate-200 rounded-lg" />
              ))}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-indigo-50/50 p-5">
            <div className="h-4 w-16 bg-slate-200 rounded mb-3" />
            <div className="h-5 w-28 bg-slate-200 rounded mb-2" />
            <div className="h-3 w-20 bg-slate-200 rounded" />
          </div>
        </div>
      </div>
    </div>
  );
}

function ProfileError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-20">
      <div className="h-12 w-12 rounded-full bg-red-50 border border-red-200 flex items-center justify-center mb-4">
        <AlertCircle className="h-6 w-6 text-red-500" />
      </div>
      <p className="text-sm font-semibold text-slate-900">Failed to load student profile</p>
      <p className="text-xs text-slate-500 mt-1 mb-4">The student may not exist or you lack permissions.</p>
      <button
        onClick={onRetry}
        className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
      >
        <RefreshCw className="h-3.5 w-3.5" />
        Retry
      </button>
    </div>
  );
}

function InfoItem({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{label}</p>
      <p className={`mt-0.5 text-sm font-semibold text-slate-800 ${mono ? 'font-mono' : ''}`}>{value}</p>
    </div>
  );
}
