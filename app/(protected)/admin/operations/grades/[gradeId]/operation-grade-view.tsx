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
      className="block group"
    >
      <div className="border-0 border-b border-gray-100 py-4 px-0 hover:bg-gray-50/50 -mx-2 px-2 rounded-lg transition-all">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-900">Section {section.label}</p>
            {section.max_capacity && (
              <p className="text-xs text-gray-500 mt-0.5">Capacity {section.max_capacity}</p>
            )}
          </div>
          {!section.is_active && (
            <span className="text-[11px] text-gray-400 bg-gray-50 px-2 py-0.5 rounded-full">Inactive</span>
          )}
        </div>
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
    <div className="fixed inset-0 bg-black/20 backdrop-blur-[1px] z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-xl w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
        <div className="p-6">
          <h3 className="text-lg font-medium text-gray-900">Add sections</h3>
          <p className="text-sm text-gray-500 mt-1 mb-6">{gradeName}</p>
          
          <div className="grid grid-cols-3 gap-2">
            {[1, 2, 3, 4, 5, 6].map((count) => (
              <button
                key={count}
                onClick={() => onMutate(count)}
                disabled={isPending}
                className="py-2.5 text-sm font-medium text-gray-700 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
              >
                {count}
              </button>
            ))}
          </div>
          
          {isPending && (
            <div className="mt-5 flex items-center justify-center gap-2 text-sm text-gray-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              Creating...
            </div>
          )}
          
          <div className="mt-6 flex justify-end">
            <button
              onClick={onClose}
              className="text-sm text-gray-500 hover:text-gray-700 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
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
    <div className="min-h-screen bg-white">
      <div className="max-w-4xl mx-auto px-6 py-10">
        
        {/* Header */}
        <div className="mb-10">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-gray-900">{grade.level_name}</h1>
              <div className="flex items-center gap-2 mt-2 text-sm text-gray-500">
                <span>{grade.education_level || 'Not specified'}</span>
                <span>·</span>
                <span>{sections.length} sections</span>
                <span>·</span>
                <span>{activeSections} active</span>
                <span>·</span>
                <span className={grade.is_active ? 'text-gray-700' : 'text-gray-400'}>
                  {grade.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>
            </div>
            <Link
              href={withYear(`/admin/operations/grades/${grade.id}/subjects`)}
              className="text-sm text-gray-500 hover:text-gray-900 transition-colors"
            >
              View curriculum →
            </Link>
          </div>
        </div>

        {/* Sections */}
        <div>
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xs font-medium text-gray-400 uppercase tracking-wider">Sections</h2>
            {sections.length > 0 && (
              <button
                onClick={() => setShowCreateModal(true)}
                className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 transition-colors cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Add section
              </button>
            )}
          </div>

          {sections.length === 0 ? (
            <div className="bg-gray-50/50 rounded-xl py-16 px-4 text-center">
              <p className="text-sm text-gray-500 mb-6">
                No sections for {grade.level_name} in {selectedYearLabel}.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {[1, 2, 3, 4, 5, 6].map((count) => (
                  <button
                    key={count}
                    onClick={() => bulkCreateMutation.mutate(count)}
                    disabled={bulkCreateMutation.isPending}
                    className="w-10 h-10 text-sm font-medium text-gray-700 bg-white border border-gray-200 hover:border-gray-300 rounded-lg transition-all disabled:opacity-50 cursor-pointer"
                  >
                    {count}
                  </button>
                ))}
              </div>
              {bulkCreateMutation.isPending && (
                <div className="mt-6 flex items-center justify-center gap-2 text-sm text-gray-500">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating sections...
                </div>
              )}
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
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