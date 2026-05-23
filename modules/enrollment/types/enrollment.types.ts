import type { Database } from '@/infrastructure/supabase/autoDbTypes';
import type { AppErrorResult } from '@/core/errors';

// ====================== DB ROW TYPES ======================
export type EnrollmentRow = Database['public']['Tables']['enrollments']['Row'];
// Actual columns: id, student_id, section_id, status, created_at
// academic_year_id is NOT on this table — derived from sections

// ====================== SECTION CAPACITY ======================
/** Capacity + status per section (from section_status_summary view + UI-friendly names) */
export interface SectionCapacity {
  id: string;
  label: string;
  max_capacity: number;
  current_students: number;
  remaining_spots: number;
  status: 'Normal' | 'Near Full' | 'Over Capacity';
}

// ====================== DOMAIN TYPES ======================
export interface EnrollmentWithDetails {
  id: string;
  student_id: string;
  section_id: string;
  status: string;
  created_at: string | null;
  section_label: string;
  max_capacity: number;
  grade_id: string;
  grade_name: string;
  academic_year_id: string;
  academic_year_label: string;
  is_current_year: boolean;
}

export interface PreviousEnrollment {
  enrollment_id: string;
  academic_year_label: string;
  grade_name: string;
  section_label: string;
  final_average: number | null;
  outcome: 'PROMOTED' | 'REPEATED' | 'FINISHED' | null;
}

// ====================== DTOs ======================
export interface CreateEnrollmentDto {
  student_id: string;
  section_id: string;
  academic_year_id?: string;
}

export interface UpdateEnrollmentStatusDto {
  enrollment_id: string;
  status: 'Withdrawn';
}

// ====================== UI HELPERS ======================
export interface GradeWithSections {
  id: string;
  level_name: string;
  display_order: number;
  isRecommended?: boolean;
  sections: SectionCapacity[];
}

export interface EnrollmentSuggestion {
  isNewStudent: boolean;
  previousOutcome: PreviousEnrollment['outcome'];
  recommendedGradeId?: string;
  recommendedGradeName?: string;
  message: string;
  availableGrades: GradeWithSections[];
}

// ====================== RESPONSES ======================
export interface ActionResponse<T = undefined> {
  success: boolean;
  data?: T;
  message?: string;
  error?: AppErrorResult;
}

export interface EnrollStudentResponse extends ActionResponse<{
  enrollment: EnrollmentRow;
}> {}

export interface EnrolledStudentWithDetails {
  enrollment_id: string;
  student_id: string;
  student_first_name: string;
  student_father_name: string;
  student_grand_father_name: string | null;
  student_identifier: string;
  status: string | null;
  enrolled_at: string | null;
}

export interface EnrollmentSuggestionsResponse extends ActionResponse<EnrollmentSuggestion> {}
