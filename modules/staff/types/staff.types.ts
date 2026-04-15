// modules/staff/types/staff.types.ts
import type { Database } from '@/infrastructure/supabase/autoDbTypes';
import type { AppErrorResult } from '@/core/errors';

export type StaffRow = Database['public']['Tables']['staff']['Row'];

export interface CreateStaffDto {
  first_name: string;
  middle_name: string;  // Father's name (Ethiopian standard)
  last_name: string;     // Grandfather's name (Ethiopian standard)
  role: 'admin' | 'registrar' | 'teacher';
  department?: string;
  national_id?: string;
}

export interface CreateStaffResponse {
  success: boolean;
  staff?: StaffRow;
  temporaryPassword?: string;
  username?: string;
  error?: AppErrorResult;
  message?: string;
}

export interface StaffWithDetails extends StaffRow {
  email?: string;
  requires_password_change: boolean;
}

export type StaffRole = 'admin' | 'registrar' | 'teacher';
