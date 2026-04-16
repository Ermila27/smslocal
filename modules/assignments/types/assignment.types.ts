// modules/assignments/types/assignment.types.ts
import type { Database } from '@/infrastructure/supabase/autoDbTypes';

export type AssignmentRow = Database['public']['Tables']['assignments']['Row'];

export interface AssignmentWithDetails extends AssignmentRow {
  staff_name?: string;
  subject_name?: string;
  grade_name?: string;
  section_name?: string;
  term_name?: string;
  marks_count?: number;
}

export interface CreateAssignmentDto {
  staff_id: string | null;
  grade_subject_id: string;
  section_id: string;
  term_id: string;
}

export interface UpdateAssignmentStatusDto {
  assignment_id: string;
  is_active: boolean;
}

export interface AssignmentResult {
  success: boolean;
  data?: AssignmentRow | AssignmentRow[];
  message?: string;
  error?: {
    code: string;
    message: string;
  };
}
