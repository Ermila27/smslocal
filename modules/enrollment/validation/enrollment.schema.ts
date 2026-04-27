// modules/enrollment/validation/enrollment.schema.ts
import { z } from 'zod';

export const enrollmentValidation = {
  /**
   * Create new enrollment - main action
   * Enforces current year + active term constraints via service, but validates structure here
   */
  createEnrollment: z.object({
    student_id: z.string().uuid('Invalid student ID'),
    section_id: z.string().uuid('Invalid section ID'),
    // academic_year_id is intentionally omitted - we always use CURRENT year only
  }),

  /**
   * Update enrollment status - VERY restricted
   * Only 'Left' is allowed to be set manually by admin
   */
  updateEnrollmentStatus: z.object({
    enrollment_id: z.string().uuid('Invalid enrollment ID'),
    status: z.enum(['Left']),
  }),

  /**
   * For future year-end finalization (bulk update Promoted/Failed)
   */
  finalizeYear: z.object({
    academic_year_id: z.string().uuid('Invalid academic year ID'),
  }),
};

// Helper for client-side error extraction
export const getFieldError = (errors: z.ZodIssue[], field: string): string | undefined => {
  const issue = errors.find((e) => e.path.join('.') === field);
  return issue?.message;
};

export type CreateEnrollmentInput = z.infer<typeof enrollmentValidation.createEnrollment>;
export type UpdateEnrollmentStatusInput = z.infer<typeof enrollmentValidation.updateEnrollmentStatus>;