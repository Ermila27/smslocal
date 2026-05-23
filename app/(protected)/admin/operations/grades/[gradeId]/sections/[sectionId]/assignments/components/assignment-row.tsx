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
    <tr className="border-b" style={{ borderColor: 'var(--color-border)' }}>
      {/* Subject Column */}
      <td className="px-4 py-3">
        <p className="text-sm font-medium" style={{ color: 'var(--color-foreground)' }}>
          {row.subject_name}
        </p>
        <p className="text-[10px] text-slate-400 mt-0.5">
          {row.subject_code || 'No code'}
        </p>
      </td>

      {/* Teacher Assignment Column */}
      <td className="px-4 py-3">
        {isAssigned ? (
          <div className="flex items-center gap-2">
            <UserCheck className="h-3.5 w-3.5 text-emerald-500" />
            <span className="text-sm font-medium" style={{ color: 'var(--color-foreground)' }}>
              {row.teacher_name}
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
            <span className="text-sm text-slate-500">Unassigned</span>
          </div>
        )}
      </td>

      {/* Workload Column */}
      <td className="px-4 py-3">
        {isAssigned ? (
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium" style={{ color: 'var(--color-foreground)' }}>
              {row.workload_count}
            </span>
            <span className="text-[10px] text-slate-400">classes</span>
            {highWorkload && (
              <span className="text-[9px] font-medium px-1.5 py-0.5 rounded-full bg-amber-50 text-amber-700">
                High
              </span>
            )}
          </div>
        ) : (
          <span className="text-sm text-slate-400">—</span>
        )}
      </td>

      {/* Status Column */}
      <td className="px-4 py-3">
        {isAssigned ? (
          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
            Assigned
          </span>
        ) : (
          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-amber-50 text-amber-700">
            Unassigned
          </span>
        )}
      </td>

      {/* Action Column */}
      <td className="px-4 py-3 text-right">
        {isAssigned ? (
          <button
            type="button"
            disabled={disabled}
            onClick={onChange}
            className="text-xs font-medium transition-colors hover:opacity-70 disabled:opacity-50 cursor-pointer"
            style={{ color: 'var(--color-sidebar-text)' }}
          >
            Change
          </button>
        ) : (
          <button
            type="button"
            disabled={disabled}
            onClick={onAssign}
            className="text-xs font-medium transition-colors hover:opacity-70 disabled:opacity-50 cursor-pointer"
            style={{ color: 'var(--color-primary)' }}
          >
            Assign
          </button>
        )}
      </td>
    </tr>
  );
}