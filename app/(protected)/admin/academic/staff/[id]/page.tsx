'use client';

import React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  getStaffProfileAction,
} from '@/modules/staff/actions/staff.actions';
import { StaffActions } from '@/modules/staff/components/staff-actions';
import { ResetStaffPassword } from '@/modules/staff/components/reset-staff-password';
import { queryKeys } from '@/lib/query-keys';
import {
  ArrowLeft,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';

export default function StaffDetailPage() {
  const params = useParams();
  const staffId = params.id as string;

  const { data: profile, isLoading, isError, refetch } = useQuery({
    queryKey: queryKeys.staff.detail(staffId),
    queryFn: async () => {
      const res = await getStaffProfileAction(staffId);
      if (!res.success || !res.data) {
        throw new Error(res.error?.message || 'Staff not found');
      }
      return res.data;
    },
  });

  const assignments = profile?.assignments ?? [];
  const workload = {
    assignments_count: assignments.length,
    sections_count: new Set(assignments.map((a) => a.section_id)).size,
    subjects_count: new Set(assignments.map((a) => a.subject_id)).size,
  };

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-6 p-6">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 bg-slate-200 rounded-lg" />
          <div className="h-5 w-40 bg-slate-200 rounded" />
        </div>
        <div className="rounded-xl border bg-white p-6">
          <div className="flex items-start gap-5">
            <div className="h-20 w-20 rounded-xl bg-slate-200" />
            <div className="flex-1 space-y-4">
              <div className="flex items-center gap-3">
                <div className="h-7 w-48 bg-slate-200 rounded" />
                <div className="h-5 w-16 bg-slate-200 rounded-full" />
              </div>
              <div className="h-4 w-24 bg-slate-200 rounded" />
              <div className="grid grid-cols-2 gap-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="space-y-1">
                    <div className="h-3 w-16 bg-slate-200 rounded" />
                    <div className="h-4 w-32 bg-slate-200 rounded" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="rounded-xl border bg-white p-5">
              <div className="h-3 w-20 bg-slate-200 rounded mb-3" />
              <div className="h-8 w-12 bg-slate-200 rounded" />
            </div>
          ))}
        </div>
        <div className="rounded-xl border bg-white">
          <div className="border-b px-6 py-4">
            <div className="h-5 w-40 bg-slate-200 rounded" />
          </div>
          <div className="divide-y divide-slate-100">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex items-center px-6 py-4">
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-36 bg-slate-200 rounded" />
                  <div className="h-3 w-20 bg-slate-200 rounded" />
                </div>
                <div className="h-4 w-24 bg-slate-200 rounded" />
                <div className="h-4 w-16 bg-slate-200 rounded ml-6" />
                <div className="h-4 w-20 bg-slate-200 rounded ml-6" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (isError || !profile) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <div className="h-12 w-12 rounded-full bg-red-50 border border-red-200 flex items-center justify-center mb-4">
          <AlertCircle className="h-6 w-6 text-red-500" />
        </div>
        <p className="text-sm font-semibold text-slate-900">Failed to load staff profile</p>
        <p className="text-xs text-slate-500 mt-1 mb-4">An error occurred while fetching staff data.</p>
        <button
          onClick={() => refetch()}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {/* Back link */}
      <div>
        <Link
          href="/admin/academic/staff"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Staff Directory
        </Link>
      </div>

      {/* Header Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="flex items-start gap-5">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-slate-100 border border-slate-200 text-2xl font-bold text-slate-700">
              {profile.first_name[0]}
              {profile.last_name[0]}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-xl font-bold text-slate-900">
                  {profile.full_name}
                </h1>
                <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${
                  profile.is_active
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-red-50 text-red-700 border-red-200'
                }`}>
                  <span className={`h-1 w-1 rounded-full mr-1.5 ${profile.is_active ? 'bg-emerald-500' : 'bg-red-500'}`} />
                  {profile.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>

              <span className="mt-1.5 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium border bg-indigo-50 text-indigo-700 border-indigo-200">
                {profile.role.charAt(0).toUpperCase() + profile.role.slice(1)}
              </span>

              <div className="mt-5 grid grid-cols-1 gap-x-8 gap-y-3 text-sm md:grid-cols-2 lg:grid-cols-3">
                <InfoItem label="Staff ID" value={profile.staff_id_string || '—'} />
                <InfoItem label="Username" value={profile.username || '—'} />
                <InfoItem label="Middle Name" value={profile.middle_name || '—'} />
                <InfoItem label="Department" value={profile.department || '—'} />
                <InfoItem label="Email" value={profile.email || '—'} />
                <InfoItem label="Gender" value={profile.gender || '—'} />
                <InfoItem label="Hire Date" value={profile.hire_date || '—'} />
                <InfoItem label="National ID" value={profile.national_id || '—'} />
              </div>
            </div>
          </div>

          <div className="flex gap-3 shrink-0">
            <a
              href={`/admin/academic/staff/${profile.id}/edit`}
              className="inline-flex items-center rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Edit Staff
            </a>

            <ResetStaffPassword
              staffId={profile.id}
              staffName={profile.full_name}
              isActive={profile.is_active}
            />

            <StaffActions
              staffId={profile.id}
              isActive={profile.is_active}
              staffName={profile.full_name}
            />
          </div>
        </div>
      </div>

      {/* Workload Stats (teacher only) */}
      {profile.role === 'teacher' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <StatCard title="Assignments" value={workload.assignments_count} />
          <StatCard title="Sections" value={workload.sections_count} />
          <StatCard title="Subjects" value={workload.subjects_count} />
        </div>
      )}

      {/* Teaching Assignments (teacher only) */}
      {profile.role === 'teacher' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-6 py-4">
            <h2 className="text-sm font-bold text-slate-900">Teaching Assignments</h2>
            <p className="text-xs text-slate-500 mt-0.5">Current teaching responsibilities.</p>
          </div>

          {assignments.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              No teaching assignments found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-slate-100 bg-slate-50/50">
                  <tr>
                    <th className="px-5 py-3 text-left text-[10px] font-bold text-slate-500 uppercase tracking-wider">Subject</th>
                    <th className="px-5 py-3 text-left text-[10px] font-bold text-slate-500 uppercase tracking-wider">Grade</th>
                    <th className="px-5 py-3 text-left text-[10px] font-bold text-slate-500 uppercase tracking-wider">Section</th>
                    <th className="px-5 py-3 text-left text-[10px] font-bold text-slate-500 uppercase tracking-wider">Assigned</th>
                    <th className="px-5 py-3 text-left text-[10px] font-bold text-slate-500 uppercase tracking-wider">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {assignments.map((assignment) => (
                    <tr key={assignment.assignment_id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-5 py-4">
                        <p className="text-sm font-semibold text-slate-900">{assignment.subject_name}</p>
                        {assignment.subject_code && (
                          <p className="text-[11px] text-slate-500 font-mono mt-0.5">{assignment.subject_code}</p>
                        )}
                      </td>
                      <td className="px-5 py-4 text-sm text-slate-700">{assignment.grade_name}</td>
                      <td className="px-5 py-4 text-sm text-slate-700">{assignment.section_label}</td>
                      <td className="px-5 py-4 text-sm text-slate-700">{assignment.assigned_at ? new Date(assignment.assigned_at).toLocaleDateString() : '-'}</td>
                      <td className="px-5 py-4 text-sm text-slate-700">{assignment.is_active ? 'Active' : 'Ended'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* System Information */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-sm font-bold text-slate-900">System Information</h2>
        <div className="mt-4 grid grid-cols-1 gap-x-8 gap-y-3 text-sm md:grid-cols-2 lg:grid-cols-3">
          <InfoItem label="Created At" value={profile.created_at ? new Date(profile.created_at).toLocaleDateString() : '-'} />
          <InfoItem label="Must Change Password" value={profile.must_change_password ? 'Yes' : 'No'} />
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                 HELPERS                                    */
/* -------------------------------------------------------------------------- */

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{label}</p>
      <p className="mt-0.5 text-sm font-semibold text-slate-800">{value}</p>
    </div>
  );
}

function StatCard({ title, value }: { title: string; value: number }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{title}</p>
      <p className="mt-2 text-3xl font-bold text-slate-900">{value}</p>
    </div>
  );
}
