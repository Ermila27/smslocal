'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { getStudentWithGuardiansAction } from '@/modules/student/actions/student.actions';
import type { StudentWithGuardians } from '@/modules/student/types/student.types';
import { Button } from '@/shared/components/ui/button';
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
  Mail,
  IdCard,
  BookOpen,
  Clock,
  CheckCircle2,
  AlertCircle,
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
      <div className="flex items-center justify-center h-[calc(100vh-200px)]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin" style={{ color: 'var(--color-primary)' }} />
          <p className="text-sm text-slate-400">Loading student profile...</p>
        </div>
      </div>
    );
  }

  if (isError || !student) {
    return (
      <div className="flex flex-col items-center justify-center h-[calc(100vh-200px)]">
        <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mb-4">
          <AlertCircle className="h-8 w-8 text-red-500" />
        </div>
        <p className="text-slate-600 font-medium">Failed to load student profile</p>
        <p className="text-sm text-slate-400 mt-1">The student may not exist or you lack permissions</p>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={() => refetch()} 
          className="mt-4 cursor-pointer"
        >
          Try Again
        </Button>
      </div>
    );
  }

  // Helper to format date
  const formatDate = (date: string | null) => {
    if (!date) return 'Not provided';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--color-background)' }}>
      {/* Header Bar - Clean */}
      <div className="sticky top-0 z-20 border-b shadow-sm" style={{ backgroundColor: 'var(--color-card)', borderColor: 'var(--color-border)' }}>
        <div className="px-6 py-3 flex items-center justify-between">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-sm">
            <LayoutGrid className="h-4 w-4" style={{ color: 'var(--color-sidebar-text)' }} />
            <Link 
              href="/admin/students" 
              className="hover:opacity-70 transition-opacity"
              style={{ color: 'var(--color-sidebar-text)' }}
            >
              Students
            </Link>
            <ChevronRight className="h-3 w-3" style={{ color: 'var(--color-sidebar-text)' }} />
            <span className="font-medium" style={{ color: 'var(--color-foreground)' }}>
              {student.first_name} {student.father_name}
            </span>
          </div>
          
          {/* Actions */}
          <div className="flex items-center gap-2">
            <Link href={`/admin/students/${studentId}/enroll`}>
              <Button 
                size="sm" 
                className="h-8 px-3 text-xs font-medium cursor-pointer"
                style={{ backgroundColor: 'var(--color-primary)' }}
              >
                <Plus className="mr-1.5 h-3 w-3" />
                Enroll
              </Button>
            </Link>
            <Link href={`/admin/students/${studentId}/edit`}>
              <Button 
                variant="outline" 
                size="sm" 
                className="h-8 px-3 text-xs font-medium cursor-pointer"
              >
                <Edit className="mr-1.5 h-3 w-3" />
                Edit
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="px-6 py-6 max-w-6xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Left Column - Main Info */}
          <div className="lg:col-span-2 space-y-5">
            
            {/* Profile Header Card */}
            <div className="rounded-xl border shadow-sm overflow-hidden" style={{ backgroundColor: 'var(--color-card)', borderColor: 'var(--color-border)' }}>
              <div className="p-5 flex items-start gap-5">
                {/* Avatar */}
                <div className="w-16 h-16 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: 'rgba(99, 102, 241, 0.1)' }}>
                  <User className="h-7 w-7" style={{ color: 'var(--color-primary)' }} />
                </div>
                
                {/* Info */}
                <div className="flex-1 min-w-0">
                  <h1 className="text-xl font-bold" style={{ color: 'var(--color-foreground)' }}>
                    {student.first_name} {student.father_name}
                    {student.grand_father_name && (
                      <span className="text-slate-400 font-normal"> {student.grand_father_name}</span>
                    )}
                  </h1>
                  
                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    <code className="text-xs px-2 py-0.5 rounded font-mono" style={{ backgroundColor: 'rgba(99, 102, 241, 0.05)', color: 'var(--color-primary)' }}>
                      {student.student_id}
                    </code>
                    <span className="text-xs text-slate-300">•</span>
                    <span className="text-xs text-slate-500 capitalize">{student.gender?.toLowerCase() || 'Not specified'}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Personal Information Card */}
            <div className="rounded-xl border shadow-sm overflow-hidden" style={{ backgroundColor: 'var(--color-card)', borderColor: 'var(--color-border)' }}>
              <div className="px-5 py-3 border-b flex items-center gap-2" style={{ borderColor: 'var(--color-border)' }}>
                <User className="h-4 w-4" style={{ color: 'var(--color-primary)' }} />
                <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-foreground)' }}>
                  Personal Information
                </h2>
              </div>
              
              <div className="p-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Full Name</p>
                    <p className="text-sm font-medium mt-1" style={{ color: 'var(--color-foreground)' }}>
                      {student.first_name} {student.father_name} {student.grand_father_name || ''}
                    </p>
                  </div>
                  
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Student ID</p>
                    <p className="text-sm font-mono mt-1" style={{ color: 'var(--color-foreground)' }}>
                      {student.student_id}
                    </p>
                  </div>
                  
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Date of Birth</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      <p className="text-sm" style={{ color: 'var(--color-foreground)' }}>
                        {formatDate(student.date_of_birth)}
                      </p>
                    </div>
                  </div>
                  
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Gender</p>
                    <p className="text-sm mt-1 capitalize" style={{ color: 'var(--color-foreground)' }}>
                      {student.gender?.toLowerCase() || 'Not specified'}
                    </p>
                  </div>
                  
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Phone</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Phone className="h-3.5 w-3.5 text-slate-400" />
                      <p className="text-sm" style={{ color: 'var(--color-foreground)' }}>
                        {student.phone || '—'}
                      </p>
                    </div>
                  </div>
                  
                  <div className="md:col-span-2">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Address</p>
                    <div className="flex items-start gap-2 mt-1">
                      <MapPin className="h-3.5 w-3.5 text-slate-400 mt-0.5" />
                      <p className="text-sm" style={{ color: 'var(--color-foreground)' }}>
                        {student.address || '—'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Enrollment History Card */}
            <div className="rounded-xl border shadow-sm overflow-hidden" style={{ backgroundColor: 'var(--color-card)', borderColor: 'var(--color-border)' }}>
              <div className="px-5 py-3 border-b flex items-center justify-between" style={{ borderColor: 'var(--color-border)' }}>
                <div className="flex items-center gap-2">
                  <GraduationCap className="h-4 w-4" style={{ color: 'var(--color-primary)' }} />
                  <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-foreground)' }}>
                    Enrollment History
                  </h2>
                </div>
                <Link href={`/admin/operations/enrollments?student=${studentId}`}>
                  <Button variant="ghost" size="sm" className="h-7 text-[10px] font-medium cursor-pointer">
                    <History className="mr-1 h-3 w-3" />
                    View All
                  </Button>
                </Link>
              </div>
              
              <div className="p-8 text-center">
                <div className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3" style={{ backgroundColor: 'rgba(99, 102, 241, 0.05)' }}>
                  <BookOpen className="h-5 w-5" style={{ color: 'var(--color-sidebar-text)' }} />
                </div>
                <p className="text-sm" style={{ color: 'var(--color-sidebar-text)' }}>
                  No enrollment records
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Student needs to be enrolled in an academic year
                </p>
                <Link href={`/admin/operations/enrollments/new?student=${studentId}`}>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="mt-4 h-8 text-xs cursor-pointer"
                  >
                    <Plus className="mr-1.5 h-3 w-3" />
                    Enroll Now
                  </Button>
                </Link>
              </div>
            </div>
          </div>

          {/* Right Column - Sidebar */}
          <div className="space-y-5">
            
            {/* Guardians Card */}
            <div className="rounded-xl border shadow-sm overflow-hidden" style={{ backgroundColor: 'var(--color-card)', borderColor: 'var(--color-border)' }}>
              <div className="px-5 py-3 border-b flex items-center gap-2" style={{ borderColor: 'var(--color-border)' }}>
                <Shield className="h-4 w-4" style={{ color: 'var(--color-primary)' }} />
                <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-foreground)' }}>
                  Guardians
                </h2>
                <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full" style={{ backgroundColor: 'rgba(99, 102, 241, 0.1)', color: 'var(--color-primary)' }}>
                  {student.guardians?.length || 0}
                </span>
              </div>
              
              <div className="p-4">
                {student.guardians && student.guardians.length > 0 ? (
                  <div className="space-y-3">
                    {student.guardians.map((guardian, index) => (
                      <div 
                        key={index} 
                        className="p-3 rounded-lg"
                        style={{ backgroundColor: 'rgba(99, 102, 241, 0.02)', border: '1px solid var(--color-border)' }}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium" style={{ color: 'var(--color-foreground)' }}>
                            {guardian.first_name} {guardian.last_name}
                          </span>
                          {guardian.is_primary && (
                            <span className="text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded" style={{ backgroundColor: 'rgba(99, 102, 241, 0.1)', color: 'var(--color-primary)' }}>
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
                          {guardian.email && (
                            <>
                              <span className="text-slate-300">•</span>
                              <span className="flex items-center gap-1 text-slate-500">
                                <Mail className="h-3 w-3" />
                                {guardian.email}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-6">
                    <div className="w-10 h-10 rounded-full flex items-center justify-center mx-auto mb-2" style={{ backgroundColor: 'rgba(99, 102, 241, 0.05)' }}>
                      <Shield className="h-4 w-4" style={{ color: 'var(--color-sidebar-text)' }} />
                    </div>
                    <p className="text-xs" style={{ color: 'var(--color-sidebar-text)' }}>
                      No guardians registered
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Quick Actions Card */}
            <div className="rounded-xl border shadow-sm overflow-hidden" style={{ backgroundColor: 'var(--color-card)', borderColor: 'var(--color-border)' }}>
              <div className="px-5 py-3 border-b" style={{ borderColor: 'var(--color-border)' }}>
                <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-foreground)' }}>
                  Quick Actions
                </h2>
              </div>
              
              <div className="p-4 space-y-2">
                <Link href={`/admin/operations/enrollments/new?student=${studentId}`}>
                  <Button 
                    variant="outline" 
                    className="w-full justify-start h-9 text-sm font-normal cursor-pointer"
                    style={{ borderColor: 'var(--color-border)' }}
                  >
                    <Plus className="mr-2 h-3.5 w-3.5" style={{ color: 'var(--color-primary)' }} />
                    Enroll in Section
                  </Button>
                </Link>
                <Link href={`/admin/students/${studentId}/edit`}>
                  <Button 
                    variant="outline" 
                    className="w-full justify-start h-9 text-sm font-normal cursor-pointer"
                    style={{ borderColor: 'var(--color-border)' }}
                  >
                    <Edit className="mr-2 h-3.5 w-3.5" style={{ color: 'var(--color-primary)' }} />
                    Edit Information
                  </Button>
                </Link>
                <Link href={`/admin/students/${studentId}/transcript`}>
                  <Button 
                    variant="outline" 
                    className="w-full justify-start h-9 text-sm font-normal cursor-pointer"
                    style={{ borderColor: 'var(--color-border)' }}
                  >
                    <GraduationCap className="mr-2 h-3.5 w-3.5" style={{ color: 'var(--color-primary)' }} />
                    View Transcript
                  </Button>
                </Link>
              </div>
            </div>

            {/* Status Card */}
            <div className="rounded-xl border shadow-sm overflow-hidden" style={{ backgroundColor: 'rgba(99, 102, 241, 0.02)', borderColor: 'var(--color-border)' }}>
              <div className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 className="h-3.5 w-3.5" style={{ color: 'var(--color-primary)' }} />
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Status</span>
                </div>
                <p className="text-sm font-medium" style={{ color: 'var(--color-foreground)' }}>
                  Active Student
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  ID: {student.student_id}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}