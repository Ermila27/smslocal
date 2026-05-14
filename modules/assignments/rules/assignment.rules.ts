import { createError } from '@/core/errors';

export const AssignmentRules = {
  ensureStaffIsTeacher(role: string | null | undefined): void {
    if (!role || role.toLowerCase() !== 'teacher') {
      throw createError.forbidden(
        'Only teachers can be assigned to teach subjects.'
      );
    }
  },

  ensureStaffIsActive(isActive: boolean | null): void {
    if (isActive === false) {
      throw createError.businessRule(
        'Cannot assign an inactive staff member.'
      );
    }
  },

  ensureSectionIsActive(isActive: boolean | null): void {
    if (isActive === false) {
      throw createError.businessRule(
        'Cannot assign teachers to an inactive section.'
      );
    }
  },

  ensureGradeSubjectIsActive(isActive: boolean | null): void {
    if (isActive === false) {
      throw createError.businessRule(
        'Cannot assign an inactive curriculum subject.'
      );
    }
  },

  ensureSectionBelongsToGrade(
    sectionGradeId: string,
    gradeSubjectGradeId: string
  ): void {
    if (sectionGradeId !== gradeSubjectGradeId) {
      throw createError.businessRule(
        'Selected section does not belong to the curriculum grade.'
      );
    }
  },

  ensureSameAcademicYear(
    sectionYearId: string,
    gradeSubjectYearId: string
  ): void {
    if (sectionYearId !== gradeSubjectYearId) {
      throw createError.businessRule(
        'Section and curriculum mapping must belong to the same academic year.'
      );
    }
  },

  preventDuplicateActiveAssignment(exists: boolean): void {
    if (exists) {
      throw createError.conflict(
        'This subject already has an active teacher assignment for the selected section.'
      );
    }
  },

  ensureAcademicYearAllowsAssignments(
    status: string | null | undefined
  ): void {
    if (!status) {
      throw createError.businessRule(
        'Academic year status is unknown.'
      );
    }

    const blockedStatuses = ['ARCHIVED'];

    if (blockedStatuses.includes(status)) {
      throw createError.businessRule(
        `Cannot modify teaching assignments in an academic year that is ${status.toLowerCase()}.`
      );
    }
  },

  ensureAssignmentIsActive(isActive: boolean | null): void {
    if (isActive === false) {
      throw createError.businessRule(
        'Cannot reassign an inactive teaching assignment.'
      );
    }
  },

  preventSelfReplacement(
    currentTeacherId: string,
    newTeacherId: string
  ): void {
    if (currentTeacherId === newTeacherId) {
      throw createError.businessRule(
        'Cannot replace a teacher with themselves.'
      );
    }
  },
};
