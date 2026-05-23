import { createError } from '@/core/errors';
import type { PreviousEnrollment, GradeWithSections } from '../types/enrollment.types';

export const EnrollmentRules = {
  /**
   * 1. Enrollment allowed when year is in REGISTRATION or ACTIVE status
   */
  ensureCurrentAcademicYear(year: { status?: string } | null): void {
    if (!year) {
      throw createError.businessRule(
        'No academic year found. Create and activate a year first.'
      );
    }
    if (year.status !== 'REGISTRATION' && year.status !== 'ACTIVE') {
      const message = year.status === 'PLANNING'
        ? 'Academic year is in PLANNING. Move it to REGISTRATION to enroll students.'
        : year.status === 'FINALIZED' || year.status === 'ARCHIVED'
        ? `Academic year is ${year.status}. Enrollment is no longer allowed.`
        : 'Academic year must be in REGISTRATION or ACTIVE status for enrollment.';
      throw createError.businessRule(message);
    }
  },

  /**
   * 2. At least one term must exist
   */
  ensureHasActiveTerm(terms: Array<{ status: string }>): void {
    if (!terms || terms.length === 0) {
      throw createError.businessRule(
        'Cannot enroll. Create at least one term in the current academic year first.'
      );
    }
  },

  /**
   * 3. No duplicate Active enrollment in the current year
   */
  ensureNoActiveEnrollmentThisYear(existing: { status?: string | null } | null): void {
    if (existing?.status === 'Active') {
      throw createError.businessRule(
        'This student is already actively enrolled in the current academic year.'
      );
    }
  },

  /**
   * 4. Section must belong to the current academic year
   */
  ensureSectionBelongsToCurrentYear(sectionYearId: string, currentYearId: string): void {
    if (sectionYearId !== currentYearId) {
      throw createError.businessRule(
        'Selected section does not belong to the current academic year.'
      );
    }
  },

  /**
   * 5. Smart grade suggestion based on previous year outcome
   * Pass all grades sorted by display_order so we can compute "next grade"
   */
  getGradeSuggestion(
    previous: PreviousEnrollment | null,
    allGrades: Array<{ id: string; level_name: string; display_order: number }>
  ): {
    recommendedGradeId?: string;
    recommendedGradeName?: string;
    message: string;
  } {
    if (!previous) {
      return {
        message: 'New student — select the appropriate grade and section.',
      };
    }

    if (previous.outcome === 'FINISHED') {
      return {
        message: `Student finished Grade ${previous.grade_name}. No further enrollment available.`,
      };
    }

    const prevGrade = allGrades.find(g => g.level_name === previous.grade_name);

    if (previous.outcome === 'REPEATED' && prevGrade) {
      return {
        recommendedGradeId: prevGrade.id,
        recommendedGradeName: prevGrade.level_name,
        message: `Student repeated Grade ${prevGrade.level_name} last year. Same grade recommended.`,
      };
    }

    if (previous.outcome === 'PROMOTED' && prevGrade) {
      const nextGrade = allGrades.find(g => g.display_order === prevGrade.display_order + 1);
      if (nextGrade) {
        return {
          recommendedGradeId: nextGrade.id,
          recommendedGradeName: nextGrade.level_name,
          message: `Student was promoted from Grade ${prevGrade.level_name}. Suggested: ${nextGrade.level_name}.`,
        };
      }
      return {
        message: `Student was promoted from Grade ${prevGrade.level_name} but no higher grade found. Contact admin.`,
      };
    }

    return {
      message: previous.outcome
        ? `Previous outcome: ${previous.outcome}. Review and select manually.`
        : 'Student has prior enrollment records. Review and select grade.',
    };
  },

  /**
   * 6. Only 'Withdrawn' can be set manually by admin
   */
  ensureValidManualStatusUpdate(newStatus: string): void {
    if (newStatus !== 'Withdrawn') {
      throw createError.businessRule(
        "Only 'Withdrawn' can be set manually. Promotion/repetition is calculated automatically at year-end."
      );
    }
  },

  /**
   * 7. Capacity is a soft warning — warn but allow
   */
  warnIfSectionOverCapacity(section: { label: string; remaining_spots: number; status: string }): void {
    if (section.remaining_spots <= 0) {
      console.warn(
        `Section ${section.label} is ${section.status}. ${Math.abs(section.remaining_spots)} over capacity.`
      );
    } else if (section.remaining_spots <= 5) {
      console.warn(`Section ${section.label} has only ${section.remaining_spots} spots left.`);
    }
  },

  /**
   * 8. Mark grades as recommended based on suggestion
   */
  applySuggestionToGrades(
    grades: GradeWithSections[],
    recommendedGradeId?: string
  ): GradeWithSections[] {
    if (!recommendedGradeId) return grades;
    return grades.map(g => ({
      ...g,
      isRecommended: g.id === recommendedGradeId,
    }));
  },
};
