// modules/academic/rules/academic.rules.ts
/*Both rules:
- Consume a single boolean fact loaded by the service layer
- Return void on allowed or throw BUSINESS_RULE on blocked
- Pure functions — no imports from Supabase, no repository, no DB
- Follow the exact same pattern as EnrollmentRules and AssignmentRules*/

import { createError } from "@/core/errors";

export const AcademicRules = {
  ensureSectionHasNoActiveEnrollments(
    hasActiveEnrollments: boolean
  ): void {
    if (hasActiveEnrollments) {
      throw createError.businessRule(
        "Cannot delete section. This section has active student enrollments."
      );
    }
  },

  ensureNoMarksExistForMapping(
    hasRecordedMarks: boolean
  ): void {
    if (hasRecordedMarks) {
      throw createError.businessRule(
        "Cannot modify grading structure. Marks have already been recorded for this subject. Remove marks first or create a new mapping."
      );
    }
  },
};
