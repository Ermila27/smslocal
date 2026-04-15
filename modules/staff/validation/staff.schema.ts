// modules/staff/validation/staff.schema.ts
import { z } from 'zod';

export const staffValidation = {
  createStaff: z.object({
    first_name: z
      .string()
      .trim()
      .min(2, "First name must be at least 2 characters")
      .max(50, "First name is too long"),

    middle_name: z
      .string()
      .trim()
      .min(2, "Middle name (father's name) is required")
      .max(50, "Middle name is too long"),

    last_name: z
      .string()
      .trim()
      .min(2, "Last name (grandfather's name) is required")
      .max(50, "Last name is too long"),

    role: z.enum(['admin', 'registrar', 'teacher']),

    department: z
      .string()
      .trim()
      .max(100)
      .optional()
      .nullable(),

    national_id: z
      .string()
      .trim()
      .length(16, "Ethiopian National ID must be exactly 16 digits")
      .regex(/^\d{16}$/, "National ID must be 16 digits (0-9)")
      .optional()
      .nullable(),
  }),

  updateStaff: z.object({
    first_name: z.string().trim().min(2).max(50).optional(),
    middle_name: z.string().trim().min(2).max(50).optional(),
    last_name: z.string().trim().min(2).max(50).optional(),
    department: z.string().trim().max(100).optional().nullable(),
    national_id: z.string().trim().length(16).regex(/^\d{16}$/).optional().nullable(),
    is_active: z.boolean().optional(),
  }).refine(data => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  }),
};
