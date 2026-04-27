// modules/enrollment/repository/enrollment.repository.interface.ts
import type { 
  EnrollmentRow, 
  EnrollmentWithDetails, 
  PreviousEnrollmentSummary 
} from '../types/enrollment.types';

export interface IEnrollmentRepository {
  createEnrollment(data: {
    student_id: string;
    section_id: string;
  }, academic_year_id: string): Promise<EnrollmentRow>;

  findByStudentAndYear(
    student_id: string, 
    academic_year_id: string
  ): Promise<EnrollmentRow | null>;

  getPreviousEnrollment(student_id: string): Promise<PreviousEnrollmentSummary | null>;

  getStudentEnrollments(student_id: string): Promise<EnrollmentWithDetails[]>;

  getSectionWithDetails(section_id: string): Promise<SectionWithStats | null>;

  getAvailableGrades(): Promise<Array<{ id: string; level_name: string; display_order?: number }>>;

  getSectionsByGrade(grade_id: string): Promise<SectionWithStats[]>;

  updateEnrollmentStatus(enrollment_id: string, status: 'Left'): Promise<void>;

  getSectionWithStats(section_id: string): Promise<SectionWithStatsBasic | null>;

  getCurrentAcademicYearWithTerms(): Promise<AcademicYearWithTerms | null>;
}

export interface SectionWithStats {
  id: string;
  label: string;
  max_capacity: number;
  current_students: number;
  remaining_spots: number;
  grade: { id: string; level_name: string };
}

export interface SectionWithStatsBasic {
  id: string;
  label: string;
  max_capacity: number;
  current_students: number;
  remaining_spots: number;
}

export interface AcademicYearWithTerms {
  year: { id: string; label: string; is_current?: boolean };
  terms: Array<{ id: string; status: string; term_number: number }>;
}