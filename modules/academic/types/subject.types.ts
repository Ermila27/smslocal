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

// ==================== Grade-Subject with Details ====================
export interface GradeSubjectWithDetails extends GradeSubjectScheme {
  subjects: Subject;
  grades: {
    id: string;
    level_name: string;
    education_level: string;
    display_order: number;
  };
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
  name: string;
  code?: string;
  category?: SubjectCategory;
}

export interface ToggleSubjectStatusDto {
  subject_id: string;
}

export interface LinkGradeSubjectDto {
  grade_id: string;
  subject_id: string;
  scheme_id?: string;
  is_optional?: boolean;
  stream_type?: 'natural' | 'social' | null;
}

export interface UnlinkGradeSubjectDto {
  grade_id: string;
  subject_id: string;
}

export interface BatchLinkSubjectsDto {
  grade_id: string;
  subject_ids: string[];
}

// ==================== View Models ====================
export interface GradeWithSubjects {
  id: string;
  level_name: string;
  education_level: string;
  display_order: number;
  is_active: boolean;
  subjects: Subject[];
  subjects_count: number;
  optional_subjects_count: number;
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
