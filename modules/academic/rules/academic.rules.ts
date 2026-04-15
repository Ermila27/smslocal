// modules/academic/rules/academic.rules.ts

import { AcademicYear, Term, TermStatus } from '../types/academic.types';
import { AppError, createError } from '@/core/errors';

const VALID_TRANSITIONS: Record<TermStatus, TermStatus[]> = {
  upcoming: ['active'],
  active: ['grading', 'upcoming'],
  grading: ['closed', 'active'],
  closed: [],
};

export const AcademicRules = {
  mustBeCurrentYear(year: AcademicYear | null): void {
    if (!year) {
      throw createError.businessRule('No active academic year found. Please set one first.');
    }
    if (!year.is_current) {
      throw createError.businessRule('Operation is only allowed on the current academic year.');
    }
  },

  termMustNotBeLocked(term: Term, action: 'enroll' | 'assign' | 'grade'): void {
    if (term.is_locked) {
      throw createError.businessRule(`Term is locked. Cannot perform ${action} operation.`);
    }
  },

  gradingMustBeAllowed(term: Term): void {
    if (term.status !== 'active' && term.status !== 'grading') {
      throw createError.businessRule(
        "Grading is only allowed when term status is 'active' or 'grading'."
      );
    }
  },

  studentCanOnlyBeEnrolledOncePerYear(alreadyEnrolled: boolean): void {
    if (alreadyEnrolled) {
      throw createError.businessRule('Student is already enrolled in this academic year.');
    }
  },

  sectionGradeCannotChange(originalGradeId: string, newGradeId: string): void {
    if (originalGradeId !== newGradeId) {
      throw createError.businessRule('Changing the grade of an existing section is not allowed.');
    }
  },

  warnIfManySections(sectionCount: number): void {
    if (sectionCount > 15) {
      console.warn(`[Warning] Creating many sections (${sectionCount}). Sections are usually created once when the school expands.`);
    }
  },

  validateTermStatusTransition(currentStatus: TermStatus, newStatus: TermStatus): void {
    if (currentStatus === newStatus) {
      throw createError.businessRule(`Term is already in '${newStatus}' status.`);
    }

    const allowedTransitions = VALID_TRANSITIONS[currentStatus];

    if (!allowedTransitions.includes(newStatus)) {
      const validOptions = allowedTransitions.length > 0
        ? allowedTransitions.map(s => `'${s}'`).join(', ')
        : 'none (terminal state)';

      throw createError.businessRule(
        `Invalid status transition from '${currentStatus}' to '${newStatus}'. ` +
        `Valid transitions from '${currentStatus}': ${validOptions}.`
      );
    }
  },

  canModifyTerm(term: Term): void {
    if (term.status === 'closed') {
      throw createError.businessRule(`Term is '${term.status}'. Closed terms cannot be modified.`);
    }
  },

  mustBeStatus(term: Term, status: TermStatus, action: string): void {
    if (term.status !== status) {
      throw createError.businessRule(
        `Cannot ${action} when term is '${term.status}'. Term must be '${status}'.`
      );
    }
  },

  validateNoConflictingTerms(
    termsInYear: Term[],
    targetTerm: Term,
    newStatus: Term['status']
  ): void {
    if (newStatus !== 'active' && newStatus !== 'grading') {
      return;
    }

    const conflictingTerms = termsInYear.filter(t => {
      if (t.id === targetTerm.id) return false;
      return t.status === newStatus;
    });

    if (conflictingTerms.length > 0) {
      const conflicting = conflictingTerms.map(t => `Term ${t.term_number} (${t.status})`).join(', ');
      throw createError.businessRule(
        `Cannot set term to '${newStatus}' - ${conflictingTerms.length} other term(s) in this academic year already have '${newStatus}' status: ${conflicting}. ` +
        `Only one '${newStatus}' term allowed per academic year.`
      );
    }
  },

  getStatusLabel(status: Term['status']): string {
    const labels: Record<Term['status'], string> = {
      upcoming: 'Upcoming',
      active: 'Active',
      grading: 'Grading',
      closed: 'Closed',
    };
    return labels[status];
  },

  getAllowedTransitions(currentStatus: TermStatus): TermStatus[] {
    return VALID_TRANSITIONS[currentStatus];
  },
};
