import { z } from 'zod';

export const enrollmentValidation = {
  createEnrollment: z.object({
    student_id: z.string().uuid('Invalid student ID'),
    section_id: z.string().uuid('Invalid section ID'),
    academic_year_id: z.string().uuid('Invalid academic year ID').optional(),
  }),

  updateEnrollmentStatus: z.object({
    enrollment_id: z.string().uuid('Invalid enrollment ID'),
    status: z.enum(['Withdrawn']),
  }),
};

export type CreateEnrollmentInput = z.infer<typeof enrollmentValidation.createEnrollment>;
export type UpdateEnrollmentStatusInput = z.infer<typeof enrollmentValidation.updateEnrollmentStatus>;
