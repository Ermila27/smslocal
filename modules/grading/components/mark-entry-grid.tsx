"use client";

import { useState, useTransition, useEffect } from 'react';
import type { MarkEntryContext } from '../types/grading.types';
import { saveMarksAction } from '../actions/grading.action';
import { Loader2, Save, UserX, AlertCircle, Eye, Lock } from 'lucide-react';
import { toast } from 'sonner';

type CellState = {
  score: string;
  status: 'ABSENT' | null;
  isDirty: boolean;
};

type DraftState = Record<string, Record<string, CellState>>;

function initDrafts(context: MarkEntryContext): DraftState {
  const initial: DraftState = {};
  context.students.forEach(student => {
    initial[student.enrollmentId] = {};
    context.components.forEach(comp => {
      const mark = student.marks[comp.id];
      initial[student.enrollmentId][comp.id] = {
        score: mark?.score !== null && mark?.score !== undefined ? String(mark.score) : '',
        status: mark?.status ?? null,
        isDirty: false,
      };
    });
  });
  return initial;
}

export function MarkEntryGrid({ context, onInsightClick, isReadOnly = false }: { context: MarkEntryContext; onInsightClick?: (enrollmentId: string) => void; isReadOnly?: boolean }) {
  const [isPending, startTransition] = useTransition();
  const [savingComponentId, setSavingComponentId] = useState<string | null>(null);

  const [drafts, setDrafts] = useState<DraftState>(() => initDrafts(context));

  useEffect(() => {
    setDrafts(initDrafts(context));
  }, [context.teachingAssignmentId, context.termId]);

  const handleScoreChange = (enrollmentId: string, componentId: string, value: string, maxMark: number) => {
    if (value !== '' && !/^\d*\.?\d*$/.test(value)) return;
    const numValue = parseFloat(value);
    if (!isNaN(numValue) && numValue > maxMark) return;

    setDrafts(prev => ({
      ...prev,
      [enrollmentId]: {
        ...prev[enrollmentId],
        [componentId]: {
          score: value,
          status: null,
          isDirty: true,
        }
      }
    }));
  };

  const toggleAbsent = (enrollmentId: string, componentId: string) => {
    setDrafts(prev => {
      const current = prev[enrollmentId][componentId];
      const isAbsent = current.status === 'ABSENT';
      return {
        ...prev,
        [enrollmentId]: {
          ...prev[enrollmentId],
          [componentId]: {
            score: '',
            status: isAbsent ? null : 'ABSENT',
            isDirty: true,
          }
        }
      };
    });
  };

  const hasUnsavedChanges = (componentId: string) => {
    return Object.values(drafts).some(student => student[componentId]?.isDirty);
  };

  const handleSaveColumn = (componentId: string, componentLabel: string) => {
    const payloadMarks = context.students.map(student => {
      const cell = drafts[student.enrollmentId][componentId];
      const parsedScore = cell.score === '' ? null : parseFloat(cell.score);
      return {
        enrollmentId: student.enrollmentId,
        score: parsedScore,
        status: cell.status,
      };
    });

    const requestPayload = {
      teachingAssignmentId: context.teachingAssignmentId,
      termId: context.termId,
      componentId: componentId,
      marks: payloadMarks,
    };

    setSavingComponentId(componentId);
    startTransition(async () => {
      const result = await saveMarksAction(requestPayload);
      
      if (!result.success) {
        toast.error(`Failed to save ${componentLabel}`, {
          description: result.error?.message || 'Unknown error',
        });
      } else {
        toast.success(`${componentLabel} marks saved successfully`);
        setDrafts(prev => {
          const next = { ...prev };
          Object.keys(next).forEach(enrollmentId => {
             next[enrollmentId][componentId] = {
               ...next[enrollmentId][componentId],
               isDirty: false
             };
          });
          return next;
        });
      }
      setSavingComponentId(null);
    });
  };

  if (context.students.length === 0) {
    return (
      <div className="p-16 text-center text-muted-foreground border rounded-xl bg-muted/10">
        <AlertCircle className="w-6 h-6 mx-auto mb-2 opacity-60" />
        No students are enrolled in this section. Contact the registrar to enroll students.
      </div>
    );
  }

  return (
    <div className="w-full border border-border/80 rounded-xl bg-card shadow-sm overflow-hidden">
      {/* 
        This wrapper controls the entire responsive view. 
        max-h-[75vh] ensures the table container scrolls internally while keeping column/row headers fixed.
      */}
      <div className="overflow-auto max-h-[75vh] relative subtle-scrollbar">
        <table className="w-full text-left text-xs md:text-sm border-separate border-spacing-0">
          <thead>
            <tr className="bg-muted/90 backdrop-blur-md sticky top-0 z-30">
              {/* Static Index Column */}
              <th className="p-3 font-semibold text-muted-foreground border-b border-border/80 sticky left-0 top-0 bg-muted z-40 w-[45px] text-center">
                #
              </th>
              
              {/* STICKY STUDENT NAME COLUMN: Locks on both X and Y axis */}
              <th className="p-3 font-bold text-foreground border-b border-border/80 sticky left-[45px] top-0 bg-muted z-40 w-[130px] md:w-[240px] drop-shadow-[1px_0_0_rgba(0,0,0,0.08)]">
                Student Name
              </th>
              
              {/* ID Column (hidden on mobile to maximize viewport for grade inputs) */}
              <th className="hidden md:table-cell p-3 font-semibold text-muted-foreground border-b border-border/80 top-0 bg-muted z-20 w-[120px]">
                ID
              </th>
              
              {/* Dynamic Assessment Columns */}
              {context.components.map(comp => (
                <th key={comp.id} className="p-3 border-b border-l border-border/60 top-0 bg-muted/95 z-20 min-w-[130px] md:min-w-[200px]">
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-bold text-foreground truncate max-w-[75px] md:max-w-[130px]" title={comp.label}>
                        {comp.label}
                      </span>
                      <span className="text-[10px] md:text-xs bg-background/80 border px-1.5 py-0.5 rounded font-mono font-medium whitespace-nowrap">
                        Max: {comp.maxMark}
                      </span>
                    </div>
                    
                    {isReadOnly ? (
                      <div className="flex items-center justify-center w-full py-1.5 px-2 rounded text-[11px] md:text-xs font-semibold bg-muted/50 text-muted-foreground/60 border border-border/50 min-h-[32px] md:min-h-[36px]">
                        <span className="flex items-center gap-1">
                          <Lock className="w-3.5 h-3.5" />
                          Read-only
                        </span>
                      </div>
                    ) : (
                      <button
                        onClick={() => handleSaveColumn(comp.id, comp.label)}
                        disabled={isPending || !hasUnsavedChanges(comp.id)}
                        className={`flex items-center justify-center w-full py-1.5 px-2 rounded text-[11px] md:text-xs font-semibold transition-all min-h-[32px] md:min-h-[36px] ${
                          hasUnsavedChanges(comp.id) 
                            ? 'bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm'
                            : 'bg-background text-muted-foreground/40 border border-border/50 cursor-not-allowed'
                        }`}
                      >
                        {savingComponentId === comp.id ? (
                          <Loader2 className="w-3.5 h-3.5" />
                        ) : (
                          <span className="flex items-center gap-1">
                            <Save className="w-3.5 h-3.5" />
                            {hasUnsavedChanges(comp.id) ? 'Save' : 'Saved'}
                          </span>
                        )}
                      </button>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          
          <tbody className="divide-y divide-border/40">
            {context.students.map((student, index) => (
              <tr key={student.enrollmentId} className="hover:bg-muted/30 transition-colors group">
                {/* Index cell sticky to match head */}
                <td className="p-3 text-center text-muted-foreground/70 font-medium sticky left-0 bg-card group-hover:bg-muted/40 transition-colors z-10 border-b border-border/30">
                  {index + 1}
                </td>

                {/* STICKY STUDENT NAME CELL: Stays locked left on mobile screens */}
                <td className="p-3 font-semibold text-foreground sticky left-[45px] bg-card group-hover:bg-muted/40 transition-colors z-10 border-b border-border/30 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)] drop-shadow-[1px_0_0_rgba(0,0,0,0.05)]">
                  <button
                    onClick={() => onInsightClick?.(student.enrollmentId)}
                    className="flex items-center gap-1.5 w-full text-left truncate max-w-[120px] md:max-w-[220px] hover:text-primary transition-colors min-h-[36px]"
                  >
                    <span className="truncate">{student.fullName}</span>
                    <Eye className="w-4 h-4 shrink-0 text-muted-foreground/40 group-hover:text-muted-foreground/70 transition-colors" />
                  </button>
                </td>

                {/* Desktop ID Column */}
                <td className="hidden md:table-cell p-3 text-muted-foreground font-mono text-xs border-b border-border/30">
                  {student.admissionNumber}
                </td>
                
                {/* Responsive Grade Input Cells */}
                {context.components.map(comp => {
                  const cell = drafts[student.enrollmentId]?.[comp.id] ?? { score: '', status: null, isDirty: false };
                  const isAbsent = cell.status === 'ABSENT';

                  return (
                    <td key={comp.id} className={`p-2 border-b border-l border-border/30 transition-colors ${cell.isDirty ? 'bg-primary/[0.02]' : ''}`}>
                      <div className="flex items-center gap-1">
                        <div className="relative flex-1">
                          <input
                            type="text"
                            inputMode="decimal"
                            value={isAbsent ? 'ABS' : cell.score}
                            onChange={(e) => handleScoreChange(student.enrollmentId, comp.id, e.target.value, comp.maxMark)}
                            disabled={isAbsent || isPending || isReadOnly}
                            placeholder="-"
                            className={`w-full h-9 md:h-10 px-2 rounded border text-xs md:text-sm font-semibold transition-all outline-none text-center ${
                              isAbsent 
                                ? 'bg-destructive/10 text-destructive border-destructive/20 font-bold'
                                : cell.isDirty 
                                  ? 'border-primary ring-1 ring-primary/20 bg-background' 
                                  : isReadOnly
                                    ? 'border-input bg-muted/30 text-muted-foreground'
                                    : 'border-input bg-background focus:border-primary'
                              }`}
                          />
                        </div>
                        <button
                          onClick={() => toggleAbsent(student.enrollmentId, comp.id)}
                          disabled={isPending || isReadOnly}
                          title={isAbsent ? "Remove Absent" : "Mark Absent"}
                          className={`h-9 w-9 md:h-10 md:w-10 flex items-center justify-center rounded border transition-colors shrink-0 ${
                            isAbsent 
                              ? 'bg-destructive text-destructive-foreground border-destructive' 
                              : isReadOnly
                                ? 'bg-muted/30 text-muted-foreground/40 border-border/50 cursor-not-allowed'
                                : 'bg-background text-muted-foreground hover:bg-muted border-input'
                          }`}
                        >
                          <UserX className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}