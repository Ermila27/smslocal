// modules/academic/validation/academic.schema.ts
import { z } from 'zod';

/**
 * Academic Validation Schemas
 * 
 * This file contains all input validation for the Academic module.
 * Structural data (grades, sections) are treated as infrequent admin actions.
 * Operational data (terms, current year) are more frequent yearly actions.
 */

// ==================== Education Levels ====================
export const EDUCATION_LEVELS = {
  kindergarten: { label: 'Kindergarten', order: 1 },
  primary: { label: 'Primary School', order: 2 },
  middle: { label: 'Middle School', order: 3 },
  highschool: { label: 'High School', order: 4 },
} as const;

export type EducationLevel = keyof typeof EDUCATION_LEVELS;

// ==================== Ethiopian Grade Templates ====================
export const ETHIOPIAN_GRADE_TEMPLATES = {
  'all': [
    { name: 'KG-1', level: 'kindergarten', order: 1 },
    { name: 'KG-2', level: 'kindergarten', order: 2 },
    { name: 'KG-3', level: 'kindergarten', order: 3 },
    { name: 'Grade 1', level: 'primary', order: 4 },
    { name: 'Grade 2', level: 'primary', order: 5 },
    { name: 'Grade 3', level: 'primary', order: 6 },
    { name: 'Grade 4', level: 'primary', order: 7 },
    { name: 'Grade 5', level: 'primary', order: 8 },
    { name: 'Grade 6', level: 'middle', order: 9 },
    { name: 'Grade 7', level: 'middle', order: 10 },
    { name: 'Grade 8', level: 'middle', order: 11 },
    { name: 'Grade 9', level: 'highschool', order: 12 },
    { name: 'Grade 10', level: 'highschool', order: 13 },
    { name: 'Grade 11', level: 'highschool', order: 14 },
    { name: 'Grade 12', level: 'highschool', order: 15 },
  ],
  'kg-to-8': [
    { name: 'KG-1', level: 'kindergarten', order: 1 },
    { name: 'KG-2', level: 'kindergarten', order: 2 },
    { name: 'KG-3', level: 'kindergarten', order: 3 },
    { name: 'Grade 1', level: 'primary', order: 4 },
    { name: 'Grade 2', level: 'primary', order: 5 },
    { name: 'Grade 3', level: 'primary', order: 6 },
    { name: 'Grade 4', level: 'primary', order: 7 },
    { name: 'Grade 5', level: 'primary', order: 8 },
    { name: 'Grade 6', level: 'middle', order: 9 },
    { name: 'Grade 7', level: 'middle', order: 10 },
    { name: 'Grade 8', level: 'middle', order: 11 },
  ],
  'kg-only': [
    { name: 'KG-1', level: 'kindergarten', order: 1 },
    { name: 'KG-2', level: 'kindergarten', order: 2 },
    { name: 'KG-3', level: 'kindergarten', order: 3 },
  ],
  'primary': [
    { name: 'Grade 1', level: 'primary', order: 4 },
    { name: 'Grade 2', level: 'primary', order: 5 },
    { name: 'Grade 3', level: 'primary', order: 6 },
    { name: 'Grade 4', level: 'primary', order: 7 },
    { name: 'Grade 5', level: 'primary', order: 8 },
  ],
  'middle': [
    { name: 'Grade 6', level: 'middle', order: 9 },
    { name: 'Grade 7', level: 'middle', order: 10 },
    { name: 'Grade 8', level: 'middle', order: 11 },
  ],
  'highschool': [
    { name: 'Grade 9', level: 'highschool', order: 12 },
    { name: 'Grade 10', level: 'highschool', order: 13 },
    { name: 'Grade 11', level: 'highschool', order: 14 },
    { name: 'Grade 12', level: 'highschool', order: 15 },
  ],
} as const;

export type GradeTemplateKey = keyof typeof ETHIOPIAN_GRADE_TEMPLATES;

// Helper: Get grade name from template
export function getGradeNamesFromTemplate(key: GradeTemplateKey): string[] {
  return ETHIOPIAN_GRADE_TEMPLATES[key].map(g => g.name);
}

// Helper: Get education level from grade name
export function getEducationLevel(levelName: string): EducationLevel {
  if (levelName.startsWith('KG')) return 'kindergarten';
  const num = parseInt(levelName.replace(/\D/g, ''));
  if (num >= 1 && num <= 5) return 'primary';
  if (num >= 6 && num <= 8) return 'middle';
  return 'highschool';
}

