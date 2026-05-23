import { EnrollmentRules } from '../rules/enrollment.rules';
import type {
  CreateEnrollmentDto,
  EnrollmentRow,
  EnrollmentSuggestion,
  GradeWithSections,
} from '../types/enrollment.types';
import type { IEnrollmentRepository } from '../repository/enrollment.repository.interface';
import type { IAcademicRepository } from '@/modules/academic/repository/academic.repository.interface';
import { createError } from '@/core/errors';

export class EnrollmentService {
  constructor(
    private readonly enrollmentRepo: IEnrollmentRepository,
    private readonly academicRepo: IAcademicRepository,
  ) {}

  private async resolveYear(yearId?: string): Promise<{ id: string; label: string; status: string }> {
    if (yearId) {
      const year = await this.academicRepo.getAcademicYearById(yearId);
      if (!year) throw createError.businessRule('Selected academic year not found.');
      return { id: year.id, label: year.label, status: year.status };
    }

    const allYears = await this.academicRepo.getAllAcademicYears();
    const year = allYears.find(y => y.status === 'REGISTRATION')
             ?? allYears.find(y => y.status === 'ACTIVE')
             ?? null;
    if (!year) {
      throw createError.businessRule('No current academic year found. Create and activate a year first.');
    }
    return { id: year.id, label: year.label, status: year.status };
  }

  async enrollStudent(dto: CreateEnrollmentDto): Promise<{ enrollment: EnrollmentRow }> {
    const year = await this.resolveYear(dto.academic_year_id);

    const section = await this.academicRepo.getSectionById(dto.section_id);
    if (!section) {
      throw createError.businessRule('Selected section not found.');
    }

    EnrollmentRules.ensureSectionBelongsToCurrentYear(section.academic_year_id, year.id);

    const existing = await this.enrollmentRepo.findByStudentAndYear(dto.student_id, year.id);
    EnrollmentRules.ensureNoActiveEnrollmentThisYear(existing);

    const enrollment = await this.enrollmentRepo.createEnrollment({
      student_id: dto.student_id,
      section_id: dto.section_id,
    });

    return { enrollment };
  }

  async getEnrollmentSuggestions(
    student_id: string,
    academic_year_id?: string
  ): Promise<EnrollmentSuggestion> {
    let yearId = academic_year_id;
    if (!yearId) {
      const allYears = await this.academicRepo.getAllAcademicYears();
      const year = allYears.find(y => y.status === 'REGISTRATION')
               ?? allYears.find(y => y.status === 'ACTIVE')
               ?? null;
      if (!year) {
        return {
          isNewStudent: true,
          previousOutcome: null,
          message: 'No active academic year found. Set a current year first.',
          availableGrades: [],
        };
      }
      yearId = year.id;
    }

    const previous = await this.enrollmentRepo.getPreviousEnrollment(student_id, yearId);
    const allGrades = await this.academicRepo.getAllGrades();
    const activeGrades = allGrades
      .filter(g => g.is_active)
      .map(g => ({
        id: g.id,
        level_name: g.level_name,
        display_order: g.display_order ?? 0,
      }));

    const suggestion = EnrollmentRules.getGradeSuggestion(previous, activeGrades);

    const sectionsByGrade = await this.enrollmentRepo.getSectionsByGradesWithCapacity(
      activeGrades.map(g => g.id),
      yearId
    );

    const gradesWithSections: GradeWithSections[] = activeGrades.map(grade => ({
      id: grade.id,
      level_name: grade.level_name,
      display_order: grade.display_order,
      isRecommended: suggestion.recommendedGradeId === grade.id,
      sections: sectionsByGrade[grade.id] || [],
    }));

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
    await this.enrollmentRepo.updateEnrollmentStatus(dto.enrollment_id, dto.status);
  }

  async getEnrollmentsBySection(section_id: string) {
    return this.enrollmentRepo.getEnrollmentsBySection(section_id);
  }

  async getStudentEnrollments(student_id: string) {
    return this.enrollmentRepo.getStudentEnrollments(student_id);
  }
}
