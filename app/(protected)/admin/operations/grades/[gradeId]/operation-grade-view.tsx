'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  getGradeAction,
  getSectionsByGradeAction,
  bulkCreateSectionsAction,
} from '@/modules/academic/actions/academic.actions';
import type { Grade, Section } from '@/modules/academic/types/academic.types';
import { Loader2, Plus } from 'lucide-react';
import { queryKeys } from '@/lib/query-keys';
import { useAcademicYear } from '@/modules/academic/hooks/use-academic-year';

interface Props {
  gradeId: string;
  yearId: string;
  selectedYearLabel: string;
  initialGrade: Grade;
  initialSections: Section[];
}

function SectionCard({ section, gradeId, yearId }: { section: Section; gradeId: string; yearId: string }) {
  const { withYear } = useAcademicYear();
  return (
    <Link
      href={withYear(`/admin/operations/grades/${gradeId}/sections/${section.id}`)}
      className="block border rounded-lg px-5 py-4 hover:border-slate-300 hover:bg-slate-50 transition-colors"
      style={{ borderColor: 'var(--color-border)' }}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium" style={{ color: 'var(--color-foreground)' }}>Section {section.label}</p>
          {section.max_capacity && (
            <p className="text-xs text-slate-400 mt-1">Capacity: {section.max_capacity}</p>
          )}
        </div>
        {!section.is_active && (
          <span className="text-[10px] text-slate-400">Inactive</span>
        )}
      </div>
    </Link>
  );
}

