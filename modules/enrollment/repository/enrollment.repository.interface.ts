import type {
  EnrollmentRow,
  EnrollmentWithDetails,
  EnrolledStudentWithDetails,
  PreviousEnrollment,
  SectionCapacity,
  CreateEnrollmentDto,
} from '../types/enrollment.types';

export interface IEnrollmentRepository {
  getCurrentAcademicYearWithTerms(): Promise<{
    year: { id: string; label: string; status: string };
    terms: Array<{ id: string; status: string | null; term_number: number }>;
  } | null>;

  getSectionAcademicYear(section_id: string): Promise<{
    section_id: string;
    academic_year_id: string;
  } | null>;

  findByStudentAndYear(
    student_id: string,
    academic_year_id: string
  ): Promise<EnrollmentRow | null>;

  getPreviousEnrollment(student_id: string, current_academic_year_id: string): Promise<PreviousEnrollment | null>;

  getSectionsByGradeWithCapacity(grade_id: string, academic_year_id: string): Promise<SectionCapacity[]>;

  getAvailableGrades(): Promise<Array<{
    id: string;
    level_name: string;
    display_order: number;
  }>>;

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
