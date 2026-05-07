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
// Based on actual seeded subjects in database
// Keys = internal references, Values = actual database names
export const ETHIOPIAN_SUBJECTS: Record<string, { name: string; code: string; category: string; is_core: boolean }> = {
  // Languages
  'english': { name: 'English', code: 'ENG', category: 'languages', is_core: true },
  'amharic': { name: 'Amharic', code: 'AMH', category: 'languages', is_core: true },
  'afan_oromo': { name: 'Afan Oromo', code: 'ORO', category: 'languages', is_core: false },
  'somali': { name: 'Somali', code: 'SOM', category: 'languages', is_core: false },
  'tigrinya': { name: 'Tigrinya', code: 'TGR', category: 'languages', is_core: false },
  'french': { name: 'French', code: 'FRN', category: 'languages', is_core: false },
  
  // Mathematics
  'mathematics': { name: 'Mathematics', code: 'MTH', category: 'mathematics', is_core: true },
  
  // Sciences
  'environmental_science': { name: 'Environmental Science', code: 'ES', category: 'sciences', is_core: true },
  'physics': { name: 'Physics', code: 'PHY', category: 'sciences', is_core: true },
  'chemistry': { name: 'Chemistry', code: 'CHM', category: 'sciences', is_core: true },
  'biology': { name: 'Biology', code: 'BIO', category: 'sciences', is_core: true },
  
  // Social Sciences
  'social_studies': { name: 'Social Studies', code: 'SS', category: 'social_sciences', is_core: true },
  'history': { name: 'History', code: 'HST', category: 'social_sciences', is_core: true },
  'geography': { name: 'Geography', code: 'GEO', category: 'social_sciences', is_core: true },
  'civics': { name: 'Civics', code: 'CVC', category: 'social_sciences', is_core: true },
  'economics': { name: 'Economics', code: 'ECN', category: 'social_sciences', is_core: true },
  
  // Technical
  'information_technology': { name: 'Information Technology', code: 'IT', category: 'technical', is_core: false },
  'technical_drawing': { name: 'Technical Drawing', code: 'TD', category: 'technical', is_core: false },
  
  // Arts
  'arts_crafts': { name: 'Arts & Crafts', code: 'ART', category: 'arts', is_core: false },
  'music': { name: 'Music', code: 'MUS', category: 'arts', is_core: false },
  'physical_education': { name: 'Physical Education', code: 'PE', category: 'other', is_core: true },
};

export type SubjectKey = keyof typeof ETHIOPIAN_SUBJECTS;

// ==================== Grade Level Detection ====================
export type GradeLevel = 'kindergarten' | 'primary_lower' | 'primary_upper' | 'highschool_prep' | 'highschool_stream';

export function getGradeLevel(levelName: string, educationLevel: string, displayOrder: number): GradeLevel {
  const name = levelName.toLowerCase();
  
  if (name.startsWith('kg')) {
    return 'kindergarten';
  }
  
  if (displayOrder >= 1 && displayOrder <= 7) {
    return 'primary_lower';
  }
  
  if (displayOrder >= 8 && displayOrder <= 11) {
    return 'primary_upper';
  }
  
  if (displayOrder === 12 || displayOrder === 13) {
    return 'highschool_prep';
  }
  
  if (displayOrder === 14 || displayOrder === 15) {
    return 'highschool_stream';
  }
  
  return 'primary_lower';
}

export function getGradeDisplayName(levelName: string): string {
  return levelName;
}

