// modules/assignments/rules/assignment.rules.ts
import { createError } from '@/core/errors';

export const AssignmentRules = {
  ensureStaffIsTeacher(role: string | null | undefined): void {
    if (!role || role !== 'teacher') {
      throw createError.forbidden('Only teachers can be assigned to teach subjects.');
    }
  },

  preventDuplicateAssignment(exists: boolean): void {
    if (exists) {
      throw createError.conflict('This subject is already assigned to this section for the selected term.');
    }
  },

  preventDeactivateIfHasMarks(hasMarks: boolean): void {
    if (hasMarks) {
      throw createError.businessRule(
        'Cannot deactivate assignment because it has recorded marks. Archive or clear the marks first.'
      );
    }
  },

  ensureTermIsOpen(term: { status: string | null; is_locked: boolean | null } | null): void {
    if (!term) {
      throw createError.notFound('Term not found.');
    }

    if (term.status === 'closed' || term.status === 'grading') {
      throw createError.businessRule(
        `Cannot create or modify assignments in a term that is ${term.status}.`
      );
    }

    if (term.is_locked === true) {
      throw createError.businessRule('This term is locked and cannot accept new assignments.');
    }
  },

  ensureSectionBelongsToGrade(sectionGradeId: string, gradeSubjectGradeId: string): void {
    if (sectionGradeId !== gradeSubjectGradeId) {
      throw createError.businessRule(
        'Section does not belong to the grade of the selected subject. Please select a compatible section.'
      );
    }
  },

  ensureGradeSubjectIsActive(isActive: boolean | null): void {
    if (isActive === false) {
      throw createError.businessRule('Cannot assign an inactive subject to a section.');
    }
  },

  ensureSectionIsActive(isActive: boolean | null): void {
    if (isActive === false) {
      throw createError.businessRule('Cannot assign to an inactive section.');
    }
  },

  ensureStaffIsActive(isActive: boolean | null): void {
    if (isActive === false) {
      throw createError.businessRule('Cannot assign an inactive staff member.');
    }
  },

 
  ensureSameAcademicYear(
  sectionYearId: string,
  termYearId: string,
  gradeSubjectYearId: string
): void {
  const allMatch =
    sectionYearId === termYearId &&
    termYearId === gradeSubjectYearId;

  if (!allMatch) {
    throw createError.businessRule(
      'Section, term, and curriculum mapping must belong to the same academic year.'
    );
  }
},
};

