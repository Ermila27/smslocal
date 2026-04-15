// modules/academic/validation/subject.schema.ts
import { z } from 'zod';

/**
 * Subject Validation Schemas
 */

// ==================== Subject Categories ====================
export const SUBJECT_CATEGORIES = {
  languages: { label: 'Languages', color: 'blue' },
  sciences: { label: 'Sciences', color: 'green' },
  mathematics: { label: 'Mathematics', color: 'purple' },
  social_sciences: { label: 'Social Sciences', color: 'amber' },
  arts: { label: 'Arts & Crafts', color: 'pink' },
  technical: { label: 'Technical', color: 'orange' },
  other: { label: 'Other', color: 'gray' },
} as const;

export type SubjectCategory = keyof typeof SUBJECT_CATEGORIES;

// ==================== Ethiopian Subject Templates ====================
// Based on Ethiopian Ministry of Education curriculum
export const ETHIOPIAN_SUBJECTS = {
  // Languages
  'english': { name: 'English', code: 'ENG', category: 'languages', is_core: true },
  'amharic': { name: 'Amharic', code: 'AMH', category: 'languages', is_core: true },
  'oromiffa': { name: 'Oromiffa', code: 'ORM', category: 'languages', is_core: false },
  'tigrigna': { name: 'Tigrigna', code: 'TGR', category: 'languages', is_core: false },
  'somali': { name: 'Somali', code: 'SML', category: 'languages', is_core: false },
  'afan_oromo': { name: 'Afan Oromo', code: 'AFO', category: 'languages', is_core: false },
  
  // Mathematics
  'mathematics': { name: 'Mathematics', code: 'MTH', category: 'mathematics', is_core: true },
  'advanced_math': { name: 'Advanced Mathematics', code: 'AMT', category: 'mathematics', is_core: false },
  
  // Sciences
  'natural_science': { name: 'Natural Science', code: 'NSC', category: 'sciences', is_core: true },
  'physics': { name: 'Physics', code: 'PHY', category: 'sciences', is_core: false },
  'chemistry': { name: 'Chemistry', code: 'CHM', category: 'sciences', is_core: false },
  'biology': { name: 'Biology', code: 'BIO', category: 'sciences', is_core: false },
  
  // Social Sciences
  'social_studies': { name: 'Social Studies', code: 'SST', category: 'social_sciences', is_core: true },
  'history': { name: 'History', code: 'HIS', category: 'social_sciences', is_core: false },
  'geography': { name: 'Geography', code: 'GEO', category: 'social_sciences', is_core: false },
  'economics': { name: 'Economics', code: 'ECO', category: 'social_sciences', is_core: false },
  'civic': { name: 'Civic & Ethical Education', code: 'CIV', category: 'social_sciences', is_core: true },
  
  // Technical
  'ict': { name: 'ICT / Computer', code: 'ICT', category: 'technical', is_core: false },
  'technical_drawing': { name: 'Technical Drawing', code: 'TDW', category: 'technical', is_core: false },
  
  // Arts
  'art': { name: 'Art & Craft', code: 'ART', category: 'arts', is_core: false },
  'music': { name: 'Music', code: 'MUS', category: 'arts', is_core: false },
  'physical_education': { name: 'Physical Education', code: 'PE', category: 'arts', is_core: true },
  'sport': { name: 'Sport', code: 'SPT', category: 'arts', is_core: false },
  
  // Other
  'environmental_science': { name: 'Environmental Science', code: 'ENV', category: 'sciences', is_core: true },
  'religion': { name: 'Religion', code: 'REL', category: 'other', is_core: false },
  'health': { name: 'Health & Hygiene', code: 'HLT', category: 'other', is_core: false },
} as const;

export type SubjectKey = keyof typeof ETHIOPIAN_SUBJECTS;