// ==================== Grade-Subject Templates ====================
// Keys must match ETHIOPIAN_SUBJECTS above (using actual database subject names)
export const GRADE_SUBJECT_TEMPLATES = {
  // KG to Grade 4
  'primary_foundation': {
    name: 'Primary Foundation',
    description: 'Core subjects for KG to Grade 4',
    applicableGrades: ['kindergarten', 'primary_lower'],
    subjects: ['english', 'mathematics', 'environmental_science', 'arts_crafts', 'physical_education'],
  },
  
  // Grade 5-8
  'middle_expanded': {
    name: 'Middle School',
    description: 'Expanded curriculum for Grade 5-8',
    applicableGrades: ['primary_upper'],
    subjects: [
      'english', 'amharic', 'mathematics', 'environmental_science', 
      'social_studies', 'civics', 'information_technology', 'arts_crafts', 'physical_education'
    ],
  },
  
  // Grade 9-10
  'highschool_prep': {
    name: 'High School Prep',
    description: 'Pre-secondary for Grade 9-10',
    applicableGrades: ['highschool_prep'],
    subjects: [
      'english', 'amharic', 'mathematics', 'physics', 'chemistry', 'biology',
      'history', 'geography', 'civics', 'information_technology', 'physical_education'
    ],
  },
  
  // Grade 11-12 Natural Sciences
  'highschool_natural_sciences': {
    name: 'Natural Sciences Stream',
    description: 'Physics, Chemistry, Biology for Grade 11-12',
    applicableGrades: ['highschool_stream'],
    streamType: 'natural' as const,
    subjects: [
      'english', 'amharic', 'mathematics', 'physics', 'chemistry', 'biology',
      'civics', 'physical_education'
    ],
  },
  
  // Grade 11-12 Social Sciences
  'highschool_social_sciences': {
    name: 'Social Sciences Stream',
    description: 'History, Geography, Economics for Grade 11-12',
    applicableGrades: ['highschool_stream'],
    streamType: 'social' as const,
    subjects: [
      'english', 'amharic', 'mathematics', 'history', 'geography', 'economics',
      'civics', 'physical_education'
    ],
  },
};

export type GradeSubjectTemplateKey = keyof typeof GRADE_SUBJECT_TEMPLATES;

export function getApplicableTemplates(gradeLevel: GradeLevel): GradeSubjectTemplateKey[] {
  const templates: GradeSubjectTemplateKey[] = [];
  
  for (const [key, template] of Object.entries(GRADE_SUBJECT_TEMPLATES)) {
    if ((template.applicableGrades as readonly string[]).includes(gradeLevel)) {
      templates.push(key as GradeSubjectTemplateKey);
    }
  }
  
  return templates;
}

export function getTemplateSubjectDetails(templateKey: GradeSubjectTemplateKey) {
  const template = GRADE_SUBJECT_TEMPLATES[templateKey];
  if (!template) return [];
  
  return template.subjects
    .map(key => ETHIOPIAN_SUBJECTS[key])
    .filter((s): s is typeof ETHIOPIAN_SUBJECTS[string] => !!s);
}

export function getSubjectsByStream(streamType: 'natural' | 'social'): string[] {
  if (streamType === 'natural') {
    return ['english', 'amharic', 'mathematics', 'physics', 'chemistry', 'biology', 'civics', 'physical_education'];
  }
  if (streamType === 'social') {
    return ['english', 'amharic', 'mathematics', 'history', 'geography', 'economics', 'civics', 'physical_education'];
  }
  return Object.keys(ETHIOPIAN_SUBJECTS);
}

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
    academic_year_id: z.string().uuid("Academic year is required"),
    scheme_id: z.string().uuid("Please select an assessment scheme").optional(),
    is_optional: z.boolean().optional().default(false),
    stream_type: z.enum(['natural', 'social']).nullable().optional(),
  }),

  unlinkGradeSubject: z.object({
    grade_id: z.string().uuid("Invalid grade ID"),
    subject_id: z.string().uuid("Invalid subject ID"),
    academic_year_id: z.string().uuid("Academic year is required"),
  }),

  // Batch link subjects to a grade
  batchLinkSubjects: z.object({
    grade_id: z.string().uuid("Invalid grade ID"),
    academic_year_id: z.string().uuid("Academic year is required"),
    subject_ids: z.array(z.string().uuid()).min(1, "Select at least one subject"),
  }),
};

// ==================== Helper Functions ====================
export function getCoreSubjects(): string[] {
  return Object.entries(ETHIOPIAN_SUBJECTS)
    .filter(([_, subject]) => subject.is_core)
    .map(([key]) => key);
}

export function getTemplateSubjectNames(templateKey: GradeSubjectTemplateKey): string[] {
  const template = GRADE_SUBJECT_TEMPLATES[templateKey];
  if (!template) return [];
  
  return template.subjects
    .map(key => ETHIOPIAN_SUBJECTS[key]?.name)
    .filter(Boolean) as string[];
}
