import { AlertTriangle, UserCheck } from 'lucide-react';

import type {
  SectionTeachingAssignmentRow,
  TeacherOption,
} from '@/modules/assignments/types';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';

interface Props {
  row: SectionTeachingAssignmentRow;
  teacher?: TeacherOption;
  disabled?: boolean;
  onAssign: () => void;
  onChange: () => void;
}

export function AssignmentRow({
  row,
  teacher,
  disabled,
  onAssign,
  onChange,
}: Props) {
  const isAssigned = row.status === 'assigned';
  const highWorkload = row.workload_count > 6;

  return (
    <tr className="bg-white align-middle">
      <td className="px-4 py-4">
        <div>
          <p className="font-medium text-slate-950">
            {row.subject_name}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {row.subject_code || 'No subject code'}
          </p>
        </div>
      </td>

      <td className="px-4 py-4">
        {isAssigned ? (
          <div className="border bg-slate-50 px-3 py-2">
            <div className="flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-emerald-600" />
              <p className="font-medium text-slate-950">
                {row.teacher_name}
              </p>
            </div>
            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500">
              <span>
                Staff ID:{' '}
                {teacher?.staff_id_string ?? 'Unavailable'}
              </span>
              <span>
                Workload: {row.workload_count} classes
              </span>
            </div>
          </div>
        ) : (
          <div className="border border-amber-200 bg-amber-50 px-3 py-2">
            <div className="flex items-center gap-2 text-amber-800">
              <AlertTriangle className="h-4 w-4" />
              <p className="font-medium">
                Teacher required
              </p>
            </div>
            <p className="mt-1 text-xs text-amber-700">
              No teacher is assigned to this subject.
            </p>
          </div>
        )}
      </td>

      <td className="px-4 py-4">
        {isAssigned ? (
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-slate-900">
              {row.workload_count}
            </span>
            <span className="text-xs text-slate-500">
              classes
            </span>
            {highWorkload && (
              <Badge
                variant="warning"
                className="gap-1"
              >
                <AlertTriangle className="h-3 w-3" />
                High
              </Badge>
            )}
          </div>
        ) : (
          <span className="text-sm text-slate-400">
            Not applicable
          </span>
        )}
      </td>

      <td className="px-4 py-4">
        {isAssigned ? (
          <Badge variant="success">Assigned</Badge>
        ) : (
          <Badge
            variant="warning"
            className="bg-amber-100 text-amber-800 hover:bg-amber-100"
          >
            Unassigned
          </Badge>
        )}
      </td>

      <td className="px-4 py-4 text-right">
        {isAssigned ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={onChange}
          >
            Change Teacher
          </Button>
        ) : (
          <Button
            type="button"
            size="sm"
            disabled={disabled}
            onClick={onAssign}
          >
            Assign Teacher
          </Button>
        )}
      </td>
    </tr>
  );
}
