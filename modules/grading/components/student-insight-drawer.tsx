'use client';

import { useEffect, useState } from 'react';
import { Drawer } from '@/shared/components/ui/drawer';
import { Badge } from '@/shared/components/ui/badge';
import { Card } from '@/shared/components/ui/card';
import { getStudentTotalAction } from '../actions/grading.action';
import type { SubjectTotalRow } from '../repository/grading.repository.interface';
import type { MarkEntryContext } from '../types/grading.types';
import { Loader2, AlertCircle, BookOpen, FileQuestion } from 'lucide-react';

type Props = {
  open: boolean;
  onClose: () => void;
  enrollmentId: string | null;
  context: MarkEntryContext;
};

export function StudentInsightDrawer({ open, onClose, enrollmentId, context }: Props) {
  const [data, setData] = useState<SubjectTotalRow | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !enrollmentId) return;
    setLoading(true);
    setError(null);
    setData(null);

    getStudentTotalAction(
      context.teachingAssignmentId,
      context.termId,
      enrollmentId,
    ).then((result) => {
      if (result.success && result.data) {
        setData(result.data);
      } else if (result.success && !result.data) {
        setError('No marks have been entered for this student yet.');
      } else {
        setError(result.error?.message ?? 'Failed to load student data');
      }
    }).catch(() => {
      setError('An unexpected error occurred');
    }).finally(() => {
      setLoading(false);
    });
  }, [open, enrollmentId, context.teachingAssignmentId, context.termId]);

  const student = enrollmentId
    ? context.students.find((s) => s.enrollmentId === enrollmentId)
    : null;

  return (
    <Drawer open={open} onClose={onClose} title={student?.fullName ?? 'Student Insight'}>
      {loading && (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      )}

      {error && (
        <div className={`flex flex-col items-center justify-center py-20 gap-2 ${
          error === 'No marks have been entered for this student yet.'
            ? 'text-muted-foreground'
            : 'text-destructive'
        }`}>
          {error === 'No marks have been entered for this student yet.'
            ? <FileQuestion className="h-8 w-8" />
            : <AlertCircle className="h-8 w-8" />
          }
          <p className="text-sm">{error}</p>
        </div>
      )}

      {!loading && !error && data && (
        <div className="space-y-6">
          {/* Final Score Card */}
          <Card className="p-5 bg-primary/5 border-primary/10">
            <div className="text-center space-y-1">
              <p className="text-sm text-muted-foreground font-medium">Subject Total</p>
              <p className="text-4xl font-bold text-primary">{data.final_score}%</p>
              <p className="text-xs text-muted-foreground">
                {context.subjectName} &middot; {context.sectionLabel}
              </p>
            </div>
          </Card>

          {/* Per-Component Breakdown */}
          <div>
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
              <BookOpen className="h-4 w-4" />
              Component Breakdown
            </h3>
            <div className="space-y-2">
              {context.components.map((comp) => {
                const mark = student?.marks[comp.id];
                const score = mark?.score;
                const isAbsent = mark?.status === 'ABSENT';
                const contribution = score != null
                  ? ((score / comp.maxMark) * comp.weightPercentage).toFixed(2)
                  : '—';

                return (
                  <Card key={comp.id} className="p-4 flex items-center justify-between">
                    <div className="space-y-0.5">
                      <p className="font-semibold text-sm">{comp.label}</p>
                      <p className="text-xs text-muted-foreground">
                        Weight: {comp.weightPercentage}% &middot; Max: {comp.maxMark}
                      </p>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center gap-2">
                        {isAbsent ? (
                          <Badge variant="destructive">ABS</Badge>
                        ) : score != null ? (
                          <span className="text-lg font-bold">{score}</span>
                        ) : (
                          <span className="text-lg text-muted-foreground">—</span>
                        )}
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        {isAbsent ? '0%' : score != null ? `${contribution}%` : '—'}
                      </p>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>

          {/* Admission Info */}
          <div className="pt-2 text-xs text-muted-foreground border-t">
            <p>ID: {student?.admissionNumber ?? data.enrollment_id}</p>
          </div>
        </div>
      )}
    </Drawer>
  );
}
