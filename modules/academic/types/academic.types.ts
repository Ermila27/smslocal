import type {
  AcademicYear,
  Term,
  Grade,
  Section,
  Subject,
  AssessmentScheme,
  AssessmentComponent,
  GradeSubjectScheme,
} from '@/infrastructure/supabase/database.types';

export type {
  AcademicYear,
  Term,
  Grade,
  Section,
  Subject,
  AssessmentScheme,
  AssessmentComponent,
  GradeSubjectScheme,
};

/** @deprecated Use AssessmentComponent instead */
export type SchemeComponent = AssessmentComponent;

// ======================================================
// SHARED MODULE TYPES
// ======================================================

export const ACADEMIC_PHASES = [
  'PLANNING',
  'REGISTRATION',
  'ACTIVE',
  'FINALIZED',
  'ARCHIVED',
] as const;

export type AcademicPhase =
  (typeof ACADEMIC_PHASES)[number];

export const TERM_STATUSES = [
  'upcoming',
  'active',
  'grading',
  'closed',
  'FINALIZED',
] as const;

export type TermStatus =
  (typeof TERM_STATUSES)[number];

export const EDUCATION_LEVELS = {
  kindergarten: { label: 'Kindergarten', order: 1 },
  primary: { label: 'Primary School', order: 2 },
  middle: { label: 'Middle School', order: 3 },
  highschool: { label: 'High School', order: 4 },
} as const;

export type EducationLevel = keyof typeof EDUCATION_LEVELS;

// ======================================================
// ACADEMIC CONTEXT
// Represents which academic year is being operated/viewed.
// NOT a dashboard, NOT setup readiness, NOT a state engine.
// ======================================================

export interface AcademicContext {
  selectedYear: AcademicYear | null;
  currentYear: AcademicYear | null;
  activeTerm: Term | null;
  phase: AcademicPhase | null;
}
// ======================================================
// GRADE VIEWS
// ======================================================

export interface GradeWithStats
  extends Grade {
  sections_count: number;

  students_count: number;

  subjects_count: number;
}

// ======================================================
// SECTION VIEWS
// ======================================================

export interface SectionWithStats
  extends Section {
  current_students: number;

  remaining_spots: number;
}



// ======================================================
// SCHEME VIEWS
// ======================================================

export interface AssessmentSchemeWithStats
  extends AssessmentScheme {
  components_count: number;

  total_weight: number;

  is_complete: boolean;
}

// ======================================================
// DTOs — ACADEMIC YEARS
// ======================================================

export interface CreateAcademicYearDto {
  label: string;
}

export interface UpdateAcademicYearStatusDto {
  year_id: string;

  status: AcademicPhase;
}

// ======================================================
// DTOs — TERMS
// ======================================================

export interface CreateTermDto {
  academic_year_id: string;

  term_number: number;

  start_date?: string | null;

  end_date?: string | null;
}

export interface UpdateTermDto {
  term_id: string;

  status?: TermStatus;

  start_date?: string | null;

  end_date?: string | null;

  is_locked?: boolean;
}

// ======================================================
// DTOs — GRADES
// ======================================================

export interface CreateGradeDto {
  level_name: string;

  education_level?: string;

  display_order?: number;
}

export interface UpdateGradeDto {
  level_name?: string;

  education_level?: string;

  display_order?: number;

  is_active?: boolean;
}

// ======================================================
// DTOs — SECTIONS
// ======================================================

export interface CreateSectionDto {
  academic_year_id: string;

  grade_id: string;

  label: string;

  max_capacity?: number;
}

export interface UpdateSectionDto {
  label?: string;

  max_capacity?: number;

  is_active?: boolean;
}

// ======================================================
// DTOs — SUBJECTS
// ======================================================

export interface CreateSubjectDto {
  name: string;

  code?: string;

  category?: string;
}

export interface UpdateSubjectDto {
  name?: string;

  code?: string;

  category?: string;
}

// ======================================================
// DTOs — ASSESSMENT SCHEMES
// ======================================================

export interface CreateAssessmentSchemeDto {
  name: string;
}

export interface UpdateAssessmentSchemeDto {
  scheme_id: string;

  name?: string;

  is_active?: boolean;
}

// ======================================================
// DTOs — ASSESSMENT COMPONENTS
// ======================================================

export interface CreateAssessmentComponentDto {
  scheme_id: string;

  label: string;

  max_mark: number;

  weight_percentage: number;
}

export interface UpdateAssessmentComponentDto {
  component_id: string;

  label?: string;

  max_mark?: number;

  weight_percentage?: number;
}

// ======================================================
// DTOs — CURRICULUM MAPPING
// ======================================================

export interface AssignSubjectToGradeDto {
  grade_id: string;

  subject_id: string;

  scheme_id: string;

  academic_year_id: string;

  is_optional?: boolean;
}

export interface UpdateGradeSubjectSchemeDto {
  scheme_id?: string;

  is_optional?: boolean;

  is_active?: boolean;
}

export type CreateSchemeComponentDto = CreateAssessmentComponentDto;
export type UpdateSchemeComponentDto = UpdateAssessmentComponentDto;