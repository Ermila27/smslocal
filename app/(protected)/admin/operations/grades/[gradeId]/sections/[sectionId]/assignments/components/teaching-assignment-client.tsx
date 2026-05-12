'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';

import {
  assignTeacherAction,
  reassignTeacherAction,
} from '@/modules/assignments/actions/assignment.actions';

import type {
  SectionTeachingAssignmentRow,
  SectionTeachingOverview,
  TeacherOption,
} from '@/modules/assignments/types';

import { AssignmentRow } from './assignment-row';
import { AssignTeacherDialog } from './assign-teacher-dialog';
import { ChangeTeacherDialog } from './change-teacher-dialog';
import { StatsCards } from './stats-cards';

interface Props {
  overview: SectionTeachingOverview;
  teachers: TeacherOption[];
}

export function TeachingAssignmentClient({
  overview,
  teachers,
}: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [assigningRow, setAssigningRow] =
    useState<SectionTeachingAssignmentRow | null>(null);
  const [changingRow, setChangingRow] =
    useState<SectionTeachingAssignmentRow | null>(null);

  function handleAssign(teacherId: string) {
    if (!assigningRow) return;

    startTransition(async () => {
      const result = await assignTeacherAction({
        staff_id: teacherId,
        grade_subject_id: assigningRow.grade_subject_id,
        section_id: overview.section.id,
        term_id: overview.term.id,
      });

      if (!result.success) {
        toast.error(
          result.error?.message ??
            'Failed to assign teacher.'
        );
        return;
      }

      toast.success('Teacher assigned successfully.');
      setAssigningRow(null);
      router.refresh();
    });
  }

  function handleChange(teacherId: string) {
    if (!changingRow?.assignment_id) return;

    const assignmentId = changingRow.assignment_id;

    startTransition(async () => {
      const result = await reassignTeacherAction({
        assignment_id: assignmentId,
        new_staff_id: teacherId,
      });

      if (!result.success) {
        toast.error(
          result.error?.message ??
            'Failed to change teacher.'
        );
        return;
      }

      toast.success('Teacher changed successfully.');
      setChangingRow(null);
      router.refresh();
    });
  }

  const hasSubjects =
    overview.assignments.length > 0;

  return (
    <div className="space-y-6">
      {!overview.term.assignable && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          This term is not active — teacher assignments are view-only.
        </div>
      )}

      <section className="border-b bg-white px-1 pb-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500">
              {overview.grade.level_name} / Section{' '}
              {overview.section.label} / {overview.term.name}
            </p>
            <h1 className="mt-1 text-2xl font-semibold text-slate-950">
              Teaching Assignments
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">
              {overview.term.assignable
                ? 'Assign official subject teachers for this section and term. Changes are confirmed before they are applied.'
                : 'View subject teacher assignments for this section.'}
            </p>
          </div>
        </div>
      </section>

      <StatsCards stats={overview.stats} />

      <section className="overflow-hidden border bg-white shadow-sm">
        <div className="border-b bg-slate-50 px-4 py-3">
          <h2 className="text-sm font-semibold text-slate-900">
            Subject Staffing
          </h2>
        </div>

        {hasSubjects ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px]">
              <thead className="border-b bg-white text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">
                    Subject
                  </th>
                  <th className="px-4 py-3 text-left font-semibold">
                    Teacher
                  </th>
                  <th className="px-4 py-3 text-left font-semibold">
                    Workload
                  </th>
                  <th className="px-4 py-3 text-left font-semibold">
                    Status
                  </th>
                  <th className="px-4 py-3 text-right font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {overview.assignments.map((row) => (
                  <AssignmentRow
                    key={row.grade_subject_id}
                    row={row}
                    teacher={
                      row.teacher_id
                        ? teachers.find(
                            (teacher) =>
                              teacher.id === row.teacher_id
                          )
                        : undefined
                    }
                    disabled={!overview.term.assignable || isPending}
                    onAssign={() => setAssigningRow(row)}
                    onChange={() => setChangingRow(row)}
                  />
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-6 py-12 text-center">
            <h3 className="text-sm font-semibold text-slate-900">
              No subjects configured
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Add subjects to this grade before assigning
              teachers.
            </p>
          </div>
        )}
      </section>

      <AssignTeacherDialog
        open={!!assigningRow}
        row={assigningRow}
        teachers={teachers}
        isSubmitting={isPending}
        onClose={() => setAssigningRow(null)}
        onConfirm={handleAssign}
      />

      <ChangeTeacherDialog
        open={!!changingRow}
        row={changingRow}
        teachers={teachers}
        isSubmitting={isPending}
        onClose={() => setChangingRow(null)}
        onConfirm={handleChange}
      />
    </div>
  );
}
