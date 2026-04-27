// modules/enrollment/service/enrollment.service.ts
import { EnrollmentRules } from '../rules/enrollment.rules';
import type { 
  CreateEnrollmentDto, 
  EnrollStudentResponse, 
  EnrollmentSuggestion,
  PreviousEnrollmentSummary 
} from '../types/enrollment.types';
import type { IEnrollmentRepository } from '../repository/enrollment.repository.interface';
import { createError } from '@/core/errors';

export class EnrollmentService {
  constructor(private readonly repository: IEnrollmentRepository) {}

  /**
   * Main business operation: Enroll a student
   * Pure business logic - no validation (validation done in action)
   */
  async enrollStudent(dto: CreateEnrollmentDto): Promise<EnrollStudentResponse> {
    try {
      // 1. Load current academic year + terms
      const currentSetup = await this.repository.getCurrentAcademicYearWithTerms();
      
      if (!currentSetup) {
        throw createError.businessRule('No current academic year found. Please create and activate a year first.');
      }

      const { year, terms } = currentSetup;

      // 2. Business Rules - All constraints enforced here
      EnrollmentRules.ensureCurrentAcademicYear(year);
      EnrollmentRules.ensureHasActiveTerm(terms);
      EnrollmentRules.ensureTermAllowsEnrollment(terms);

      // 3. Check for existing active enrollment this year
      const existing = await this.repository.findByStudentAndYear(dto.student_id, year.id);
      EnrollmentRules.ensureNoActiveEnrollmentThisYear(existing);

      // 4. Get previous enrollment for smart suggestion (new vs existing student)
      const previous = await this.repository.getPreviousEnrollment(dto.student_id);
      const suggestion = EnrollmentRules.getGradeSuggestion(previous);

      // 5. Get section details and capacity warning
      const sectionStats = await this.repository.getSectionWithStats(dto.section_id);
      if (!sectionStats) {
        throw createError.businessRule('Selected section not found.');
      }

      EnrollmentRules.warnIfSectionOverCapacity(
        sectionStats.remaining_spots, 
        sectionStats.label
      );

      // 6. Create enrollment - status is ALWAYS 'Active' (system controlled)
      const enrollment = await this.repository.createEnrollment({
        student_id: dto.student_id,
        section_id: dto.section_id,
      }, year.id);

      return {
        success: true,
        data: {
          enrollment,
          suggestion_used: suggestion.message,
        },
        message: `Student successfully enrolled in ${sectionStats.label} for ${year.label}.`,
      };

    } catch (error: any) {
      if (error instanceof Error) {
        return {
          success: false,
          error: error.message,
        };
      }

      return {
        success: false,
        error: 'An unexpected error occurred while enrolling the student.',
      };
    }
  }

    /**
   * Get smart enrollment suggestions for the UI
   * Works for BOTH new students and existing students
   */
  async getEnrollmentSuggestions(student_id: string): Promise<EnrollmentSuggestion> {
    const previous = await this.repository.getPreviousEnrollment(student_id);
    const suggestion = EnrollmentRules.getGradeSuggestion(previous);

    const grades = await this.repository.getAvailableGrades();
    const gradesWithSections = await Promise.all(
      grades.map(async (grade) => {
        const sections = await this.repository.getSectionsByGrade(grade.id);
        const mappedSections = sections.map(s => {
          let status: 'Normal' | 'Near Full' | 'Over Capacity' = 'Normal';
          if (s.remaining_spots <= 0) status = 'Over Capacity';
          else if (s.remaining_spots <= 5) status = 'Near Full';
          return { ...s, status };
        });
        return {
          id: grade.id,
          level_name: grade.level_name,
          isRecommended: suggestion.recommendedGradeId === grade.id,
          sections: mappedSections,
        };
      })
    );

    return {
      isNewStudent: !previous,
      previousStatus: previous?.status || null,
      recommendedGradeId: suggestion.recommendedGradeId,
      recommendedGradeName: suggestion.recommendedGradeName,
      message: suggestion.message,
      availableGrades: gradesWithSections,
    };
  }
  /**
   * Update enrollment status - only 'Left' allowed (manual by admin)
   */
  async updateEnrollmentStatus(dto: { enrollment_id: string; status: 'Left' }): Promise<void> {
    EnrollmentRules.ensureValidManualStatusUpdate(dto.status);

    await this.repository.updateEnrollmentStatus(dto.enrollment_id, dto.status);
  }

  /**
   * Get full enrollment history for a student
   */
  async getStudentEnrollments(student_id: string) {
    return this.repository.getStudentEnrollments(student_id);
  }
}