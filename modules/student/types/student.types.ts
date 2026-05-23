// modules/student/types/student.types.ts
import type { Database } from '@/infrastructure/supabase/autoDbTypes';
import type { AppErrorResult } from '@/core/errors';

// ====================== DB ROW TYPES ======================

export type StudentRow = Database['public']['Tables']['students']['Row'];
export type GuardianRow = Database['public']['Tables']['guardians']['Row'];
export type StudentGuardianRow = Database['public']['Tables']['student_guardians']['Row'];

// ====================== DOMAIN TYPES ======================

export type GuardianWithPrimary = GuardianRow & { is_primary: boolean };

export interface StudentWithGuardians extends StudentRow {
  guardians: GuardianWithPrimary[]; // ✅ not optional
}

export interface StudentWithEnrollment extends StudentRow {
  current_enrollment: {
    section_id: string;
    section_label: string;
    grade_level: string;
    academic_year_label: string;
    status: string;
  } | null;
}

// ====================== DTOs ======================

export interface CreateStudentDto {
  first_name: string;
  father_name: string;
  grand_father_name?: string;

  date_of_birth?: string;
  gender: 'Male' | 'Female';
  phone?: string;
  address?: string;

  guardians: Array<{
    first_name: string;
    last_name: string;
    phone?: string;
    relation_type: 'father' | 'mother' | 'guardian';
    is_primary: boolean;
  }>;
}

// ====================== RESPONSE TYPES ======================
export interface CreateStudentResponse {
  success: boolean;
  student?: StudentRow;
  guardians?: GuardianRow[];
  message?: string;
  error?: AppErrorResult;
}

export interface UpdateStudentDto {
  first_name?: string;
  father_name?: string;
  grand_father_name?: string;

  date_of_birth?: string;
  gender?: 'Male' | 'Female';
  phone?: string;
  address?: string;
}

// ====================== PAGINATION ======================

export interface StudentListFilters {
  page?: number;
  pageSize?: number;
  search?: string;
  gender?: 'Male' | 'Female';
  is_active?: boolean;
}

export interface PaginatedStudentResult {
  data: StudentRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}