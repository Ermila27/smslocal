import { z } from 'zod';

export const assignmentValidation = {
  createAssignment: z.object({
    staff_id: z.string().uuid(),
    grade_subject_id: z.string().uuid(),
    section_id: z.string().uuid(),
    created_by: z.string().uuid().nullable().optional(),
  }),
};
