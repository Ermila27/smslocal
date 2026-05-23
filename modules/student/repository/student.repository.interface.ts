// modules/student/repository/student.repository.interface.ts
import type { StudentRow, GuardianRow, GuardianWithPrimary, StudentListFilters, PaginatedStudentResult } from '../types/student.types';

export interface IStudentRepository {
  generateStudentId(): Promise<string>;

  createStudent(data: {
    student_id: string;
    first_name: string;
    father_name: string;
    grand_father_name?: string | null;
    date_of_birth?: string | null;
    gender: 'Male' | 'Female';
    phone?: string | null;
    address?: string | null;
    is_active?: boolean;
  }): Promise<StudentRow>;

  createGuardian(data: {
    first_name: string;
    last_name: string;
    phone?: string | null;
    relation_type: 'father' | 'mother' | 'guardian';
  }): Promise<GuardianRow>;

  linkStudentToGuardians(links: Array<{
    student_id: string;
    guardian_id: string;
    is_primary: boolean;
  }>): Promise<void>;

  findById(id: string, withGuardians?: boolean): Promise<(StudentRow & { guardians?: GuardianWithPrimary[] }) | null>;

  findByStudentIdString(studentIdString: string): Promise<StudentRow | null>;

  // Removed existsByNameAndFather — we will not block on name

  getAll(filters?: {
    is_active?: boolean;
    gender?: 'Male' | 'Female';
  }): Promise<StudentRow[]>;

  getPaginated(params: StudentListFilters): Promise<PaginatedStudentResult>;


  updateStudent(id: string, data: Partial<StudentRow>): Promise<StudentRow>;

  softDelete(id: string): Promise<void>;

  getGuardiansByStudentId(studentId: string): Promise<GuardianWithPrimary[]>;
}