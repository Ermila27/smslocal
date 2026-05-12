'use client';

import { useEffect, useState } from 'react';

import type {
  SectionTeachingAssignmentRow,
  TeacherOption,
} from '@/modules/assignments/types';
import { Button } from '@/shared/components/ui/button';
import { Dialog } from '@/shared/components/ui/dialog';

import { TeacherSelect } from './teacher-select';

interface Props {
  open: boolean;
  row: SectionTeachingAssignmentRow | null;
  teachers: TeacherOption[];
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (teacherId: string) => void;
}

export function AssignTeacherDialog({
  open,
  row,
  teachers,
  isSubmitting,
  onClose,
  onConfirm,
}: Props) {
  const [selectedTeacherId, setSelectedTeacherId] =
    useState<string | null>(null);

  useEffect(() => {
    if (open) setSelectedTeacherId(null);
  }, [open]);

  const selectedTeacher = teachers.find(
    (teacher) => teacher.id === selectedTeacherId
  );

  return (
    <Dialog
      open={open}
      onClose={isSubmitting ? () => undefined : onClose}
      title="Assign Teacher"
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            type="button"
            loading={isSubmitting}
            disabled={!selectedTeacherId}
            onClick={() => {
              if (selectedTeacherId) {
                onConfirm(selectedTeacherId);
              }
            }}
          >
            Confirm Assignment
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="border bg-amber-50 px-3 py-3 text-sm text-amber-900">
          <p className="font-semibold">
            {row?.subject_name ?? 'Subject'} is currently
            unassigned.
          </p>
          <p className="mt-1">
            Select the official teacher for this subject and
            confirm the assignment.
          </p>
        </div>

        <TeacherSelect
          teachers={teachers}
          selectedTeacherId={selectedTeacherId}
          disabled={isSubmitting}
          onSelect={setSelectedTeacherId}
        />

        {selectedTeacher && (
          <div className="border bg-slate-50 px-3 py-3 text-sm">
            <span className="font-medium text-slate-900">
              Selected:
            </span>{' '}
            {selectedTeacher.name} ({selectedTeacher.staff_id_string})
          </div>
        )}
      </div>
    </Dialog>
  );
}