// ==================== Grade-Subject Templates ====================
// Standard subjects per education level
export const GRADE_SUBJECT_TEMPLATES = {
  // Primary: Grade 1-4 (General foundation)
  'primary_foundation': {
    name: 'Primary Foundation (Grade 1-4)',
    subjects: ['mathematics', 'english', 'environmental_science', 'art', 'physical_education', 'civic'],
  },
  
  // Middle: Grade 5-8 (Expanded curriculum)
  'middle_expanded': {
    name: 'Middle School (Grade 5-8)',
    subjects: [
      'mathematics', 'english', 'amharic', 'natural_science', 
      'social_studies', 'art', 'physical_education', 'civic', 'ict'
    ],
  },
  
  // High School: Grade 9-10 (Pre-secondary)
  'highschool_prep': {
    name: 'High School Prep (Grade 9-10)',
    subjects: [
      'mathematics', 'english', 'amharic', 'physics', 'chemistry', 'biology',
      'history', 'geography', 'civic', 'ict', 'physical_education'
    ],
  },
  
  // High School: Grade 11-12 Natural Sciences
  'highschool_natural_sciences': {
    name: 'Natural Sciences Stream (Gr 11-12)',
    subjects: [
      'mathematics', 'english', 'physics', 'chemistry', 'biology',
      'civic', 'physical_education'
    ],
  },
  
  // High School: Grade 11-12 Social Sciences
  'highschool_social_sciences': {
    name: 'Social Sciences Stream (Gr 11-12)',
    subjects: [
      'mathematics', 'english', 'history', 'geography', 'economics',
      'civic', 'physical_education'
    ],
  },
  
  // High School: Grade 11-12 Applied Sciences
  'highschool_applied_sciences': {
    name: 'Applied Sciences Stream (Gr 11-12)',
    subjects: [
      'mathematics', 'advanced_math', 'english', 'technical_drawing', 'ict',
      'civic', 'physical_education'
    ],
  },
} as const;

export type GradeSubjectTemplateKey = keyof typeof GRADE_SUBJECT_TEMPLATES;

// ==================== Validation Schemas ====================
const subjectName = z
  .string()
  .trim()
  .min(2, "Subject name must be at least 2 characters")
  .max(50, "Subject name is too long")
  .refine((val) => /^[A-Za-z0-9\s&'-]+$/.test(val), {
    message: "Subject name can only contain letters, numbers, spaces, and basic punctuation",
  });

const subjectCode = z
  .string()
  .trim()
  .min(2, "Code must be at least 2 characters")
  .max(10, "Code is too long")
  .toUpperCase()
  .regex(/^[A-Z0-9]+$/, "Code must be uppercase letters and numbers only");

export const subjectValidation = {
  createSubject: z.object({
    name: subjectName,
    code: subjectCode.optional(),
    category: z.enum(['languages', 'sciences', 'mathematics', 'social_sciences', 'arts', 'technical', 'other']).optional(),
    is_core: z.boolean().optional().default(false),
  }),

  updateSubject: z.object({
    subject_id: z.string().uuid("Invalid subject ID"),
    name: subjectName,
    code: subjectCode.optional(),
    category: z.enum(['languages', 'sciences', 'mathematics', 'social_sciences', 'arts', 'technical', 'other']).optional(),
  }),

  toggleSubjectStatus: z.object({
    subject_id: z.string().uuid("Invalid subject ID"),
  }),

  // Grade-Subject linking
  linkGradeSubject: z.object({
    grade_id: z.string().uuid("Invalid grade ID"),
    subject_id: z.string().uuid("Invalid subject ID"),
    scheme_id: z.string().uuid("Invalid scheme ID").optional(),
    is_optional: z.boolean().optional().default(false),
    stream_type: z.enum(['natural', 'social']).nullable().optional(),
  }),

  unlinkGradeSubject: z.object({
    grade_id: z.string().uuid("Invalid grade ID"),
    subject_id: z.string().uuid("Invalid subject ID"),
  }),

  // Batch link subjects to a grade
  batchLinkSubjects: z.object({
    grade_id: z.string().uuid("Invalid grade ID"),
    subject_ids: z.array(z.string().uuid()).min(1, "Select at least one subject"),
  }),
};

// ==================== Helper Functions ====================
export function getSubjectsByCategory(subjects: SubjectKey[]): Record<SubjectCategory, SubjectKey[]> {
  const grouped: Record<SubjectCategory, SubjectKey[]> = {
    languages: [],
    sciences: [],
    mathematics: [],
    social_sciences: [],
    arts: [],
    technical: [],
    other: [],
  };

  subjects.forEach((key) => {
    const subject = ETHIOPIAN_SUBJECTS[key];
    if (subject) {
      grouped[subject.category].push(key);
    }
  });

  return grouped;
}

export function getCoreSubjects(): SubjectKey[] {
  return Object.entries(ETHIOPIAN_SUBJECTS)
    .filter(([_, subject]) => subject.is_core)
    .map(([key]) => key as SubjectKey);
}

export function getTemplateSubjectNames(templateKey: GradeSubjectTemplateKey): string[] {
  const template = GRADE_SUBJECT_TEMPLATES[templateKey];
  if (!template) return [];
  
  return template.subjects
    .map(key => ETHIOPIAN_SUBJECTS[key as SubjectKey]?.name)
    .filter(Boolean) as string[];
}
