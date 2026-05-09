// modules/assignment/validation/assignment.schema.ts
import { z } from 'zod';

export const assignmentValidation = {
  // ====================== CREATE ======================
  createAssignment: z.object({
    staff_id: z.string().uuid(),

    grade_subject_id: z.string().uuid(),
    section_id: z.string().uuid(),
    term_id: z.string().uuid(),
    created_by: z.string().uuid().nullable().optional(),
  }),

  // ====================== UPDATE STATUS ======================
  updateAssignmentStatus: z.object({
    assignment_id: z.string().uuid(),
    is_active: z.boolean(),
  }),
};
