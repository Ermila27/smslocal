// modules/student/rules/student.rules.ts
import { createError } from '@/core/errors';

export const StudentRules = {
  /**
   * Ensure Ethiopian naming standards
   */
  ensureEthiopianNaming(first_name: string, father_name: string): void {
    if (!first_name || first_name.trim().length < 2) {
      throw createError.validation('First name is required and must be at least 2 characters.');
    }

    if (!father_name || father_name.trim().length < 2) {
      throw createError.validation('Father name is required according to Ethiopian naming convention.');
    }
  },

  /**
   * Ensure guardians are valid and have exactly one primary guardian
   */
  ensureValidGuardians(guardians: Array<{
    first_name: string;
    last_name: string;
    relation_type: 'father' | 'mother' | 'guardian';
    is_primary: boolean;
  }>): void {
    if (!guardians || guardians.length === 0) {
      throw createError.validation('At least one guardian (father, mother, or other) is required.');
    }

    const primaryCount = guardians.filter(g => g.is_primary).length;

    if (primaryCount === 0) {
      throw createError.validation('At least one guardian must be marked as primary.');
    }

    if (primaryCount > 1) {
      throw createError.validation('Only one guardian can be marked as primary.');
    }
  },

  /**
   * Soft warning for potential duplicate student (name + father_name)
   * We do NOT block registration - only warn the user
   */
  warnIfSimilarStudentExists(similarExists: boolean): void {
    if (similarExists) {
      console.warn(
        '[Student Registration Warning] A student with similar first name and father name already exists. ' +
        'Please double-check if this is a new student.'
      );
      // In UI we can show a non-blocking confirmation dialog
    }
  },

  /**
   * Basic age validation - warning only (not hard block)
   */
  warnIfUnusualAge(date_of_birth: string | null, educationLevel: string): void {
    if (!date_of_birth) return;

    const age = Math.floor(
      (Date.now() - new Date(date_of_birth).getTime()) / (1000 * 60 * 60 * 24 * 365.25)
    );

    if (educationLevel === 'kindergarten' && (age < 3 || age > 7)) {
      console.warn(`[Age Warning] Student age ${age} may not be suitable for kindergarten.`);
    }

    if (educationLevel === 'primary' && (age < 6 || age > 15)) {
      console.warn(`[Age Warning] Student age ${age} may not be suitable for primary level.`);
    }
  },

  /**
   * Ensure student is not already enrolled in the current academic year
   * This rule is used during enrollment, not registration
   */
  ensureStudentNotCurrentlyEnrolled(isAlreadyEnrolled: boolean): void {
    if (isAlreadyEnrolled) {
      throw createError.businessRule(
        'This student is already enrolled in the current academic year.'
      );
    }
  },
};