// Helper: Get display order from grade name
export function getDisplayOrder(levelName: string): number {
  const orderMap: Record<string, number> = {
    'KG-1': 1, 'KG-2': 2, 'KG-3': 3,
    'Grade 1': 4, 'Grade 2': 5, 'Grade 3': 6, 'Grade 4': 7, 'Grade 5': 8,
    'Grade 6': 9, 'Grade 7': 10, 'Grade 8': 11,
    'Grade 9': 12, 'Grade 10': 13, 'Grade 11': 14, 'Grade 12': 15,
  };
  return orderMap[levelName] || 100;
}

// ==================== Helper Functions ====================
const getCurrentYear = () => new Date().getFullYear();

const academicYearLabel = z
  .string()
  .trim()
  .regex(/^\d{4}\/\d{4}$/, "Format must be YYYY/YYYY (e.g. 2026/2027)")
  .refine((val) => {
    const [start, end] = val.split('/').map(Number);
    return end === start + 1;
  }, {
    message: "End year must be exactly one year after start year",
  })
  .refine((val) => {
    const [start] = val.split('/').map(Number);
    const currentYear = getCurrentYear();

    const MIN_YEAR = currentYear - 1;
    const MAX_YEAR = currentYear + 2;

    return start >= MIN_YEAR && start <= MAX_YEAR;
  }, {
    message: "Academic year must be within allowed range (previous, current, or next 2 years)",
  });
// ==================== Grade Validation ====================
const gradeName = z
  .string()
  .trim()
  .min(2, "Grade name must be at least 2 characters")
  .max(30, "Grade name is too long")
  .refine((val) => /^[A-Za-z0-9\s\-]+$/.test(val), {
    message: "Grade name can only contain letters, numbers, spaces, and hyphens",
  });

export const academicValidation = {
  // ====================== Academic Year (Yearly Setup) ======================
  createAcademicYear: z.object({
    label: academicYearLabel,
  }),

  setCurrentAcademicYear: z.object({
    year_id: z.string().uuid("Invalid academic year ID"),
  }),

  // ====================== Grades (Infrequent Setup) ======================
  createGrade: z.object({
    level_name: gradeName,
  }),

  createGradesBatch: z.object({
    level_names: z
      .array(gradeName)
      .min(1, "Select at least one grade")
      .max(20, "Cannot create more than 20 grades at once"),
  }).refine((data) => {
    const unique = new Set(data.level_names.map(n => n.toUpperCase()));
    return unique.size === data.level_names.length;
  }, {
    message: "Duplicate grades found in selection",
  }),

  updateGrade: z.object({
    grade_id: z.string().uuid("Invalid grade ID"),
    level_name: gradeName,
  }),

  toggleGradeStatus: z.object({
    grade_id: z.string().uuid("Invalid grade ID"),
  }),

  // ====================== Section ======================
  createSection: z.object({
    grade_id: z.string().uuid("Invalid grade ID"),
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

  // ====================== Term ======================
  createTerm: z.object({
    academic_year_id: z.string().uuid("Invalid academic year ID"),
    term_number: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    start_date: z.string().datetime({ offset: true }).optional(),
    end_date: z.string().datetime({ offset: true }).optional(),
  }).refine(
    (data) => !data.start_date || !data.end_date || new Date(data.end_date) >= new Date(data.start_date),
    {
      message: "End date must be after or equal to start date",
      path: ["end_date"],
    }
  ),

  updateTermStatus: z.object({
    term_id: z.string().uuid("Invalid term ID"),
    status: z.enum(['upcoming', 'active', 'grading', 'closed']),
  }),

  // ====================== Subject ======================
  createSubject: z.object({
    name: z.string().trim().min(2, "Subject name must be at least 2 characters").max(100),
    code: z.string().trim().max(10).optional(),
    category: z.enum(['languages', 'sciences', 'mathematics', 'social_sciences', 'arts', 'technical', 'other']),
    is_core: z.boolean().optional().default(false),
  }),

  updateSubject: z.object({
    subject_id: z.string().uuid("Invalid subject ID"),
    name: z.string().trim().min(2).max(100).optional(),
    code: z.string().trim().max(10).nullable().optional(),
    category: z.enum(['languages', 'sciences', 'mathematics', 'social_sciences', 'arts', 'technical', 'other']).optional(),
    is_core: z.boolean().optional(),
    is_active: z.boolean().optional(),
  }),

  // ====================== Grade Subject Assignment ======================
  assignSubjectsToGrade: z.object({
    grade_id: z.string().uuid("Invalid grade ID"),
    assignments: z.array(z.object({
      subject_id: z.string().uuid("Invalid subject ID"),
      scheme_id: z.string().uuid("Invalid scheme ID"),
      is_optional: z.boolean().optional().default(false),
      stream_type: z.enum(['natural', 'social']).nullable().optional(),
    })).min(1, "Select at least one subject"),
  }),
};
