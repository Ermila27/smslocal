// modules/staff/types/staff.types.ts

import type { Database } from '@/infrastructure/supabase/autoDbTypes';

import type { ActionResult } from '@/core/types/action-result.types';

/* -------------------------------------------------------------------------- */
/*                                BASE ENTITY                                 */
/* -------------------------------------------------------------------------- */

export type Staff =
  Database['public']['Tables']['staff']['Row'];

export type StaffRow = Staff;

export type StaffInsert =
  Database['public']['Tables']['staff']['Insert'];

export type StaffUpdate =
  Database['public']['Tables']['staff']['Update'];

/* -------------------------------------------------------------------------- */
/*                                   ROLES                                    */
/* -------------------------------------------------------------------------- */

export const STAFF_ROLES = [
  'admin',
  'registrar',
  'teacher',
] as const;

export type StaffRole =
  (typeof STAFF_ROLES)[number];

export const isValidStaffRole = (
  role: string
): role is StaffRole =>
  STAFF_ROLES.includes(
    role as StaffRole
  );

/* -------------------------------------------------------------------------- */
/*                                     DTOs                                   */
/* -------------------------------------------------------------------------- */

export interface CreateStaffDto {
  first_name: string;

  middle_name: string;

  last_name: string;

  role: StaffRole;

  email?: string | null;

  gender?: string | null;

  photo_url?: string | null;

  hire_date?: string | null;

  department?: string | null;

  national_id?: string | null;
}

export interface UpdateStaffDto {
  first_name?: string;

  middle_name?: string;

  last_name?: string;

  role?: StaffRole;

  email?: string | null;

  gender?: string | null;

  photo_url?: string | null;

  hire_date?: string | null;

  department?: string | null;

  national_id?: string | null;

  is_active?: boolean;
}

/* -------------------------------------------------------------------------- */
/*                         REPOSITORY WRITE CONTRACTS                         */
/* -------------------------------------------------------------------------- */

export interface CreateStaffRepositoryDto {
  user_id: string;

  username: string;

  first_name: string;

  middle_name: string;

  last_name: string;

  role: StaffRole;

  email?: string | null;

  gender?: string | null;

  photo_url?: string | null;

  hire_date?: string | null;

  department?: string | null;

  national_id?: string | null;

  must_change_password: boolean;

  is_active: boolean;
}

export interface UpdateStaffRepositoryDto {
  first_name?: string;

  middle_name?: string;

  last_name?: string;

  role?: StaffRole;

  email?: string | null;

  gender?: string | null;

  photo_url?: string | null;

  hire_date?: string | null;

  department?: string | null;

  national_id?: string | null;

  is_active?: boolean;
}

/* -------------------------------------------------------------------------- */
/*                              FILTER CONTRACTS                              */
/* -------------------------------------------------------------------------- */

export interface StaffListFilters {
  role?: StaffRole;

  search?: string;

  includeInactive?: boolean;

  page?: number;

  pageSize?: number;
}

/* -------------------------------------------------------------------------- */
/*                              PAGINATION TYPE                               */
/* -------------------------------------------------------------------------- */

export interface PaginatedResult<T> {
  data: T[];

  total: number;

  page: number;

  pageSize: number;

  totalPages: number;
}

/* -------------------------------------------------------------------------- */
/*                               LIST READ MODEL                              */
/* -------------------------------------------------------------------------- */

export interface StaffListItem {
  id: string;

  staff_id_string: string;

  username: string | null;

  first_name: string;

  middle_name: string | null;

  last_name: string;

  full_name: string;

  role: StaffRole;

  department: string | null;

  is_active: boolean;

  created_at: string | null;
}

/* -------------------------------------------------------------------------- */
/*                           TEACHER ASSIGNMENTS                              */
/* -------------------------------------------------------------------------- */

export interface TeacherAssignment {
  assignment_id: string;

  academic_year_id: string;

  academic_year_label: string;

  section_id: string;

  section_label: string;

  grade_id: string;

  grade_name: string;

  subject_id: string;

  subject_name: string;

  subject_code: string | null;

  is_active: boolean;

  assigned_at: string | null;

  ended_at: string | null;
}

/* -------------------------------------------------------------------------- */
/*                              STAFF PROFILE                                 */
/* -------------------------------------------------------------------------- */

export interface StaffProfile {
  id: string;

  staff_id_string: string;

  username: string | null;

  first_name: string;

  middle_name: string | null;

  last_name: string;

  full_name: string;

  role: StaffRole;

  email: string | null;

  gender: string | null;

  photo_url: string | null;

  hire_date: string | null;

  department: string | null;

  national_id: string | null;

  must_change_password: boolean;

  is_active: boolean;

  created_at: string | null;

  assignments?: TeacherAssignment[];
}


export interface StaffSummary {
  id: string;

  staff_id_string: string;

  username: string | null;

  first_name: string;
  middle_name: string | null;
  last_name: string;

  role: StaffRole;

  department: string | null;

  is_active: boolean;

  created_at: string | null;
}

export interface StaffListQueryParams {
  page?: number;

  pageSize?: number;

  role?: StaffRole;

  search?: string;

  includeInactive?: boolean;
}
/* -------------------------------------------------------------------------- */
/*                              CREATE RESULT                                 */
/* -------------------------------------------------------------------------- */

export interface CreateStaffResult {
  staff: Staff;

  username: string;

  temporaryPassword: string;

  temporary_password: string;
}

export type PaginatedStaffResult =
  PaginatedResult<StaffSummary>;

/* -------------------------------------------------------------------------- */
/*                              ACTION RESULTS                                */
/* -------------------------------------------------------------------------- */

export type StaffListResult =
  ActionResult<
    PaginatedResult<StaffListItem>
  >;

export type StaffProfileResult =
  ActionResult<StaffProfile>;

export type StaffEntityResult =
  ActionResult<Staff>;

export type CreateStaffActionResult =
  ActionResult<CreateStaffResult>;
