import { z } from 'zod';

const emptyToUndefined = (val: string) =>
  val.trim() === '' ? undefined : val;

// ====================== BASE HELPERS ======================
const optionalString = z
  .string()
  .trim()
  .transform(emptyToUndefined)
  .optional();

// ====================== VALIDATION ======================
export const studentValidation = {
  createStudent: z.object({
    first_name: z
      .string()
      .trim()
      .min(2, "First name must be at least 2 characters")
      .max(50, "First name is too long"),

    father_name: z
      .string()
      .trim()
      .min(2, "Father name is required")
      .max(50, "Father name is too long"),

    grand_father_name: optionalString,

    date_of_birth: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD")
      .transform(emptyToUndefined)
      .optional(),

    gender: z.enum(['Male', 'Female']),

    phone: z
      .string()
      .trim()
      .min(9, "Phone too short")
      .max(15, "Phone too long")
      .transform(emptyToUndefined)
      .optional(),

    address: optionalString,

    // National ID - basic validation (not unique yet)
    national_id: z
      .string()
      .trim()
      .min(8, "National ID is too short")
      .max(20, "National ID is too long")
      .transform(emptyToUndefined)
      .optional(),

    guardians: z.array(
      z.object({
        full_name: z
          .string()
          .trim()
          .min(3, "Guardian full name is required"),

        phone: z
          .string()
          .trim()
          .min(9, "Phone too short")
          .max(15, "Phone too long")
          .transform(emptyToUndefined)
          .optional(),

        relation: z.enum(['father', 'mother', 'guardian']),

        is_primary: z.boolean().default(false),
      })
    )
    .min(1, "At least one guardian is required")
    .refine((g) => g.some((x) => x.is_primary), {
      message: "At least one guardian must be marked as primary",
    }),
  }),

  updateStudent: z
    .object({
      first_name: z.string().trim().min(2).max(50).optional(),
      father_name: z.string().trim().min(2).max(50).optional(),
      grand_father_name: optionalString,

      date_of_birth: z
        .string()
        .trim()
        .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD")
        .transform(emptyToUndefined)
        .optional(),

      gender: z.enum(['Male', 'Female']).optional(),

      phone: z
        .string()
        .trim()
        .min(9)
        .max(15)
        .transform(emptyToUndefined)
        .optional(),

      address: optionalString,
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field must be provided",
    }),
};