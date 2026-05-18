'use client';

import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import {
  getStudentWithGuardiansAction,
  updateStudentAction,
} from '@/modules/student/actions/student.actions';
import { studentValidation } from '@/modules/student/validation/student.schema';
import { queryKeys } from '@/lib/query-keys';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Card } from '@/shared/components/ui/card';
import {
  ChevronRight,
  LayoutGrid,
  Loader2,
  User,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';

export default function EditStudentPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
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

  const [formData, setFormData] = useState({
    first_name: '',
    father_name: '',
    grand_father_name: '',
    date_of_birth: '',
    gender: '' as 'Male' | 'Female' | '',
    phone: '',
    address: '',
  });

  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (student) {
      setFormData({
        first_name: student.first_name || '',
        father_name: student.father_name || '',
        grand_father_name: student.grand_father_name || '',
        date_of_birth: student.date_of_birth?.split('T')[0] || '',
        gender: (student.gender as 'Male' | 'Female') || '',
        phone: student.phone || '',
        address: student.address || '',
      });
    }
  }, [student]);

  const updateMutation = useMutation({
    mutationFn: (data: Partial<typeof formData>) => updateStudentAction(studentId, {
      first_name: data.first_name,
      father_name: data.father_name,
      grand_father_name: data.grand_father_name || undefined,
      date_of_birth: data.date_of_birth || undefined,
      gender: data.gender as 'Male' | 'Female',
      phone: data.phone || undefined,
      address: data.address || undefined,
    }),
    onSuccess: (result) => {
      if (result.success) {
        toast.success('Student updated successfully');
        queryClient.invalidateQueries({ queryKey: queryKeys.academic.students.detail(studentId) });
        router.push(`/admin/academic/students/${studentId}/profile`);
      } else {
        toast.error(result.error?.message || 'Failed to update student');
      }
    },
    onError: () => {
      toast.error('An unexpected error occurred');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationErrors({});

    const parsed = studentValidation.updateStudent.safeParse(formData);
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        const path = issue.path.join('.');
        errors[path] = issue.message;
      });
      setValidationErrors(errors);
      return;
    }

    updateMutation.mutate(formData);
  };

  if (isLoading) {
    return <EditSkeleton />;
  }

  if (isError || !student) {
    return <EditError studentId={studentId} onRetry={refetch} />;
  }

  return (
    <div className="flex flex-col h-full bg-slate-50">
      <div className="bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-2 text-slate-500 text-sm">
          <LayoutGrid className="h-4 w-4" />
          <Link href="/admin/academic/students" className="hover:text-slate-900">Students</Link>
          <ChevronRight className="h-3 w-3" />
          <Link href={`/admin/academic/students/${studentId}/profile`} className="hover:text-slate-900">
            {student.first_name} {student.father_name}
          </Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-slate-900 font-semibold">Edit</span>
        </div>
      </div>

      <div className="flex-1 p-6 max-w-4xl mx-auto w-full">
        <form onSubmit={handleSubmit} className="space-y-6">
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <User className="h-5 w-5" />
              Edit Student Information
            </h2>

            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600">First Name *</label>
                  <Input
                    value={formData.first_name}
                    onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                    className={validationErrors.first_name ? 'border-red-500' : ''}
                  />
                  {validationErrors.first_name && (
                    <p className="text-xs text-red-500">{validationErrors.first_name}</p>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600">Father&apos;s Name *</label>
                  <Input
                    value={formData.father_name}
                    onChange={(e) => setFormData({ ...formData, father_name: e.target.value })}
                    className={validationErrors.father_name ? 'border-red-500' : ''}
                  />
                  {validationErrors.father_name && (
                    <p className="text-xs text-red-500">{validationErrors.father_name}</p>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600">Grandfather&apos;s Name</label>
                  <Input
                    value={formData.grand_father_name}
                    onChange={(e) => setFormData({ ...formData, grand_father_name: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600">Gender *</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['Male', 'Female'] as const).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setFormData({ ...formData, gender: g })}
                        className={`p-2 border rounded text-sm font-medium transition-colors cursor-pointer ${
                          formData.gender === g
                            ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600">Date of Birth</label>
                  <Input
                    type="date"
                    value={formData.date_of_birth}
                    onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600">Phone</label>
                  <Input
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600">Address</label>
                <Input
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                />
              </div>
            </div>
          </Card>

          <div className="flex justify-end gap-3">
            <Link href={`/admin/academic/students/${studentId}/profile`}>
              <Button type="button" variant="outline">
                Cancel
              </Button>
            </Link>
            <Button
              type="submit"
              disabled={updateMutation.isPending}
              className="bg-indigo-600 hover:bg-indigo-700"
            >
              {updateMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

function EditSkeleton() {
  return (
    <div className="animate-pulse flex flex-col h-full bg-slate-50">
      <div className="bg-white border-b border-slate-200 px-6 py-3">
        <div className="h-4 w-48 bg-slate-200 rounded" />
      </div>
      <div className="flex-1 p-6 max-w-4xl mx-auto w-full">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="h-6 w-48 bg-slate-200 rounded mb-6" />
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="space-y-2">
                  <div className="h-3 w-24 bg-slate-200 rounded" />
                  <div className="h-9 bg-slate-200 rounded-lg" />
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <div className="h-3 w-16 bg-slate-200 rounded" />
                <div className="grid grid-cols-2 gap-2">
                  <div className="h-9 bg-slate-200 rounded-lg" />
                  <div className="h-9 bg-slate-200 rounded-lg" />
                </div>
              </div>
              {Array.from({ length: 2 }).map((_, i) => (
                <div key={i} className="space-y-2">
                  <div className="h-3 w-20 bg-slate-200 rounded" />
                  <div className="h-9 bg-slate-200 rounded-lg" />
                </div>
              ))}
            </div>
            <div className="space-y-2">
              <div className="h-3 w-16 bg-slate-200 rounded" />
              <div className="h-9 bg-slate-200 rounded-lg" />
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-6">
            <div className="h-9 w-20 bg-slate-200 rounded-lg" />
            <div className="h-9 w-28 bg-slate-200 rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  );
}

function EditError({ studentId, onRetry }: { studentId: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-20">
      <div className="h-12 w-12 rounded-full bg-red-50 border border-red-200 flex items-center justify-center mb-4">
        <AlertCircle className="h-6 w-6 text-red-500" />
      </div>
      <p className="text-sm font-semibold text-slate-900">Student not found</p>
      <p className="text-xs text-slate-500 mt-1 mb-4">The student may not exist or you lack permissions.</p>
      <div className="flex gap-3">
        <Link href="/admin/academic/students">
          <Button variant="outline" size="sm">
            Back to List
          </Button>
        </Link>
        <button
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      </div>
    </div>
  );
}
