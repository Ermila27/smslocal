// modules/academic/types/academic.types.ts
import type { Database } from "@/infrastructure/supabase/database.types";
import type { Phase } from '../config/academic.config';

export type { Phase };
export type AcademicYearStatus = Phase; // Only statuses handled by DB function transition_academic_year_status

export const PHASES = ['PLANNING', 'REGISTRATION', 'ACTIVE', 'FINALIZED', 'ARCHIVED'] as const;

export type TermStatus = 'upcoming' | 'active' | 'grading' | 'closed';

// ==================== Core Entities (from Supabase) ====================
export type AcademicYearRow = Database["public"]["Tables"]["academic_years"]["Row"];
export type TermRow = Database["public"]["Tables"]["terms"]["Row"];
export type SectionRow = Database["public"]["Tables"]["sections"]["Row"];
export type SubjectRow = Database["public"]["Tables"]["subjects"]["Row"];

// ==================== Clean Business Types ====================

// Academic Year - matches cloud DB
export interface AcademicYear {
  id: string;
  label: string; // e.g., "2026/2027"
  status: AcademicYearStatus;
  is_current: boolean; // kept for compatibility with existing DB
  created_at?: string;
  updated_at?: string;
}

export interface Term extends Omit<TermRow, 'status'> {
  status: TermStatus;
}
export interface Grade {
  id: string;
  level_name: string;
  is_active: boolean | null;
  created_at: string | null;
  updated_at: string | null;
  education_level?: string;
  display_order?: number;
}
export type Section = SectionRow;
export type Subject = SubjectRow;

// ==================== Subject Category ====================
export type SubjectCategory = 'languages' | 'sciences' | 'mathematics' | 'social_sciences' | 'arts' | 'technical' | 'other';

export interface SubjectWithStats extends Subject {
  grades_count: number;
}

// ==================== Grade Subject Assignment ====================
// see it we change null to all later 
export type StreamType = 'natural' | 'social' | null;

export interface GradeSubjectAssignment {
  id: string;
  grade_id: string;
  subject_id: string;
  scheme_id: string;
  is_optional: boolean | null;
  is_active: boolean | null;
  stream_type: string | null;
  effective_from: string | null;
  effective_until: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface GradeSubjectWithDetails extends GradeSubjectAssignment {
  subject_name: string;
  subject_code: string | null;
  subject_category: SubjectCategory;
  grade_name: string;
  scheme_name: string;
}

export interface SubjectForGrade {
  subject: Subject;
  is_assigned: boolean;
  assignment?: GradeSubjectAssignment;
}

// ==================== Derived / View Models ====================
export interface SectionWithStats extends Section {
  current_students: number;
  remaining_spots: number;
  status: "Normal" | "Near Full" | "Over Capacity";
}

// ==================== Grade with Stats ====================
export interface GradeWithStats {
  id: string;
  level_name: string;
  is_active: boolean | null;
  created_at: string | null;
  updated_at: string | null;
  education_level?: string;
  display_order?: number;
  sections_count: number;
  students_count: number;
  is_configured: boolean;
  subjects_count?: number;
}

// ==================== DTOs ====================

// New DTOs for Academic Year
// User provides label like "2026/2027" - simple and clear
export interface CreateAcademicYearDto {
  label: string;
}

export interface SetCurrentAcademicYearDto {
  year_id: string;
}

export interface TransitionAcademicYearStatusDto {
  year_id: string;
  new_status: AcademicYearStatus;
}

export interface CreateTermDto {
  academic_year_id: string;
  term_number: 1 | 2 | 3 | 4;
  status?: "upcoming" | "active" | "grading" | "closed";
  start_date?: string | null;
  end_date?: string | null;
}

export interface UpdateTermStatusDto {
  term_id: string;
  status: TermStatus;
}

export interface CreateGradeDto {
  level_name: string;
  education_level?: string;
  display_order?: number;
}

export interface CreateGradesBatchDto {
  level_names: string[];
}

export interface UpdateGradeDto {
  grade_id: string;
  level_name: string;
}

export interface ToggleGradeStatusDto {
  grade_id: string;
}

export interface CreateSectionDto {
  academic_year_id: string;
  grade_id: string;
  label: string;
  max_capacity?: number;
}

export interface UpdateSectionDto {
  section_id: string;
  label?: string;
  max_capacity?: number;
  is_active?: boolean;
}

// ==================== Grade Subject DTOs ====================
export interface AssignSubjectsToGradeDto {
  grade_id: string;
  assignments: {
    subject_id: string;
    scheme_id: string;
    is_optional?: boolean;
    stream_type?: StreamType;
  }[];
}

export interface UpdateGradeSubjectDto {
  assignment_id: string;
  scheme_id?: string;
  is_optional?: boolean;
  stream_type?: StreamType;
  is_active?: boolean;
}

// ==================== Assessment Scheme Types ====================
export interface AssessmentScheme {
  id: string;
  name: string;
  is_active: boolean | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface AssessmentSchemeWithStats extends AssessmentScheme {
  components_count: number;
  total_weight: number;
  is_complete: boolean;
}

export interface SchemeComponent {
  id: string;
  scheme_id: string;
  label: string;
  max_mark: number;
  weight_percentage: number;
  created_at: string | null;
  updated_at: string | null;
}

export interface CreateAssessmentSchemeDto {
  name: string;
}

export interface UpdateAssessmentSchemeDto {
  scheme_id: string;
  name?: string;
  is_active?: boolean;
}

export interface CreateSchemeComponentDto {
  scheme_id: string;
  label: string;
  max_mark?: number;
  weight_percentage: number;
}

export interface UpdateSchemeComponentDto {
  component_id: string;
  label?: string;
  max_mark?: number;
  weight_percentage?: number;
}