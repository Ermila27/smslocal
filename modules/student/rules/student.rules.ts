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


};