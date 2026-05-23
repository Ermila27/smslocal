import { z } from 'zod';

import { STAFF_ROLES } from '../types/staff.types';

export const staffValidation = {
  createStaff: z.object({
    first_name: z.string().trim().min(2).max(50),

    middle_name: z.string().trim().min(2).max(50),

    last_name: z.string().trim().min(2).max(50),

    role: z.enum(STAFF_ROLES),

    email: z.string().email().optional().nullable(),

    gender: z
      .enum(['male', 'female'])
      .optional()
      .nullable(),

    photo_url: z.string().url().optional().nullable(),

    hire_date: z.string().optional().nullable(),

    department: z.string().max(100).optional().nullable(),

    national_id: z.string().max(30).optional().nullable(),
  }),

  updateStaff: z.object({
    first_name: z.string().trim().min(2).max(50).optional(),

    middle_name: z.string().trim().min(2).max(50).optional(),

    last_name: z.string().trim().min(2).max(50).optional(),

    role: z.enum(STAFF_ROLES).optional(),

    email: z.string().email().optional().nullable(),

    gender: z
      .enum(['male', 'female'])
      .optional()
      .nullable(),

    photo_url: z.string().url().optional().nullable(),

    hire_date: z.string().optional().nullable(),

    department: z.string().max(100).optional().nullable(),

    national_id: z.string().max(30).optional().nullable(),

    is_active: z.boolean().optional(),
  }),
};

/* -------------------------------------------------------------------------- */
/*                                   DTOs                                     */
/* -------------------------------------------------------------------------- */

export type CreateStaffDto =
  z.infer<typeof staffValidation.createStaff>;

export type UpdateStaffDto =
  z.infer<typeof staffValidation.updateStaff>;