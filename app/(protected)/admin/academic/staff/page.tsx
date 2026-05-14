'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  getStaffPaginatedAction,
  createStaffAction,
  deactivateStaffAction,
} from '@/modules/staff/actions/staff.actions';
import type { Staff, StaffRole } from '@/modules/staff/types/staff.types';
import { STAFF_ROLES, isValidStaffRole } from '@/modules/staff/types/staff.types';
import { queryKeys } from '@/lib/query-keys';
import { useDebounce } from '@/shared/hooks/use-debounce';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Dialog } from '@/shared/components/ui/dialog';
import {
  Users,
  Plus,
  Loader2,
  UserX,
  ShieldCheck,
  GraduationCap,
  ClipboardList,
  ChevronRight,
  LayoutGrid,
  AlertTriangle,
  Copy,
  Check,
  ChevronLeft,
  ChevronLast,
  Search,
  RefreshCw,
  X,
  Eye,
  MoreVertical,
  User,
  Briefcase,
  IdCard,
  Calendar,
  Phone,
  Mail,
  Home,
  Building2,
  UserPlus,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const PAGE_SIZE = 20;

const ROLE_CONFIG: Record<StaffRole, { label: string; icon: React.ReactNode; color: string; bg: string }> = {
  admin: { label: 'Admin', icon: <ShieldCheck className="h-3 w-3" />, color: 'text-red-700', bg: 'bg-red-50 border-red-200' },
  registrar: { label: 'Registrar', icon: <ClipboardList className="h-3 w-3" />, color: 'text-blue-700', bg: 'bg-blue-50 border-blue-200' },
  teacher: { label: 'Teacher', icon: <GraduationCap className="h-3 w-3" />, color: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-200' },
};

export default function StaffManagementPage() {
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchQuery, 300);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [tempPasswordData, setTempPasswordData] = useState<{ username: string; password: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmDeactivateId, setConfirmDeactivateId] = useState<string | null>(null);
  const [pendingDeactivations, setPendingDeactivations] = useState<Set<string>>(new Set());

  const [formData, setFormData] = useState({
    first_name: '',
    middle_name: '',
    last_name: '',
    role: 'teacher' as StaffRole,
    email: '',
    gender: '',
    hire_date: '',
    department: '',
    national_id: '',
  });

  const { data: staffData, isLoading, isError, refetch } = useQuery({
    queryKey: queryKeys.staff.paginated({ page, pageSize: PAGE_SIZE, search: debouncedSearch }),
    queryFn: () => getStaffPaginatedAction({
      page,
      pageSize: PAGE_SIZE,
      search: debouncedSearch || undefined,
    }),
    select: (result) => {
      if (result.success && result.data) {
        return result.data;
      }
      throw new Error(result.error?.message || 'Failed to load staff');
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  const createMutation = useMutation({
    mutationFn: createStaffAction,
    onSuccess: (result) => {
      if (result.success && result.data) {
        toast.success(result.message || 'Staff created successfully');
        
        setTempPasswordData({
          username: result.data.username,
          password: result.data.temporaryPassword,
        });
        setShowPasswordModal(true);
        
        setShowCreateModal(false);
        setFormData({
          first_name: '',
          middle_name: '',
          last_name: '',
          role: 'teacher',
          email: '',
          gender: '',
          hire_date: '',
          department: '',
          national_id: '',
        });
        queryClient.invalidateQueries({ queryKey: ['staff', 'paginated'] });
      } else {
        toast.error(result.error?.message || 'Failed to create staff');
      }
    },
  });

  const deactivateMutation = useMutation({
    mutationFn: deactivateStaffAction,
    onMutate: (id) => {
      setPendingDeactivations(prev => new Set(prev).add(id));
    },
    onSuccess: (result) => {
      if (result.success) {
        toast.success('Staff deactivated successfully');
        queryClient.invalidateQueries({ queryKey: ['staff', 'paginated'] });
      } else {
        toast.error(result.error?.message || 'Failed to deactivate staff');
      }
    },
    onSettled: () => {
      setPendingDeactivations(new Set());
    },
  });

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    setPage(1);
  };

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= (staffData?.totalPages || 1)) {
      setPage(newPage);
    }
  };

  const copyPassword = () => {
    if (tempPasswordData) {
      navigator.clipboard.writeText(`Username: ${tempPasswordData.username}\nPassword: ${tempPasswordData.password}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const activeStaff = staffData?.data || [];

  return (
    <div className="h-full bg-slate-50">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <LayoutGrid className="h-4 w-4" />
            <span>Admin</span>
            <ChevronRight className="h-3 w-3" />
            <span className="text-slate-800 font-medium">Staff Management</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => refetch()}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-md transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", isLoading && "animate-spin")} />
              Refresh
            </button>
            <button
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-md transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Staff
            </button>
          </div>
        </div>
      </div>

      <div className="px-6 py-6">
        <div className="max-w-7xl mx-auto">
          
          {/* Stats Row */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-medium text-slate-400 uppercase tracking-wide">Total Staff</p>
                  <p className="text-2xl font-bold text-slate-800 mt-1">{staffData?.total || 0}</p>
                </div>
                <div className="h-10 w-10 rounded-lg bg-indigo-50 flex items-center justify-center">
                  <Users className="h-5 w-5 text-indigo-600" />
                </div>
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-medium text-slate-400 uppercase tracking-wide">Teachers</p>
                  <p className="text-2xl font-bold text-slate-800 mt-1">
                    {staffData?.data?.filter(s => s.role === 'teacher').length || 0}
                  </p>
                </div>
                <div className="h-10 w-10 rounded-lg bg-emerald-50 flex items-center justify-center">
                  <GraduationCap className="h-5 w-5 text-emerald-600" />
                </div>
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-medium text-slate-400 uppercase tracking-wide">Admins</p>
                  <p className="text-2xl font-bold text-slate-800 mt-1">
                    {staffData?.data?.filter(s => s.role === 'admin').length || 0}
                  </p>
                </div>
                <div className="h-10 w-10 rounded-lg bg-red-50 flex items-center justify-center">
                  <ShieldCheck className="h-5 w-5 text-red-600" />
                </div>
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-medium text-slate-400 uppercase tracking-wide">Registrars</p>
                  <p className="text-2xl font-bold text-slate-800 mt-1">
                    {staffData?.data?.filter(s => s.role === 'registrar').length || 0}
                  </p>
                </div>
                <div className="h-10 w-10 rounded-lg bg-blue-50 flex items-center justify-center">
                  <ClipboardList className="h-5 w-5 text-blue-600" />
                </div>
              </div>
            </div>
          </div>

          {/* Staff Table */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-sm">
            {/* Table Header */}
            <div className="px-5 py-3 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between">
              <h2 className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Staff Directory</h2>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => handleSearch(e.target.value)}
                  placeholder="Search by name or username..."
                  className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-md w-56 focus:outline-none focus:border-indigo-300 focus:ring-1 focus:ring-indigo-200"
                />
              </div>
            </div>

            {/* Content */}
            {isLoading ? (
              <div className="animate-pulse">
                <div className="px-5 py-3 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between">
                  <div className="h-3 w-24 bg-slate-200 rounded" />
                  <div className="h-7 w-56 bg-slate-200 rounded-md" />
                </div>
                <div className="divide-y divide-slate-100">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="flex items-center px-5 py-4">
                      <div className="flex-1 space-y-2">
                        <div className="h-4 w-40 bg-slate-200 rounded" />
                        <div className="h-3 w-24 bg-slate-200 rounded" />
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="h-3 w-20 bg-slate-200 rounded" />
                        <div className="h-3 w-16 bg-slate-200 rounded" />
                        <div className="h-6 w-6 bg-slate-200 rounded" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : isError ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <AlertTriangle className="h-10 w-10 text-red-300 mb-3" />
                <p className="text-sm font-medium text-slate-600">Failed to load staff data</p>
                <button
                  onClick={() => refetch()}
                  className="mt-3 px-4 py-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 rounded-md transition-colors cursor-pointer"
                >
                  Retry
                </button>
              </div>
            ) : activeStaff.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <Users className="h-10 w-10 text-slate-200 mb-3" />
                <p className="text-sm font-medium text-slate-500">No staff members found</p>
                <p className="text-xs text-slate-400 mt-1">
                  {searchQuery ? 'Try a different search term' : 'Click "Add Staff" to create the first staff member'}
                </p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-slate-50 border-b border-slate-200">
                      <tr>
                        <th className="px-5 py-3 text-left text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Name</th>
                        <th className="px-5 py-3 text-left text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Username</th>
                        <th className="px-5 py-3 text-left text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Role</th>
                        <th className="px-5 py-3 text-left text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Department</th>
                        <th className="px-5 py-3 text-left text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Staff ID</th>
                        <th className="px-5 py-3 text-right text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {activeStaff.map((member) => {
                        const roleGuard = isValidStaffRole(member.role) ? member.role : 'teacher';
                        const roleConfig = ROLE_CONFIG[roleGuard];
                        return (
                          <tr key={member.id} className="hover:bg-slate-50/50 transition-colors">
                            <td className="px-5 py-3">
                              <Link 
                                href={`/admin/academic/staff/${member.id}`}
                                className="text-sm font-medium text-slate-800 hover:text-indigo-600 transition-colors"
                              >
                                {member.first_name} {member.middle_name} {member.last_name}
                              </Link>
                             </td>
                            <td className="px-5 py-3">
                              <code className="text-xs font-mono text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">
                                {member.username || '—'}
                              </code>
                             </td>
                            <td className="px-5 py-3">
                              <span className={cn(
                                "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-medium border",
                                roleConfig.bg,
                                roleConfig.color
                              )}>
                                {roleConfig.icon}
                                {roleConfig.label}
                              </span>
                             </td>
                            <td className="px-5 py-3 text-xs text-slate-500">
                              {member.department || '—'}
                             </td>
                            <td className="px-5 py-3">
                              <code className="text-xs font-mono text-slate-500">
                                {member.staff_id_string || 'Pending'}
                              </code>
                             </td>
                            <td className="px-5 py-3 text-right">
                              <button
                                onClick={() => setConfirmDeactivateId(member.id)}
                                className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                                title="Deactivate staff member"
                              >
                                <UserX className="h-3.5 w-3.5" />
                              </button>
                             </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                {staffData && staffData.totalPages > 1 && (
                  <div className="px-5 py-3 border-t border-slate-200 bg-slate-50/50 flex items-center justify-between">
                    <p className="text-[10px] text-slate-500">
                      Showing {((staffData.page - 1) * staffData.pageSize) + 1} to {Math.min(staffData.page * staffData.pageSize, staffData.total)} of {staffData.total}
                    </p>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handlePageChange(1)}
                        disabled={staffData.page === 1}
                        className="h-7 w-7 rounded border border-slate-200 bg-white text-slate-500 hover:text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <ChevronLast className="h-3 w-3 rotate-180" />
                      </button>
                      <button
                        onClick={() => handlePageChange(staffData.page - 1)}
                        disabled={staffData.page === 1}
                        className="h-7 w-7 rounded border border-slate-200 bg-white text-slate-500 hover:text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="h-3 w-3" />
                      </button>
                      <span className="px-3 text-[11px] text-slate-600">
                        Page {staffData.page} of {staffData.totalPages}
                      </span>
                      <button
                        onClick={() => handlePageChange(staffData.page + 1)}
                        disabled={staffData.page === staffData.totalPages}
                        className="h-7 w-7 rounded border border-slate-200 bg-white text-slate-500 hover:text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <ChevronRight className="h-3 w-3" />
                      </button>
                      <button
                        onClick={() => handlePageChange(staffData.totalPages)}
                        disabled={staffData.page === staffData.totalPages}
                        className="h-7 w-7 rounded border border-slate-200 bg-white text-slate-500 hover:text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <ChevronLast className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Create Staff Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowCreateModal(false)}>
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-lg bg-indigo-50 flex items-center justify-center">
                  <UserPlus className="h-4 w-4 text-indigo-600" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-slate-800">Add New Staff Member</h3>
                  <p className="text-[10px] text-slate-400 mt-0.5">Create a new staff account</p>
                </div>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Ethiopian naming note */}
              <div className="flex items-start gap-2 p-3 bg-slate-50 rounded-md border border-slate-200">
                <AlertTriangle className="h-3.5 w-3.5 text-slate-500 mt-0.5 shrink-0" />
                <p className="text-[11px] text-slate-500">
                  Ethiopian naming convention: First name (given), Middle name (father's name), Last name (grandfather's name)
                </p>
              </div>

              {/* Form Fields */}
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    First Name <span className="text-red-500">*</span>
                  </label>
                  <Input
                    value={formData.first_name}
                    onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                    placeholder="Given name"
                    className="h-9"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Middle Name <span className="text-red-500">*</span>
                  </label>
                  <Input
                    value={formData.middle_name}
                    onChange={(e) => setFormData({ ...formData, middle_name: e.target.value })}
                    placeholder="Father's name"
                    className="h-9"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Last Name <span className="text-red-500">*</span>
                  </label>
                  <Input
                    value={formData.last_name}
                    onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                    placeholder="Grandfather's name"
                    className="h-9"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-2">
                    Role <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {STAFF_ROLES.map((role) => (
                      <button
                        key={role}
                        type="button"
                        onClick={() => setFormData({ ...formData, role })}
                        className={cn(
                          "flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border transition-all cursor-pointer",
                          formData.role === role
                            ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        )}
                      >
                        {ROLE_CONFIG[role].icon}
                        {ROLE_CONFIG[role].label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Department
                  </label>
                  <Input
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    placeholder="e.g., Mathematics, Science"
                    className="h-9"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    National ID
                  </label>
                  <Input
                    value={formData.national_id}
                    onChange={(e) => setFormData({ ...formData, national_id: e.target.value.replace(/\D/g, '').slice(0, 16) })}
                    placeholder="16-digit national ID"
                    className="h-9"
                    maxLength={16}
                  />
                  <p className="text-[9px] text-slate-400 mt-1">Ethiopian National ID: 16 digits</p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Email
                  </label>
                  <Input
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="staff@school.com"
                    type="email"
                    className="h-9"
                  />
                  <p className="text-[9px] text-slate-400 mt-1">If omitted, auto-generated from username</p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Gender
                  </label>
                  <div className="flex gap-2">
                    {(['male', 'female'] as const).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setFormData({ ...formData, gender: formData.gender === g ? '' : g })}
                        className={cn(
                          "flex-1 px-3 py-2 text-xs font-medium rounded-md border transition-all cursor-pointer capitalize",
                          formData.gender === g
                            ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        )}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Hire Date
                  </label>
                  <Input
                    value={formData.hire_date}
                    onChange={(e) => setFormData({ ...formData, hire_date: e.target.value })}
                    placeholder="YYYY-MM-DD"
                    className="h-9"
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-slate-200 px-6 py-4 flex justify-end gap-3">
              <button
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => createMutation.mutate({
                  first_name: formData.first_name.trim(),
                  middle_name: formData.middle_name.trim(),
                  last_name: formData.last_name.trim(),
                  role: formData.role,
                  email: formData.email.trim() || undefined,
                  gender: formData.gender.trim() || undefined,
                  hire_date: formData.hire_date.trim() || undefined,
                  department: formData.department.trim() || undefined,
                  national_id: formData.national_id.trim() || undefined,
                })}
                disabled={createMutation.isPending || !formData.first_name.trim() || !formData.middle_name.trim() || !formData.last_name.trim()}
                className="px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white rounded-md transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                {createMutation.isPending && <Loader2 className="h-4 w-4 animate-spin inline mr-2" />}
                Create Staff
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Deactivate Confirmation Modal */}
      {confirmDeactivateId && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setConfirmDeactivateId(null)}>
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-red-50 flex items-center justify-center">
                  <AlertTriangle className="h-5 w-5 text-red-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">Deactivate Staff Member</h3>
                  <p className="text-xs text-slate-500 mt-0.5">This action can be reversed later</p>
                </div>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                <p className="text-sm text-amber-800">
                  This staff member will lose access to the system. Their teaching assignments and historical data will be preserved.
                </p>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setConfirmDeactivateId(null)}
                  className="flex-1 px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    deactivateMutation.mutate(confirmDeactivateId);
                    setConfirmDeactivateId(null);
                  }}
                  className="flex-1 px-4 py-2 text-sm font-medium bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors cursor-pointer"
                >
                  Deactivate
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Password Modal */}
      {showPasswordModal && tempPasswordData && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowPasswordModal(false)}>
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 space-y-5">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-amber-50 flex items-center justify-center">
                  <AlertTriangle className="h-5 w-5 text-amber-600" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-slate-800">Staff Credentials</h3>
                  <p className="text-[10px] text-slate-500 mt-0.5">Provide these credentials to the staff member</p>
                </div>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                <p className="text-[11px] text-amber-700">
                  <strong>Security Notice:</strong> Credentials will not be shown again. Staff must change password on first login.
                </p>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-[10px] font-medium text-slate-500 uppercase tracking-wide mb-1">Username</label>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 text-sm font-mono bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-slate-700">
                      {tempPasswordData.username}
                    </code>
                    <button
                      onClick={() => navigator.clipboard.writeText(tempPasswordData.username)}
                      className="p-2 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-medium text-slate-500 uppercase tracking-wide mb-1">Temporary Password</label>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 text-sm font-mono bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-slate-700">
                      {tempPasswordData.password}
                    </code>
                    <button
                      onClick={copyPassword}
                      className="p-2 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                      {copied ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  onClick={() => setShowPasswordModal(false)}
                  className="px-5 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-md transition-colors cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}