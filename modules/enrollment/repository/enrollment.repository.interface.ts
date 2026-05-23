import type {
  EnrollmentRow,
  EnrollmentWithDetails,
  EnrolledStudentWithDetails,
  PreviousEnrollment,
  SectionCapacity,
  CreateEnrollmentDto,
} from '../types/enrollment.types';

export interface IEnrollmentRepository {
  findByStudentAndYear(
    student_id: string,
    academic_year_id: string
  ): Promise<EnrollmentRow | null>;

  getPreviousEnrollment(student_id: string, current_academic_year_id: string): Promise<PreviousEnrollment | null>;

  getSectionsByGradeWithCapacity(grade_id: string, academic_year_id: string): Promise<SectionCapacity[]>;

  getSectionsByGradesWithCapacity(grade_ids: string[], academic_year_id: string): Promise<Record<string, SectionCapacity[]>>;

  createEnrollment(dto: {
    student_id: string;
    section_id: string;
  }): Promise<EnrollmentRow>;

  getEnrollmentsBySection(section_id: string): Promise<EnrolledStudentWithDetails[]>;

  getStudentEnrollments(student_id: string): Promise<EnrollmentWithDetails[]>;

  updateEnrollmentStatus(
    enrollment_id: string,
    status: 'Withdrawn'
  ): Promise<void>;
}
