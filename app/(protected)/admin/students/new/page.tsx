'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { createStudentAction } from '@/modules/student/actions/student.actions';
import type { CreateStudentDto } from '@/modules/student/types/student.types';
import { studentValidation } from '@/modules/student/validation/student.schema';
import { getAllAcademicYearsAction } from '@/modules/academic/actions';
import { queryKeys } from '@/lib/query-keys';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Card } from '@/shared/components/ui/card';
import {
  ChevronRight,
  LayoutGrid,
  Loader2,
  Plus,
  Trash2,
  User,
  Phone,
  MapPin,
  Calendar,
  Shield,
  UserPlus,
} from 'lucide-react';
import Link from 'next/link';
import { PageGuard } from '@/shared/components/guards/page-guard';

export default function NewStudentPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const urlYearId = searchParams?.get('yearId') || null;
  
  // Load years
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
  
  // Validate and redirect if no yearId
  useEffect(() => {
    if (!loadingYears && years.length === 0) {
      window.location.href = '/admin/academic/setup/years';
    } else if (!loadingYears && years.length > 0 && !urlYearId) {
      // Redirect to enrollment page with first year
      const firstYear = years[0];
      router.push(`/admin/students/new?yearId=${firstYear.id}`);
    }
  }, [loadingYears, years, urlYearId, router]);
  
  const [formData, setFormData] = useState({
    first_name: '',
    father_name: '',
    grand_father_name: '',
    date_of_birth: '',
    gender: '' as 'Male' | 'Female' | '',
    phone: '',
    address: '',
  });

  const [guardians, setGuardians] = useState<Array<{
    full_name: string;
    phone: string;
    relation: 'father' | 'mother' | 'guardian';
    is_primary: boolean;
  }>>([
    { full_name: '', phone: '', relation: 'father', is_primary: false },
  ]);

  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  const createMutation = useMutation({
    mutationFn: createStudentAction,
    onSuccess: (result) => {
      if (result.success) {
        toast.success(result.message || 'Student registered successfully');
        queryClient.invalidateQueries({ queryKey: ['students'] });
        router.push(`/admin/students/${result.student?.id}/profile`);
      } else {
        toast.error(result.error || 'Failed to register student');
      }
    },
  });

  const addGuardian = () => {
    setGuardians([
      ...guardians,
      { full_name: '', phone: '', relation: 'guardian', is_primary: false },
    ]);
  };

  const removeGuardian = (index: number) => {
    if (guardians.length > 1) {
      setGuardians(guardians.filter((_, i) => i !== index));
    }
  };

  const updateGuardian = (index: number, field: string, value: string | boolean) => {
    const updated = [...guardians];
    if (field === 'is_primary') {
      const checked = value as boolean;
      if (checked) {
        updated.forEach((g, i) => {
          g.is_primary = i === index;
        });
      } else {
        if (guardians.length === 1) {
          toast.error('At least one guardian must be marked as primary');
          return;
        }
        updated[index] = { ...updated[index], is_primary: false };
      }
    } else {
      updated[index] = { ...updated[index], [field]: value };
    }
    setGuardians(updated);
  };

  const canSubmit = useMemo(() => {
    if (!formData.first_name.trim() || !formData.father_name.trim()) return false;
    if (!formData.gender) return false;
    const validGuardian = guardians.some(g => g.full_name.trim());
    if (!validGuardian) return false;
    const hasPrimary = guardians.some(g => g.is_primary);
    if (!hasPrimary) return false;
    return true;
  }, [formData.first_name, formData.father_name, formData.gender, guardians]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationErrors({});

    const dto: CreateStudentDto = {
      first_name: formData.first_name,
      father_name: formData.father_name,
      grand_father_name: formData.grand_father_name || undefined,
      date_of_birth: formData.date_of_birth || undefined,
      gender: formData.gender as 'Male' | 'Female',
      phone: formData.phone || undefined,
      address: formData.address || undefined,
      guardians: guardians,
    };

    const parsed = studentValidation.createStudent.safeParse(dto);
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        const path = issue.path.join('.');
        errors[path] = issue.message;
      });
      setValidationErrors(errors);
      toast.error('Please fill in all required fields');
      return;
    }

    createMutation.mutate(parsed.data);
  };

  return (
    <PageGuard>
      <div className="flex flex-col h-full bg-slate-50 min-h-screen font-sans text-slate-900">
        <div className="bg-white border-b px-6 py-3 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-slate-500 text-sm">
              <LayoutGrid className="h-4 w-4" />
              <Link href="/admin/students" className="hover:text-slate-900">Admin</Link>
              <ChevronRight className="h-3 w-3" />
              <Link href="/admin/students" className="hover:text-slate-900">Students</Link>
              <ChevronRight className="h-3 w-3" />
              <span className="text-slate-900 font-semibold">Register New Student</span>
            </div>
          </div>
        </div>

        <div className="flex-1 p-6 max-w-4xl mx-auto w-full">
          <form onSubmit={handleSubmit} className="space-y-6">
            <Card className="p-6">
              <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
                <User className="h-5 w-5" />
                Student Information
              </h2>

              <div className="space-y-4">
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-md">
                  <p className="text-xs text-amber-800">
                    <strong>Ethiopian Naming Convention:</strong> Enter the student&apos;s given name, father&apos;s name, and grandfather&apos;s name.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-600">First Name (Given Name) *</label>
                    <Input
                      value={formData.first_name}
                      onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                      placeholder="e.g., Abebe"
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
                      placeholder="e.g., Bekele"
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
                      placeholder="e.g., Girma"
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
                    {validationErrors.gender && (
                      <p className="text-xs text-red-500">{validationErrors.gender}</p>
                    )}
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
                    <label className="text-xs font-semibold text-slate-600">Phone (Ethiopian)</label>
                    <Input
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="0912345678"
                    />
                    {validationErrors.phone && (
                      <p className="text-xs text-red-500">{validationErrors.phone}</p>
                    )}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600">Address</label>
                  <Input
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    placeholder="e.g., Addis Ababa, Bole"
                  />
                </div>
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Guardian Information
                </h2>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addGuardian}
                  className="h-8 text-xs"
                >
                  <Plus className="mr-1 h-3 w-3" />
                  Add Guardian
                </Button>
              </div>

              {validationErrors['guardians'] && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
                  <p className="text-xs text-red-600">{validationErrors['guardians']}</p>
                </div>
              )}

              <div className="space-y-4">
                {guardians.map((guardian, index) => (
                  <div key={index} className="p-4 border border-slate-200 rounded-md bg-slate-50/50">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm font-medium text-slate-700">
                        Guardian {index + 1}
                        {guardian.is_primary && (
                          <span className="ml-2 px-2 py-0.5 bg-indigo-100 text-indigo-700 text-xs rounded">
                            Primary
                          </span>
                        )}
                      </span>
                      <div className="flex items-center gap-2">
                        <label className="flex items-center gap-2 text-xs cursor-pointer">
                          <input
                            type="checkbox"
                            checked={guardian.is_primary}
                            onChange={(e) => updateGuardian(index, 'is_primary', e.target.checked)}
                            className="rounded border-slate-300"
                          />
                          Primary Guardian
                        </label>
                        {guardians.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeGuardian(index)}
                            className="p-1 text-red-500 hover:bg-red-50 rounded"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-slate-600">Full Name *</label>
                        <Input
                          value={guardian.full_name}
                          onChange={(e) => updateGuardian(index, 'full_name', e.target.value)}
                          placeholder="Guardian full name"
                          className="h-9"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-medium text-slate-600">Relation</label>
                        <select
                          value={guardian.relation}
                          onChange={(e) => updateGuardian(index, 'relation', e.target.value)}
                          className="w-full h-9 px-3 border border-slate-200 rounded-md text-sm bg-white"
                        >
                          <option value="father">Father</option>
                          <option value="mother">Mother</option>
                          <option value="guardian">Guardian</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-medium text-slate-600">Phone</label>
                        <Input
                          value={guardian.phone}
                          onChange={(e) => updateGuardian(index, 'phone', e.target.value)}
                          placeholder="0912345678"
                          className="h-9"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <div className="flex justify-end gap-3">
              <Link href="/admin/students">
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </Link>
              <Button
                type="submit"
                disabled={createMutation.isPending || !canSubmit}
                className="bg-indigo-600 hover:bg-indigo-700"
              >
                {createMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Register Student
              </Button>
            </div>
          </form>
        </div>
      </div>
    </PageGuard>
  );
}
