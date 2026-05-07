// modules/academic/types/subject.types.ts
import type { Database } from "@/infrastructure/supabase/database.types";
import type { SubjectCategory, SubjectKey } from '@/modules/academic/validation/subject.schema';

// ==================== Core Entities ====================
export type SubjectRow = Database["public"]["Tables"]["subjects"]["Row"];
export type GradeSubjectSchemeRow = Database["public"]["Tables"]["grade_subject_schemes"]["Row"];

// ==================== Clean Business Types ====================
export interface Subject extends SubjectRow {
  category: SubjectCategory;
  is_core: boolean;
}

export interface GradeSubjectScheme extends GradeSubjectSchemeRow {
  // Joined data
  subjects?: Subject;
  grades?: {
    id: string;
    level_name: string;
    education_level: string;
  };
}

// ==================== Subject with Stats ====================
export interface SubjectWithStats extends Subject {
  grades_count: number;
  assignments_count: number;
}

// ==================== Grade with Subjects (Enhanced) ====================
export interface GradeSubjectLink {
  subject_id: string;
  is_optional: boolean;
}

export interface GradeWithSubjects {
  id: string;
  level_name: string;
  education_level: string;
  display_order: number;
  is_active: boolean;
  subjects: Subject[];
  subjects_count: number;
  optional_subjects_count: number;
  grade_subject_schemes?: GradeSubjectLink[];
}

// ==================== DTOs ====================
export interface CreateSubjectDto {
  name: string;
  code?: string;
  category?: SubjectCategory;
  is_core?: boolean;
}

export interface UpdateSubjectDto {
  subject_id: string;
  name?: string;
  code?: string;
  category?: SubjectCategory;
  is_core?: boolean;
  is_active?: boolean;
}

export interface ToggleSubjectStatusDto {
  subject_id: string;
}

export type StreamType = 'natural' | 'social' | null;

export interface LinkGradeSubjectDto {
  grade_id: string;
  subject_id: string;
  academic_year_id: string; // Required for versioned curriculum
  scheme_id?: string;
  is_optional?: boolean;
  stream_type?: StreamType;
}

export interface UnlinkGradeSubjectDto {
  grade_id: string;
  subject_id: string;
  academic_year_id: string;
}

export interface BatchLinkSubjectsDto {
  grade_id: string;
  subject_ids: string[];
}

// ==================== View Models ====================
// ==================== View Models ====================

/**
 * Detailed representation of a subject within a specific grade's curriculum.
 * Used for the Grade Subjects management page.
 */
export interface GradeCurriculumDetail {
  id: string;               // Link ID (grade_subject_schemes.id)
  subject_id: string;
  grade_id: string;
  subject_name: string;
  subject_code: string | null;
  subject_category: SubjectCategory;
  is_core: boolean;
  is_optional: boolean;
  stream_type: StreamType;
  scheme_id: string | null;
  scheme_name: string | null;
  is_active: boolean;
  has_assignments: boolean; // True if teachers/classes are already assigned
}

/**
 * Combined data for the Grade Subjects page to minimize waterfalls and spinners.
 */
export interface GradeSubjectsPageData {
  grade: {
    id: string;
    level_name: string;
    education_level: string;
  };
  assigned: GradeCurriculumDetail[];
  available: Subject[];
  schemes: { id: string; name: string }[];
}

export interface SubjectWithGrades {
  id: string;
  name: string;
  code: string | null;
  category: SubjectCategory;
  is_active: boolean;
  is_core: boolean;
  grades: {
    id: string;
    level_name: string;
    education_level: string;
  }[];
  grades_count: number;
}