function CreateSectionModal({
  open,
  onClose,
  gradeName,
  onMutate,
  isPending,
}: {
  open: boolean;
  onClose: () => void;
  gradeName: string;
  onMutate: (count: number) => void;
  isPending: boolean;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-lg w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
        <div className="p-5">
          <h3 className="text-base font-medium" style={{ color: 'var(--color-foreground)' }}>Add Sections</h3>
          <p className="text-xs text-slate-400 mt-1 mb-5">{gradeName}</p>
          <div className="grid grid-cols-3 gap-2">
            {[1, 2, 3, 4, 5, 6].map((count) => (
              <button
                key={count}
                onClick={() => onMutate(count)}
                disabled={isPending}
                className="py-2.5 border rounded-md text-sm font-medium transition-colors hover:border-slate-300 disabled:opacity-50 cursor-pointer"
                style={{ borderColor: 'var(--color-border)', color: 'var(--color-foreground)' }}
              >
                {count}
              </button>
            ))}
          </div>
          {isPending && (
            <div className="mt-4 flex items-center justify-center gap-2 text-xs text-slate-400">
              <Loader2 className="h-3 w-3 animate-spin" />
              Creating sections...
            </div>
          )}
          <div className="mt-5 flex justify-end">
            <button
              onClick={onClose}
              className="text-xs font-medium px-3 py-1.5 rounded-md transition-colors hover:bg-slate-100 cursor-pointer"
              style={{ color: 'var(--color-sidebar-text)' }}
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function OperationGradeView({
  gradeId,
  yearId,
  selectedYearLabel,
  initialGrade,
  initialSections,
}: Props) {
  const { withYear } = useAcademicYear();
  const queryClient = useQueryClient();
  const [showCreateModal, setShowCreateModal] = useState(false);

  const { data: grade } = useQuery({
    queryKey: queryKeys.academic.grades.detail(gradeId),
    queryFn: async () => {
      const res = await getGradeAction(gradeId);
      if (!res.success) throw new Error(res.error?.message || 'Failed to load grade');
      return res.data as Grade;
    },
    initialData: initialGrade,
    staleTime: 5 * 60 * 1000,
  });

  const { data: sections = [] } = useQuery({
    queryKey: queryKeys.academic.sections(gradeId, yearId),
    queryFn: async () => {
      const res = await getSectionsByGradeAction(gradeId, yearId);
      if (!res.success) throw new Error(res.error?.message || 'Failed to load sections');
      return res.data as Section[];
    },
    initialData: initialSections,
    enabled: !!yearId,
    staleTime: 5 * 60 * 1000,
  });

  const bulkCreateMutation = useMutation({
    mutationFn: (count: number) => bulkCreateSectionsAction({ grade_id: gradeId, year_id: yearId, count }),
    onSuccess: (result) => {
      if (result.success) {
        toast.success(result.message);
        queryClient.invalidateQueries({ queryKey: queryKeys.academic.sections(gradeId, yearId) });
        setShowCreateModal(false);
      } else {
        toast.error(result.error?.message || 'Failed to generate sections');
      }
    },
  });

  const activeSections = sections.filter(s => s.is_active).length;

  return (
    <div style={{ backgroundColor: 'var(--color-background)' }}>
    

      <div className="max-w-5xl mx-auto px-6 py-8">
        
        {/* Header */}
        <div className="flex items-start justify-between mb-8 pb-4 border-b" style={{ borderColor: 'var(--color-border)' }}>
          <div>
            <h1 className="text-xl font-semibold" style={{ color: 'var(--color-foreground)' }}>{grade.level_name}</h1>
            <div className="flex items-center gap-3 mt-2 text-sm">
              <span className="text-slate-500">{grade.education_level || 'Not specified'}</span>
              <span className="text-slate-300">•</span>
              <span className={grade.is_active ? 'text-emerald-600' : 'text-slate-400'}>
                {grade.is_active ? 'Active' : 'Inactive'}
              </span>
              <span className="text-slate-300">•</span>
              <span className="text-slate-500">{sections.length} sections</span>
              <span className="text-slate-300">•</span>
              <span className="text-slate-500">{activeSections} active</span>
            </div>
          </div>
          <Link
            href={withYear(`/admin/operations/grades/${grade.id}/subjects`)}
            className="text-sm font-medium transition-colors hover:opacity-70"
            style={{ color: 'var(--color-primary)' }}
          >
            Curriculum →
          </Link>
        </div>

        {/* Sections Section */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Sections</h2>
            {sections.length > 0 && (
              <button
                onClick={() => setShowCreateModal(true)}
                className="inline-flex items-center gap-1 text-xs font-medium transition-colors hover:opacity-70 cursor-pointer"
                style={{ color: 'var(--color-primary)' }}
              >
                <Plus className="h-3 w-3" />
                Add section
              </button>
            )}
          </div>

          {sections.length === 0 ? (
            <div className="border rounded-lg py-12 px-4 text-center" style={{ borderColor: 'var(--color-border)' }}>
              <p className="text-sm text-slate-500 mb-5">
                No sections for {grade.level_name} in {selectedYearLabel}.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {[1, 2, 3, 4, 5, 6].map((count) => (
                  <button
                    key={count}
                    onClick={() => bulkCreateMutation.mutate(count)}
                    disabled={bulkCreateMutation.isPending}
                    className="w-12 h-10 border rounded-md text-sm font-medium transition-colors hover:border-slate-300 disabled:opacity-50 cursor-pointer"
                    style={{ borderColor: 'var(--color-border)', color: 'var(--color-foreground)' }}
                  >
                    {count}
                  </button>
                ))}
              </div>
              {bulkCreateMutation.isPending && (
                <div className="mt-4 flex items-center justify-center gap-2 text-xs text-slate-400">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Creating sections...
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[...sections].sort((a, b) => a.label.localeCompare(b.label)).map((section) => (
                <SectionCard key={section.id} section={section} gradeId={grade.id} yearId={yearId} />
              ))}
            </div>
          )}
        </div>
      </div>

      <CreateSectionModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        gradeName={grade.level_name}
        onMutate={(count) => bulkCreateMutation.mutate(count)}
        isPending={bulkCreateMutation.isPending}
      />
    </div>
  );
}