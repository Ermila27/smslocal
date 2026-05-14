'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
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
  X,
  CheckCircle,
  AlertCircle,
  Mail,
  Home,
  Briefcase,
  Star,
} from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

export default function NewStudentPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const urlYearId = searchParams?.get('yearId') || null;
  const redirectUrl = searchParams?.get('redirect') || null;
  const hasRedirect = useRef(!!redirectUrl);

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
  
  useEffect(() => {
    if (!loadingYears && years.length === 0) {
      window.location.href = '/admin/academic/setup/years';
    } else if (!loadingYears && years.length > 0 && !urlYearId && !hasRedirect.current) {
      const firstYear = years[0];
      router.push(`/admin/academic/students/new?yearId=${firstYear.id}`);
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
    first_name: string;
    last_name: string;
    phone: string;
    relation_type: 'father' | 'mother' | 'guardian';
    is_primary: boolean;
  }>>([
    { first_name: '', last_name: '', phone: '', relation_type: 'father', is_primary: true },
  ]);

  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  const createMutation = useMutation({
    mutationFn: createStudentAction,
    onSuccess: (result) => {
      if (result.success) {
        toast.success(result.message || 'Student registered successfully');
        queryClient.invalidateQueries({ queryKey: ['students'] });
        if (redirectUrl && result.student?.id) {
          const separator = redirectUrl.includes('?') ? '&' : '?';
          router.push(`${redirectUrl}${separator}student=${result.student.id}`);
        } else {
          router.push(`/admin/academic/students/${result.student?.id}/profile`);
        }
      } else {
        toast.error(result.error || 'Failed to register student');
      }
    },
  });

  const addGuardian = () => {
    setGuardians([
      ...guardians,
      { first_name: '', last_name: '', phone: '', relation_type: 'guardian', is_primary: false },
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
    const validGuardian = guardians.some(g => g.first_name.trim() && g.last_name.trim());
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

  // Get current year for display
  const currentYear = years.find(y => y.is_current)?.label || years[0]?.label || '';

  return (
    <div className="h-full bg-slate-50">
      {/* Header - Minimal Enterprise */}
      <div className="bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <LayoutGrid className="h-4 w-4" />
          <Link href="/admin/academic/students" className="hover:text-slate-800">Registry</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-slate-800 font-medium">New Student</span>
        </div>
        <div className="text-xs text-slate-400">
          Academic Year: <span className="font-medium text-slate-600">{currentYear}</span>
        </div>
      </div>

      <div className="px-6 py-6">
        <div className="max-w-3xl mx-auto">
          
          {/* Form Title */}
          <div className="mb-6">
            <h1 className="text-xl font-semibold text-slate-800">Student Registration</h1>
            <p className="text-sm text-slate-400 mt-1">Enter student and guardian information to create a new record</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            
            {/* Student Information Section */}
            <div className="bg-white border border-slate-200 rounded-md overflow-hidden">
              <div className="px-5 py-3 bg-slate-50 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-slate-500" />
                  <h2 className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Student Information</h2>
                </div>
              </div>
              
              <div className="p-5 space-y-4">
                {/* Name Fields - 3 columns */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      First Name <span className="text-red-500">*</span>
                    </label>
                    <Input
                      value={formData.first_name}
                      onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                      placeholder="Given name"
                      className={cn("h-9", validationErrors.first_name && "border-red-500")}
                    />
                    {validationErrors.first_name && (
                      <p className="text-[10px] text-red-500 mt-1">{validationErrors.first_name}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Father's Name <span className="text-red-500">*</span>
                    </label>
                    <Input
                      value={formData.father_name}
                      onChange={(e) => setFormData({ ...formData, father_name: e.target.value })}
                      placeholder="Father's name"
                      className={cn("h-9", validationErrors.father_name && "border-red-500")}
                    />
                    {validationErrors.father_name && (
                      <p className="text-[10px] text-red-500 mt-1">{validationErrors.father_name}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Grandfather's Name
                    </label>
                    <Input
                      value={formData.grand_father_name}
                      onChange={(e) => setFormData({ ...formData, grand_father_name: e.target.value })}
                      placeholder="Grandfather's name"
                      className="h-9"
                    />
                  </div>
                </div>

                {/* Gender, DOB, Phone - 3 columns */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Gender <span className="text-red-500">*</span>
                    </label>
                    <div className="flex gap-2">
                      {(['Male', 'Female'] as const).map((g) => (
                        <button
                          key={g}
                          type="button"
                          onClick={() => setFormData({ ...formData, gender: g })}
                          className={cn(
                            "flex-1 px-3 py-1.5 text-sm font-medium rounded border transition-colors cursor-pointer",
                            formData.gender === g
                              ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                              : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                          )}
                        >
                          {g}
                        </button>
                      ))}
                    </div>
                    {validationErrors.gender && (
                      <p className="text-[10px] text-red-500 mt-1">{validationErrors.gender}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Date of Birth
                    </label>
                    <Input
                      type="date"
                      value={formData.date_of_birth}
                      onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
                      className="h-9"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Phone
                    </label>
                    <Input
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="09XXXXXXXX"
                      className={cn("h-9", validationErrors.phone && "border-red-500")}
                    />
                    {validationErrors.phone && (
                      <p className="text-[10px] text-red-500 mt-1">{validationErrors.phone}</p>
                    )}
                  </div>
                </div>

                {/* Address - full width */}
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Address
                  </label>
                  <Input
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    placeholder="Full address"
                    className="h-9"
                  />
                </div>

                {/* Ethiopian naming convention note */}
                <div className="flex items-start gap-2 p-3 bg-slate-50 rounded border border-slate-200">
                  <AlertCircle className="h-3.5 w-3.5 text-slate-400 mt-0.5 shrink-0" />
                  <p className="text-[11px] text-slate-500">
                    Ethiopian naming convention: First name is your given name, followed by your father's name, then grandfather's name.
                  </p>
                </div>
              </div>
            </div>

            {/* Guardian Information Section */}
            <div className="bg-white border border-slate-200 rounded-md overflow-hidden">
              <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-slate-500" />
                  <h2 className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Guardian Information</h2>
                </div>
                <button
                  type="button"
                  onClick={addGuardian}
                  className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 rounded transition-colors cursor-pointer"
                >
                  <Plus className="h-3 w-3" />
                  Add Guardian
                </button>
              </div>
              
              <div className="p-5 space-y-4">
                {validationErrors['guardians'] && (
                  <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded">
                    <AlertCircle className="h-3.5 w-3.5 text-red-500 mt-0.5 shrink-0" />
                    <p className="text-[11px] text-red-600">{validationErrors['guardians']}</p>
                  </div>
                )}

                {guardians.map((guardian, index) => (
                  <div key={index} className="border border-slate-200 rounded-md overflow-hidden">
                    <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-slate-600">
                          Guardian {index + 1}
                        </span>
                        {guardian.is_primary && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-medium bg-indigo-100 text-indigo-700">
                            <Star className="h-2.5 w-2.5" />
                            Primary
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <label className="flex items-center gap-1.5 text-[10px] text-slate-500 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={guardian.is_primary}
                            onChange={(e) => updateGuardian(index, 'is_primary', e.target.checked)}
                            className="rounded border-slate-300 cursor-pointer"
                          />
                          Primary Guardian
                        </label>
                        {guardians.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeGuardian(index)}
                            className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    
                    <div className="p-4 grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          First Name <span className="text-red-500">*</span>
                        </label>
                        <Input
                          value={guardian.first_name}
                          onChange={(e) => updateGuardian(index, 'first_name', e.target.value)}
                          placeholder="First name"
                          className="h-9"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          Last Name <span className="text-red-500">*</span>
                        </label>
                        <Input
                          value={guardian.last_name}
                          onChange={(e) => updateGuardian(index, 'last_name', e.target.value)}
                          placeholder="Last name"
                          className="h-9"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          Relation
                        </label>
                        <select
                          value={guardian.relation_type}
                          onChange={(e) => updateGuardian(index, 'relation_type', e.target.value)}
                          className="w-full h-9 px-3 border border-slate-200 rounded text-sm bg-white focus:outline-none focus:border-indigo-300 focus:ring-1 focus:ring-indigo-200"
                        >
                          <option value="father">Father</option>
                          <option value="mother">Mother</option>
                          <option value="guardian">Guardian</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          Phone
                        </label>
                        <Input
                          value={guardian.phone}
                          onChange={(e) => updateGuardian(index, 'phone', e.target.value)}
                          placeholder="09XXXXXXXX"
                          className="h-9"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Form Actions */}
            <div className="flex justify-end gap-3 pt-2">
              <Link href="/admin/academic/students">
                <button
                  type="button"
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </Link>
              <button
                type="submit"
                disabled={createMutation.isPending || !canSubmit}
                className="px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white rounded-md transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                {createMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin mx-auto" />
                ) : (
                  'Register Student'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}