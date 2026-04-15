// modules/staff/repository/staff.repository.interface.ts
import type { StaffRow } from '../types/staff.types';

export interface IStaffRepository {
  create(data: {
    user_id: string;
    staff_id_string?: string;
    username: string;
    first_name: string;
    middle_name: string;
    last_name: string;
    role: 'admin' | 'registrar' | 'teacher';
    department?: string | null;
    national_id?: string | null;
    must_change_password: boolean;
    is_active: boolean;
  }): Promise<StaffRow>;

  isUsernameTaken(username: string): Promise<boolean>;

  findByUsername(username: string): Promise<StaffRow | null>;

  findById(id: string): Promise<StaffRow | null>;

  getAll(role?: 'admin' | 'registrar' | 'teacher'): Promise<StaffRow[]>;

  update(id: string, data: Partial<StaffRow>): Promise<StaffRow>;

  softDelete(id: string): Promise<void>;
}
