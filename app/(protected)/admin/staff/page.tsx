'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import {
  getAllStaffAction,
  createStaffAction,
  deactivateStaffAction,
} from '@/modules/staff/actions/staff.actions';
import type { StaffRow } from '@/modules/staff/types/staff.types';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Dialog } from '@/shared/components/ui/dialog';
import {
  Users,
  Plus,
  Loader2,
  RefreshCw,
  UserX,
  ShieldCheck,
  GraduationCap,
  ClipboardList,
  ChevronRight,
  LayoutGrid,
  AlertTriangle,
  Copy,
  Check,
} from 'lucide-react';

type StaffRole = 'admin' | 'registrar' | 'teacher';

const ROLE_CONFIG: Record<StaffRole, { label: string; icon: React.ReactNode; color: string }> = {
  admin: { label: 'Admin', icon: <ShieldCheck className="h-3 w-3" />, color: 'bg-red-100 text-red-700 border-red-200' },
  registrar: { label: 'Registrar', icon: <ClipboardList className="h-3 w-3" />, color: 'bg-blue-100 text-blue-700 border-blue-200' },
  teacher: { label: 'Teacher', icon: <GraduationCap className="h-3 w-3" />, color: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
};

export default function StaffManagementPage() {
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [deactivating, setDeactivating] = useState<string | null>(null);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [tempPasswordData, setTempPasswordData] = useState<{ username: string; password: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const [formData, setFormData] = useState({
    first_name: '',
    middle_name: '',
    last_name: '',
    role: 'teacher' as StaffRole,
    department: '',
    national_id: '',
  });

  const loadStaff = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getAllStaffAction();
      if (result.success && result.data) {
        setStaff(result.data as StaffRow[]);
      } else {
        const errorMsg = typeof result.error === 'string' ? result.error : result.error?.message;
        toast.error(errorMsg || 'Failed to load staff');
      }
    } catch {
      toast.error('Failed to load staff');
    }
    setLoading(false);
  }, []);

  useEffect(() => { loadStaff(); }, [loadStaff]);

  const handleCreate = async () => {
    if (!formData.first_name.trim() || !formData.middle_name.trim() || !formData.last_name.trim()) {
      toast.error('Please fill in all required fields');
      return;
    }

    setCreating(true);
    try {
      const result = await createStaffAction({
        first_name: formData.first_name.trim(),
        middle_name: formData.middle_name.trim(),
        last_name: formData.last_name.trim(),
        role: formData.role,
        department: formData.department.trim() || undefined,
        national_id: formData.national_id.trim() || undefined,
      });

      if (result.success) {
        const data = result as { success: true; username?: string; temporaryPassword?: string; message?: string };
        toast.success(result.message || 'Staff created successfully');
        
        if (data.username && data.temporaryPassword) {
          setTempPasswordData({ username: data.username, password: data.temporaryPassword });
          setShowPasswordModal(true);
        }
        
        setShowCreateModal(false);
        setFormData({
          first_name: '',
          middle_name: '',
          last_name: '',
          role: 'teacher',
          department: '',
          national_id: '',
        });
        loadStaff();
      } else {
        const errorMsg = typeof result.error === 'string' ? result.error : result.error?.message;
        toast.error(errorMsg || 'Failed to create staff');
      }
    } catch {
      toast.error('An unexpected error occurred');
    }
    setCreating(false);
  };

  const handleDeactivate = async (staffMember: StaffRow) => {
    if (!confirm(`Are you sure you want to deactivate ${staffMember.username || staffMember.first_name}?`)) {
      return;
    }

    setDeactivating(staffMember.id);
    try {
      const result = await deactivateStaffAction(staffMember.id);
      if (result.success) {
        toast.success('Staff deactivated successfully');
        loadStaff();
      } else {
        const errorMsg = typeof result.error === 'string' ? result.error : result.error?.message;
        toast.error(errorMsg || 'Failed to deactivate staff');
      }
    } catch {
      toast.error('An unexpected error occurred');
    }
    setDeactivating(null);
  };

  const copyPassword = () => {
    if (tempPasswordData) {
      navigator.clipboard.writeText(`Username: ${tempPasswordData.username}\nPassword: ${tempPasswordData.password}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const activeStaff = staff.filter(s => s.is_active !== false);

  return (
    <div className="flex flex-col h-full bg-slate-50 min-h-screen font-sans text-slate-900">
      <div className="bg-white border-b px-6 py-3 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-slate-500 text-sm">
            <LayoutGrid className="h-4 w-4" />
            <span>Admin</span>
            <ChevronRight className="h-3 w-3" />
            <span className="text-slate-900 font-semibold">Staff Management</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={loadStaff} disabled={loading} className="h-8 text-xs">
            <RefreshCw className={`mr-2 h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button size="sm" onClick={() => setShowCreateModal(true)} className="h-8 text-xs bg-indigo-600 hover:bg-indigo-700">
            <Plus className="mr-2 h-3 w-3" />
            Add Staff
          </Button>
        </div>
      </div>

      <div className="flex-1 p-6">
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="bg-white border rounded-md p-4">
            <div className="text-2xl font-bold text-slate-900">{activeStaff.length}</div>
            <div className="text-xs text-slate-500">Active Staff</div>
          </div>
          <div className="bg-white border rounded-md p-4">
            <div className="text-2xl font-bold text-red-600">{activeStaff.filter(s => s.role === 'admin').length}</div>
            <div className="text-xs text-slate-500">Administrators</div>
          </div>
          <div className="bg-white border rounded-md p-4">
            <div className="text-2xl font-bold text-blue-600">{activeStaff.filter(s => s.role === 'registrar').length}</div>
            <div className="text-xs text-slate-500">Registrars</div>
          </div>
          <div className="bg-white border rounded-md p-4">
            <div className="text-2xl font-bold text-emerald-600">{activeStaff.filter(s => s.role === 'teacher').length}</div>
            <div className="text-xs text-slate-500">Teachers</div>
          </div>
        </div>

        <div className="bg-white border rounded-md shadow-sm">
          <div className="px-4 py-3 border-b bg-slate-50/50">
            <h2 className="text-sm font-bold text-slate-700">Staff Directory</h2>
          </div>

          {loading ? (
            <div className="p-8 flex justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
            </div>
          ) : activeStaff.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16">
              <Users className="h-12 w-12 text-slate-200 mb-3" />
              <p className="text-slate-500 font-medium">No staff members yet</p>
              <p className="text-slate-400 text-sm mt-1">Click "Add Staff" to create the first staff member</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 border-b">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Name</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Username</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Role</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Department</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Staff ID</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {activeStaff.map((member) => {
                    const roleConfig = ROLE_CONFIG[member.role as StaffRole] || ROLE_CONFIG.teacher;
                    return (
                      <tr key={member.id} className="hover:bg-slate-50/50">
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-900">
                            {member.first_name} {member.middle_name} {member.last_name}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-mono text-sm bg-slate-100 px-2 py-0.5 rounded">
                            {member.username || 'N/A'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium border ${roleConfig.color}`}>
                            {roleConfig.icon}
                            {roleConfig.label}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-slate-600">
                          {member.department || '-'}
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-mono text-xs text-slate-500">
                            {member.staff_id_string || 'Pending'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeactivate(member)}
                            disabled={deactivating === member.id}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50 h-7 text-xs"
                          >
                            {deactivating === member.id ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <UserX className="h-3 w-3" />
                            )}
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <Dialog open={showCreateModal} onClose={() => setShowCreateModal(false)} title="Add New Staff">
        <div className="space-y-4">
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-md">
            <p className="text-xs text-blue-700">
              <strong>Ethiopian Naming:</strong> First name, Middle name (father), Last name (grandfather)
            </p>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600">First Name *</label>
            <Input
              value={formData.first_name}
              onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
              placeholder="Given name"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600">Middle Name (Father) *</label>
            <Input
              value={formData.middle_name}
              onChange={(e) => setFormData({ ...formData, middle_name: e.target.value })}
              placeholder="Father's name"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600">Last Name (Grandfather) *</label>
            <Input
              value={formData.last_name}
              onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
              placeholder="Grandfather's name"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600">Role *</label>
            <div className="grid grid-cols-3 gap-2">
              {(['admin', 'registrar', 'teacher'] as StaffRole[]).map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setFormData({ ...formData, role })}
                  className={`p-2 border rounded text-xs font-medium transition-colors ${
                    formData.role === role
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {ROLE_CONFIG[role].icon}
                  <span className="ml-1">{ROLE_CONFIG[role].label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600">Department</label>
            <Input
              value={formData.department}
              onChange={(e) => setFormData({ ...formData, department: e.target.value })}
              placeholder="e.g., Science, Mathematics"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600">National ID</label>
            <Input
              value={formData.national_id}
              onChange={(e) => setFormData({ ...formData, national_id: e.target.value.replace(/\D/g, '').slice(0, 16) })}
              placeholder="16-digit national ID"
              maxLength={16}
            />
            <p className="text-[10px] text-slate-400">Ethiopian National ID: 16 digits</p>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button variant="outline" onClick={() => setShowCreateModal(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreate} disabled={creating}>
              {creating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Create Staff
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog open={showPasswordModal} onClose={() => setShowPasswordModal(false)} title="Staff Credentials">
        {tempPasswordData && (
          <div className="space-y-4">
            <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-md">
              <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5" />
              <div className="text-sm">
                <p className="font-semibold text-amber-800">Important Security Notice</p>
                <p className="text-amber-700 mt-1">
                  Provide these credentials to the staff member securely. They will be required to change their password on first login.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600">Username</label>
                <div className="flex items-center gap-2">
                  <Input value={tempPasswordData.username} readOnly className="font-mono" />
                  <Button variant="outline" size="sm" onClick={() => navigator.clipboard.writeText(tempPasswordData.username)}>
                    Copy
                  </Button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600">Temporary Password</label>
                <div className="flex items-center gap-2">
                  <Input value={tempPasswordData.password} readOnly className="font-mono" />
                  <Button variant="outline" size="sm" onClick={copyPassword}>
                    {copied ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t">
              <Button onClick={() => setShowPasswordModal(false)}>
                Done
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
