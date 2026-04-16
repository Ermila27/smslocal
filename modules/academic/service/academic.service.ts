// modules/academic/service/academic.service.ts
import { IAcademicRepository } from '../repository/academic.repository.interface';
import { AcademicRules } from '../rules/academic.rules';
import { academicValidation } from '../validation/academic.schema';
import type {
  AcademicYear,
  Term,
  TermStatus,
  Grade,
  Section,
  SectionWithStats,
  GradeWithStats,
  Subject,
  SubjectWithStats,
  GradeSubjectAssignment,
  GradeSubjectWithDetails,
  SubjectForGrade,
  CreateAcademicYearDto,
  CreateTermDto,
  CreateGradeDto,
  UpdateGradeDto,
  ToggleGradeStatusDto,
  CreateSectionDto,
  CreateSubjectDto,
  UpdateSubjectDto,
  AssignSubjectsToGradeDto,
  UpdateGradeSubjectDto,
} from '../types/academic.types';

export class AcademicService {
  constructor(private readonly repository: IAcademicRepository) {}

  // ====================== Academic Year ======================

  async createAcademicYear(dto: CreateAcademicYearDto): Promise<AcademicYear> {
    try {
      return await this.repository.createAcademicYear(dto);
    } catch (error) {
      const err = error as { code?: string };
      if (err.code === '23505') {
        throw new Error(`Academic year ${dto.label} already exists`);
      }
      throw error;
    }
  }

  async getCurrentAcademicYear(): Promise<AcademicYear | null> {
    return this.repository.getCurrentAcademicYear();
  }

  async getAllAcademicYears(): Promise<AcademicYear[]> {
    return this.repository.getAllAcademicYears();
  }

  async setCurrentAcademicYear(yearId: string): Promise<{
    previousYear: AcademicYear | null;
    newYear: AcademicYear;
  }> {
    const year = await this.repository.getAcademicYearById(yearId);
    if (!year) {
      throw new Error('Academic year not found');
    }

    if (year.is_current) {
      throw new Error('This academic year is already set as current');
    }

    const previousYear = await this.repository.getCurrentAcademicYear();
    await this.repository.setCurrentAcademicYear(yearId);

    return { previousYear, newYear: year };
  }

  // ====================== Term (Yearly Setup) ======================

  async createTerm(dto: CreateTermDto): Promise<Term> {
    academicValidation.createTerm.parse(dto);

    // Check for duplicate term number in the same year
    const existingTerms = await this.repository.getTermsByAcademicYear(dto.academic_year_id);
    const duplicate = existingTerms.find(t => t.term_number === dto.term_number);
    if (duplicate) {
      throw new Error(`Term ${dto.term_number} already exists for this academic year`);
    }

    const currentYear = await this.repository.getCurrentAcademicYear();
    if (currentYear) {
      AcademicRules.mustBeCurrentYear(currentYear);
    }

    return this.repository.createTerm(dto);
  }

  async getTermsByAcademicYear(academicYearId: string): Promise<Term[]> {
    return this.repository.getTermsByAcademicYear(academicYearId);
  }

  async updateTermStatus(
    termId: string, 
    newStatus: TermStatus
  ): Promise<Term> {
    academicValidation.updateTermStatus.parse({ term_id: termId, status: newStatus });

    // Fetch the term to validate transitions
    const term = await this.repository.getTermById(termId);
    if (!term) {
      throw new Error('Term not found');
    }

    // RULE 1: Validate status transition is allowed
    AcademicRules.validateTermStatusTransition(term.status, newStatus);

    // RULE 2: Cannot modify closed terms
    AcademicRules.canModifyTerm(term);

    // RULE 3: State exclusivity - only one active/grading per academic year
    const termsInYear = await this.repository.getTermsByAcademicYear(term.academic_year_id);
    AcademicRules.validateNoConflictingTerms(termsInYear, term, newStatus);

    // All validations passed - update the term
    return this.repository.updateTermStatus(termId, newStatus);
  }

  /**
   * Helper method to activate a term (convenience method)
   */
  async activateTerm(termId: string): Promise<Term> {
    return this.updateTermStatus(termId, 'active');
  }

  /**
   * Helper method to start grading for a term
   */
  async startGrading(termId: string): Promise<Term> {
    return this.updateTermStatus(termId, 'grading');
  }

  /**
   * Helper method to close a term
   */
  async closeTerm(termId: string): Promise<Term> {
    return this.updateTermStatus(termId, 'closed');
  }

  /**
   * Helper method to revert a term to upcoming
   */
  async revertTermToUpcoming(termId: string): Promise<Term> {
    return this.updateTermStatus(termId, 'upcoming');
  }

  // ====================== Grades (Structural - Infrequent) ======================

  async createGrade(dto: CreateGradeDto): Promise<Grade> {
    const validated = academicValidation.createGrade.parse(dto);

    const existing = await this.repository.getAllGrades();
    if (existing.some(g => g.level_name.toLowerCase() === validated.level_name.toLowerCase())) {
      throw new Error(`Grade "${validated.level_name}" already exists`);
    }

    return this.repository.createGrade(validated);
  }

