// modules/enrollment/rules/enrollment.rules.ts
import { createError } from '@/core/errors';
import type { PreviousEnrollmentSummary } from '../types/enrollment.types';

export class EnrollmentRuleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EnrollmentRuleError';
  }
}

export const EnrollmentRules = {
  /**
   * 1. Enrollment is only allowed in the CURRENT academic year
   */
  ensureCurrentAcademicYear(year: { is_current?: boolean } | null): void {
    if (!year || !year.is_current) {
      throw createError.businessRule(
        'Enrollment is only allowed in the current academic year. Please set a year as current first.'
      );
    }
  },

  /**
   * 2. There must be at least one ACTIVE term in the current year
   */
  ensureHasActiveTerm(terms: Array<{ status: string }>): void {
    const hasActiveTerm = terms.some(term => term.status === 'active');
    if (!hasActiveTerm) {
      throw createError.businessRule(
        'Cannot enroll students. Please activate at least one term in the current academic year.'
      );
    }
  },

  /**
   * 3. Student cannot have an Active enrollment in the same academic year
   */
  ensureNoActiveEnrollmentThisYear(existing: { status?: string | null } | null): void {
    if (existing && existing?.status === 'Active') {
      throw createError.businessRule(
        'This student is already actively enrolled in the current academic year.'
      );
    }
  },

  /**
   * 4. Smart grade suggestion for existing students (real school logic)
   */
  getGradeSuggestion(previous: PreviousEnrollmentSummary | null): {
    recommendedGradeId?: string;
    recommendedGradeName?: string;
    message: string;
  } {
    if (!previous) {
      return {
        recommendedGradeId: undefined,
        recommendedGradeName: undefined,
        message: 'New student - please select the appropriate grade and section.',
      };
    }

    switch (previous.status) {
      case 'Promoted':
        return {
          recommendedGradeId: undefined,
          recommendedGradeName: previous.grade_level,
          message: `Student was Promoted from Grade ${previous.grade_level}. Consider next grade.`,
        };
      case 'Failed':
        return {
          recommendedGradeId: undefined,
          recommendedGradeName: previous.grade_level,
          message: `Student Failed in Grade ${previous.grade_level}. Repeat same grade recommended.`,
        };
      case 'Left':
        return {
          recommendedGradeId: undefined,
          recommendedGradeName: undefined,
          message: 'Student previously Left. Please confirm before re-enrolling.',
        };
      case 'Active':
        return {
          recommendedGradeId: undefined,
          recommendedGradeName: previous.grade_level,
          message: 'Student is currently Active. They cannot enroll again this year.',
        };
      default:
        return {
          recommendedGradeId: undefined,
          recommendedGradeName: undefined,
          message: 'Student has previous enrollment. Please review and select correct grade.',
        };
    }
  },

  /**
   * 5. Only 'Left' status can be manually updated by admin
   */
  ensureValidManualStatusUpdate(newStatus: string): void {
    if (newStatus !== 'Left') {
      throw createError.businessRule(
        "Only 'Left' status can be updated manually. Promotion/Failed is calculated automatically from final_average."
      );
    }
  },

  /**
   * 6. Capacity warning (soft) - private schools often exceed slightly
   */
  warnIfSectionOverCapacity(remainingSpots: number, sectionLabel: string): void {
    if (remainingSpots < 0) {
      console.warn(`Warning: Section ${sectionLabel} is over capacity by ${Math.abs(remainingSpots)} students.`);
      // In UI we will show warning but still allow enrollment
    } else if (remainingSpots <= 3) {
      console.warn(`Warning: Section ${sectionLabel} has only ${remainingSpots} spots left.`);
    }
  },

  /**
   * 7. Prevent enrollment when term is not suitable
   */
  ensureTermAllowsEnrollment(termStatuses: Array<{ status: string }>): void {
    const hasActiveTerm = termStatuses.some(t => t.status === 'active');
    if (!hasActiveTerm) {
      throw createError.businessRule(
        'Enrollment is only allowed when at least one term is in "active" status.'
      );
    }
  },
};