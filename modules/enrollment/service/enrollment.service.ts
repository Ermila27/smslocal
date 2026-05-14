import { EnrollmentRules } from '../rules/enrollment.rules';
import type {
  CreateEnrollmentDto,
  EnrollStudentResponse,
  EnrollmentSuggestion,
  GradeWithSections,
} from '../types/enrollment.types';
import type { IEnrollmentRepository } from '../repository/enrollment.repository.interface';
import { createError } from '@/core/errors';

export class EnrollmentService {
  constructor(private readonly repository: IEnrollmentRepository) {}

  async enrollStudent(dto: CreateEnrollmentDto): Promise<EnrollStudentResponse> {
    try {
      let yearId = dto.academic_year_id;
      if (!yearId) {
        const currentSetup = await this.repository.getCurrentAcademicYearWithTerms();
        if (!currentSetup) {
          throw createError.businessRule('No current academic year found. Create and activate a year first.');
        }
        yearId = currentSetup.year.id;
      }

      const sectionInfo = await this.repository.getSectionAcademicYear(dto.section_id);
      if (!sectionInfo) {
        throw createError.businessRule('Selected section not found.');
      }

      EnrollmentRules.ensureSectionBelongsToCurrentYear(sectionInfo.academic_year_id, yearId);

      const existing = await this.repository.findByStudentAndYear(dto.student_id, yearId);
      EnrollmentRules.ensureNoActiveEnrollmentThisYear(existing);

      const enrollment = await this.repository.createEnrollment({
        student_id: dto.student_id,
        section_id: dto.section_id,
      });

      return {
        success: true,
        data: { enrollment },
        message: 'Student successfully enrolled.',
      };
    } catch (error: any) {
      if (error instanceof Error) {
        return { success: false, error: error.message };
      }
      return { success: false, error: 'An unexpected error occurred while enrolling the student.' };
    }
  }

  async getEnrollmentSuggestions(
    student_id: string,
    academic_year_id?: string
  ): Promise<EnrollmentSuggestion> {
    let yearId = academic_year_id;
    if (!yearId) {
      const currentSetup = await this.repository.getCurrentAcademicYearWithTerms();
      if (!currentSetup) {
        return {
          isNewStudent: true,
          previousOutcome: null,
          message: 'No active academic year found. Set a current year first.',
          availableGrades: [],
        };
      }
      yearId = currentSetup.year.id;
    }

    const previous = await this.repository.getPreviousEnrollment(student_id, yearId!);
    const allGrades = await this.repository.getAvailableGrades();

    const suggestion = EnrollmentRules.getGradeSuggestion(previous, allGrades);

    const gradesWithSections: GradeWithSections[] = await Promise.all(
      allGrades.map(async (grade) => {
        const sections = await this.repository.getSectionsByGradeWithCapacity(
          grade.id,
          yearId!
        );
        return {
          id: grade.id,
          level_name: grade.level_name,
          display_order: grade.display_order,
          isRecommended: suggestion.recommendedGradeId === grade.id,
          sections,
        };
      })
    );

    return {
      isNewStudent: !previous,
      previousOutcome: previous?.outcome ?? null,
      recommendedGradeId: suggestion.recommendedGradeId,
      recommendedGradeName: suggestion.recommendedGradeName,
      message: suggestion.message,
      availableGrades: EnrollmentRules.applySuggestionToGrades(gradesWithSections, suggestion.recommendedGradeId),
    };
  }

  async updateEnrollmentStatus(
    dto: { enrollment_id: string; status: 'Withdrawn' }
  ): Promise<void> {
    EnrollmentRules.ensureValidManualStatusUpdate(dto.status);
    await this.repository.updateEnrollmentStatus(dto.enrollment_id, dto.status);
  }

  async getEnrollmentsBySection(section_id: string) {
    return this.repository.getEnrollmentsBySection(section_id);
  }

  async getStudentEnrollments(student_id: string) {
    return this.repository.getStudentEnrollments(student_id);
  }
}