  async updateGrade(dto: UpdateGradeDto): Promise<Grade> {
    const validated = academicValidation.updateGrade.parse(dto);

    const grade = await this.repository.getGradeById(validated.grade_id);
    if (!grade) {
      throw new Error('Grade not found');
    }

    const existing = await this.repository.getAllGrades();
    const conflict = existing.find(
      g => g.id !== validated.grade_id && 
           g.level_name.toLowerCase() === validated.level_name.toLowerCase()
    );
    if (conflict) {
      throw new Error(`Grade "${validated.level_name}" already exists`);
    }

    return this.repository.updateGrade(validated.grade_id, validated.level_name);
  }

  async toggleGradeStatus(dto: ToggleGradeStatusDto): Promise<{
    grade: Grade;
    warnings: string[];
    blockingIssues: string[];
  }> {
    academicValidation.toggleGradeStatus.parse(dto);

    const grade = await this.repository.getGradeById(dto.grade_id);
    if (!grade) {
      throw new Error('Grade not found');
    }

    const newStatus = !grade.is_active;
    const stats = await this.repository.getGradeWithStats(dto.grade_id);
    const warnings: string[] = [];
    const blockingIssues: string[] = [];

    if (newStatus === false) {
      if (stats && stats.students_count > 0) {
        blockingIssues.push(`${stats.students_count} students are currently enrolled. Please withdraw or transfer first.`);
      }
      if (stats && stats.sections_count > 0) {
        blockingIssues.push(`${stats.sections_count} sections exist. Please remove or reassign first.`);
      }
      const hasAssignments = await this.repository.gradeHasAssignments(dto.grade_id);
      if (hasAssignments) {
        blockingIssues.push('This grade has active assignments. Please close or remove them first.');
      }
    }

    if (newStatus === true && (!stats || stats.sections_count === 0)) {
      warnings.push('This grade has no sections. Consider adding sections before enrolling students.');
    }

    if (blockingIssues.length > 0) {
      throw new Error(`Cannot ${newStatus ? 'activate' : 'deactivate'} grade: ${blockingIssues.join(' ')}`);
    }

    const updatedGrade = await this.repository.toggleGradeStatus(dto.grade_id);
    return { grade: updatedGrade, warnings, blockingIssues: [] };
  }

  async getAllGrades(): Promise<Grade[]> {
    return this.repository.getAllGrades();
  }

  async getGradeById(gradeId: string): Promise<Grade | null> {
    return this.repository.getGradeById(gradeId);
  }

  async getGradesWithStats(): Promise<GradeWithStats[]> {
    return this.repository.getGradesWithStats();
  }

  // ====================== Section (Structural - Infrequent) ======================

  async createSection(dto: CreateSectionDto): Promise<Section> {
    academicValidation.createSection.parse(dto);

    const currentYear = await this.repository.getCurrentAcademicYear();
    if (currentYear) {
      AcademicRules.mustBeCurrentYear(currentYear);
    }

    const existingSections = await this.repository.getSectionsByGrade(dto.grade_id);
    AcademicRules.warnIfManySections(existingSections.length);

    return this.repository.createSection(dto);
  }

  async getSectionsByGrade(gradeId: string): Promise<Section[]> {
    return this.repository.getSectionsByGrade(gradeId);
  }

  async getSectionWithStats(sectionId: string): Promise<SectionWithStats | null> {
    return this.repository.getSectionWithStats(sectionId);
  }

  // ====================== Subjects (Static Structure) ======================

  async createSubject(dto: CreateSubjectDto): Promise<Subject> {
    return this.repository.createSubject(dto);
  }

  async getAllSubjects(): Promise<Subject[]> {
    return this.repository.getAllSubjects();
  }

  async getActiveSubjects(): Promise<Subject[]> {
    return this.repository.getActiveSubjects();
  }

  async getSubjectById(subjectId: string): Promise<Subject | null> {
    return this.repository.getSubjectById(subjectId);
  }

  async updateSubject(dto: UpdateSubjectDto): Promise<Subject> {
    return this.repository.updateSubject(dto);
  }

  async toggleSubjectStatus(subjectId: string): Promise<Subject> {
    return this.repository.toggleSubjectStatus(subjectId);
  }

  async getSubjectsWithStats(): Promise<SubjectWithStats[]> {
    return this.repository.getSubjectsWithStats();
  }

  // ====================== Grade Subject Assignment (Flexible) ======================

  async getSubjectsForGrade(gradeId: string, streamType?: 'natural' | 'social' | null): Promise<SubjectForGrade[]> {
    return this.repository.getSubjectsForGrade(gradeId, streamType);
  }

  async getGradeSubjectAssignments(gradeId: string): Promise<GradeSubjectAssignment[]> {
    return this.repository.getGradeSubjectAssignments(gradeId);
  }

  async assignSubjectsToGrade(dto: AssignSubjectsToGradeDto): Promise<GradeSubjectAssignment[]> {
    return this.repository.assignSubjectsToGrade(dto);
  }

  async updateGradeSubject(dto: UpdateGradeSubjectDto): Promise<GradeSubjectAssignment> {
    return this.repository.updateGradeSubject(dto);
  }

  async removeGradeSubject(assignmentId: string): Promise<void> {
    return this.repository.removeGradeSubject(assignmentId);
  }

  async getGradeSubjectWithDetails(gradeId: string): Promise<GradeSubjectWithDetails[]> {
    return this.repository.getGradeSubjectWithDetails(gradeId);
  }

  async getGradeSubjectsWithDetailsByGrades(gradeIds: string[]): Promise<Record<string, GradeSubjectWithDetails[]>> {
    return this.repository.getGradeSubjectsWithDetailsByGrades(gradeIds);
  }
}