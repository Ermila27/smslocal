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

export function ChangeTeacherDialog({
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
      title="Change Teacher"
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
            Confirm Change
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="border bg-slate-50 px-3 py-3 text-sm">
          <p className="font-semibold text-slate-900">
            {row?.subject_name ?? 'Subject'}
          </p>
          <p className="mt-1 text-slate-600">
            Current teacher:{' '}
            <span className="font-medium text-slate-900">
              {row?.teacher_name}
            </span>
          </p>
        </div>

        <TeacherSelect
          teachers={teachers}
          selectedTeacherId={selectedTeacherId}
          excludeTeacherId={row?.teacher_id}
          disabled={isSubmitting}
          onSelect={setSelectedTeacherId}
        />

        {selectedTeacher && (
          <div className="border border-amber-200 bg-amber-50 px-3 py-3 text-sm text-amber-900">
            Confirm changing this official assignment to{' '}
            <span className="font-semibold">
              {selectedTeacher.name}
            </span>
            .
          </div>
        )}
      </div>
    </Dialog>
  );
}
