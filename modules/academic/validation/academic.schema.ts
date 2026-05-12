import { z } from 'zod';

const uuid = z.string().uuid("Invalid UUID");

const academicYearLabel = z
  .string()
  .trim()
  .regex(/^\d{4}\/\d{4}$/, "Must be format YYYY/YYYY (e.g. 2026/2027)")
  .refine(
    (val) => {
      const [start, end] = val.split('/').map(Number);
      return end === start + 1;
    },
    { message: "End year must be one year after start year" }
  );

const gradeName = z
  .string()
  .min(1, "Grade name is required")
  .max(50, "Grade name must be 50 characters or less")
  .trim();

const educationLevel = z
  .enum(["kindergarten", "primary", "middle", "highschool"])
  .optional();

const displayOrder = z
  .number()
  .int()
  .min(1)
  .max(100)
  .optional();

const termNumber = z
  .number()
  .int()
  .min(1, "Term number must be at least 1")
  .max(4, "Term number cannot exceed 4");

export const academicValidation = {
  // ====================== ACADEMIC YEAR ======================
  createAcademicYear: z.object({
    label: academicYearLabel,
  }),

  transitionAcademicYearStatus: z.object({
    year_id: uuid,
    status: z.enum(["PLANNING", "REGISTRATION", "ACTIVE", "FINALIZED", "ARCHIVED"]),
  }),

  // ====================== TERM ======================
  createTerm: z.object({
    academic_year_id: uuid,
    term_number: termNumber,
    start_date: z.string().datetime({ offset: true }).optional(),
    end_date: z.string().datetime({ offset: true }).optional(),
  }).refine(
    (data) => !data.start_date || !data.end_date || new Date(data.end_date) >= new Date(data.start_date),
    { message: "End date must be after or equal to start date", path: ["end_date"] }
  ),

  transitionTermStatus: z.object({
    term_id: uuid,
    status: z.enum(["upcoming", "active", "grading", "closed"]),
  }),

  bulkCreateTerms: z.object({
    year_id: uuid,
    count: z.number().int().min(1, "Must create at least 1 term").max(4, "Cannot create more than 4 terms"),
  }),

  // ====================== GRADE ======================
  createGrade: z.object({
    level_name: gradeName,
    education_level: educationLevel,
    display_order: displayOrder,
  }),

  updateGrade: z.object({
    grade_id: uuid,
    level_name: gradeName.optional(),
    education_level: educationLevel,
    display_order: displayOrder,
    is_active: z.boolean().optional(),
  }),

  // ====================== SECTION ======================
  createSection: z.object({
    academic_year_id: uuid,
    grade_id: uuid,
    label: z
      .string()
      .trim()
      .min(1, "Section label is required (e.g. '9-A', '1-B')")
      .max(10, "Section label is too long"),
    max_capacity: z
      .number()
      .int()
      .min(10, "Minimum capacity is 10 students")
      .max(100, "Maximum capacity is 100 students")
      .optional()
      .default(50),
  }),

  updateSection: z.object({
    section_id: uuid,
    label: z.string().trim().min(1).max(10).optional(),
    max_capacity: z.number().int().min(10).max(100).optional(),
    is_active: z.boolean().optional(),
  }),

  bulkCreateSections: z.object({
    grade_id: uuid,
    year_id: uuid,
    count: z.number().int().min(1, "Must create at least 1 section").max(10, "Cannot create more than 10 sections"),
  }),
};
