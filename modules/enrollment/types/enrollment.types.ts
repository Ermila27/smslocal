// modules/enrollment/types/enrollment.types.ts
import type { Database } from '@/infrastructure/supabase/autoDbTypes';

// ====================== DB ROW TYPES ======================
export type EnrollmentRow = Database['public']['Tables']['enrollments']['Row'];

// ====================== DOMAIN / VIEW TYPES ======================
/**
 * Extended enrollment with useful context for UI and business logic
 */
export interface EnrollmentWithDetails extends EnrollmentRow {
  section: {
    id: string;
    label: string;
    max_capacity: number;
    current_students: number;
    remaining_spots: number;
  };
  grade: {
    id: string;
    level_name: string;
  };
  academic_year: {
    id: string;
    label: string;
    is_current: boolean;
  };
}

/**
 * Summary of student's previous enrollment (used for smart suggestions)
 */
export interface PreviousEnrollmentSummary {
  enrollment_id: string;
  academic_year_label: string;
  grade_level: string;
  section_label: string;
  status: 'Active' | 'Promoted' | 'Failed' | 'Left';
  final_average?: number | null;
}

// Add this to modules/enrollment/types/enrollment.types.ts

// modules/enrollment/types/enrollment.types.ts
// ... existing types ...

/**
 * Full suggestion for the Enroll page UI
 * Helps admin make correct decision quickly
 */
export interface EnrollmentSuggestion {
  isNewStudent: boolean;
  previousStatus?: 'Active' | 'Promoted' | 'Failed' | 'Left' | null;   // Fixed type
  recommendedGradeId?: string;
  recommendedGradeName?: string;
  message: string;                    // Clear guidance for admin
  availableGrades: Array<{
    id: string;
    level_name: string;
    isRecommended?: boolean;
    sections: Array<{
      id: string;
      label: string;
      max_capacity: number;
      current_students: number;
      remaining_spots: number;
      status: 'Normal' | 'Near Full' | 'Over Capacity';
    }>;
  }>;
}

// ====================== DTOs ======================
/**
 * Input for creating a new enrollment
 * Note: academic_year_id is NOT included - system always uses current year
 */
export interface CreateEnrollmentDto {
  student_id: string;
  section_id: string;
}

/**
 * Input for manually updating status (only 'Left' allowed)
 */
export interface UpdateEnrollmentStatusDto {
  enrollment_id: string;
  status: 'Left';
}

/**
 * Response from enrollStudent action/service
 */
export interface EnrollStudentResponse {
  success: boolean;
  data?: {
    enrollment: EnrollmentRow;
    suggestion_used?: string;
  };
  message?: string;
  error?: string;
}

/**
 * Response from getEnrollmentSuggestionsAction
 */
export interface EnrollmentSuggestionsResponse {
  success: boolean;
  data?: EnrollmentSuggestion;
  error?: string;
}

export interface CreateEnrollmentDto {
  student_id: string;
  section_id: string;
}