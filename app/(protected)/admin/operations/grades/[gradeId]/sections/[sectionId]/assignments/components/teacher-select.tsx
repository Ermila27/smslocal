'use client';

import { useMemo, useState } from 'react';
import { Search, AlertTriangle } from 'lucide-react';

import type { TeacherOption } from '@/modules/assignments/types';
import { Input } from '@/shared/components/ui/input';
import { Badge } from '@/shared/components/ui/badge';
import { cn } from '@/lib/utils';

interface Props {
  teachers: TeacherOption[];
  selectedTeacherId: string | null;
  excludeTeacherId?: string | null;
  disabled?: boolean;
  onSelect: (teacherId: string) => void;
}

export function TeacherSelect({
  teachers,
  selectedTeacherId,
  excludeTeacherId,
  disabled,
  onSelect,
}: Props) {
  const [query, setQuery] = useState('');

  const filteredTeachers = useMemo(() => {
    const normalized = query.trim().toLowerCase();

    return teachers.filter((teacher) => {
      if (excludeTeacherId && teacher.id === excludeTeacherId) {
        return false;
      }

      if (!normalized) return true;

      return (
        teacher.name.toLowerCase().includes(normalized) ||
        teacher.staff_id_string.toLowerCase().includes(normalized)
      );
    });
  }, [excludeTeacherId, query, teachers]);

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
        <Input
          value={query}
          disabled={disabled}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search teacher name or staff ID"
          className="pl-9"
        />
      </div>

      <div className="max-h-72 overflow-y-auto border">
        {filteredTeachers.length > 0 ? (
          <div className="divide-y">
            {filteredTeachers.map((teacher) => {
              const isSelected =
                selectedTeacherId === teacher.id;
              const highWorkload =
                teacher.workload_count > 6;

              return (
                <button
                  key={teacher.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => onSelect(teacher.id)}
                  className={cn(
                    'flex w-full items-center justify-between gap-4 px-3 py-3 text-left transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60',
                    isSelected && 'bg-slate-100'
                  )}
                >
                  <span>
                    <span className="block text-sm font-medium text-slate-900">
                      {teacher.name}
                    </span>
                    <span className="block text-xs text-slate-500">
                      {teacher.staff_id_string}
                    </span>
                  </span>

                  <span className="flex items-center gap-2">
                    {highWorkload && (
                      <Badge
                        variant="warning"
                        className="gap-1"
                      >
                        <AlertTriangle className="h-3 w-3" />
                        High
                      </Badge>
                    )}
                    <span className="text-xs font-medium text-slate-600">
                      {teacher.workload_count} classes
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="px-4 py-8 text-center">
            <p className="text-sm font-medium text-slate-900">
              No teachers found
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Try a different search term.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
