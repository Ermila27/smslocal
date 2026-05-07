// modules/academic/service/academic.service.ts
import { IAcademicRepository } from '../repository/academic.repository.interface';
import { academicValidation } from '../validation/academic.schema';
import { AcademicRules } from '../rules/academic.rules';
import { createSupabaseServerClient } from '@/infrastructure/supabase/server';
import { DEPENDENCY_ERRORS } from '@/core/errors';

import type {
  AcademicYear,
  AcademicYearStatus,
  Term,
  TermStatus,
  Grade,
  GradeWithStats,
  Section,
  SectionWithStats,
  Subject,
  SubjectWithStats,
  SubjectForGrade,
  GradeSubjectAssignment,
  GradeSubjectWithDetails,
  CreateAcademicYearDto,
  CreateTermDto,
  CreateGradeDto,
  UpdateGradeDto,
  ToggleGradeStatusDto,
  CreateSectionDto,
  AssignSubjectsToGradeDto,
  UpdateGradeSubjectDto,
} from '../types/academic.types';
import type { CreateSubjectDto, UpdateSubjectDto } from '../types/subject.types';

export class AcademicService {
  constructor(private readonly repository: IAcademicRepository) {}

  // ====================== Dependency Validation ======================
  
  private async validateDependencies(required: string[], yearId?: string): Promise<void> {
    const checks: Promise<boolean>[] = [];
    
    if (required.includes('terms')) checks.push(this.repository.hasTerms(yearId!));
    if (required.includes('grades')) checks.push(this.repository.hasGrades());
    if (required.includes('subjects')) checks.push(this.repository.hasSubjects());
    if (required.includes('schemes')) checks.push(this.repository.hasSchemes());
    if (required.includes('mappings')) checks.push(this.repository.hasMappings());
    if (required.includes('sections') && yearId) checks.push(this.repository.hasSections(yearId));
    
    const results = await Promise.all(checks);
    const dataNames = ['terms', 'grades', 'subjects', 'schemes', 'mappings', 'sections'];
    const missing = results.reduce((acc: string[], r, i) => {
      if (!r) acc.push(dataNames[i]);
      return acc;
    }, []);
    
    if (missing.length > 0) {
      throw DEPENDENCY_ERRORS.MISSING_ACADEMIC_SETUP(missing);
    }
  }

  // ====================== Academic Year ======================

  async createAcademicYear(dto: CreateAcademicYearDto): Promise<AcademicYear> {
    academicValidation.createAcademicYear.parse(dto);
    // The DB unique constraint on `label` handles duplicates (throws on 23505).
    // No need for a pre-flight check — avoids an extra query + potential RLS failure.
    return this.repository.createAcademicYear(dto);
  }

  async getCurrentAcademicYear(): Promise<AcademicYear | null> {
    return this.repository.getCurrentAcademicYear();
  }

  async getAllAcademicYears(): Promise<AcademicYear[]> {
    return this.repository.getAllAcademicYears();
  }

  async transitionAcademicYearStatus(yearId: string, newStatus: AcademicYearStatus): Promise<AcademicYear> {
    const year = await this.repository.getAcademicYearById(yearId);
    if (!year) {
      throw new Error('Academic year not found');
    }

    await this.repository.transitionAcademicYearStatus(yearId, newStatus);

    const updated = await this.repository.getAcademicYearById(yearId);
    if (!updated) {
      throw new Error('Failed to fetch updated year');
    }
    return updated;
  }
   
   async activateAcademicYear(yearId: string): Promise<{ activated: AcademicYear; previous?: AcademicYear }> {
     return { activated: await this.transitionAcademicYearStatus(yearId, 'ACTIVE') };
   }
   
  // ====================== Term ======================

  async createTerm(dto: CreateTermDto): Promise<Term> {
    academicValidation.createTerm.parse(dto);

    const existingTerms = await this.repository.getTermsByAcademicYear(dto.academic_year_id);
    const duplicate = existingTerms.find(t => t.term_number === dto.term_number);
    if (duplicate) {
      throw new Error(`Term ${dto.term_number} already exists for this academic year`);
    }

    return this.repository.createTerm(dto);
  }

  async bulkCreateTerms(yearId: string, count: number): Promise<Term[]> {
    if (count < 1 || count > 4) {
      throw new Error('Term count must be between 1 and 4');
    }

    const existingTerms = await this.repository.getTermsByAcademicYear(yearId);
    if (existingTerms.length > 0) {
      throw new Error('Terms have already been initialized for this year. You cannot bulk create terms.');
    }

    const createdTerms: Term[] = [];
    for (let i = 1; i <= count; i++) {
      const term = await this.createTerm({
        academic_year_id: yearId,
        term_number: i as 1 | 2 | 3 | 4,
      });
      createdTerms.push(term);
    }
    return createdTerms;
  }

  async getTermsByAcademicYear(academicYearId: string): Promise<Term[]> {
    return this.repository.getTermsByAcademicYear(academicYearId);
  }

  async getAllTerms(): Promise<Term[]> {
    return this.repository.getAllTerms();
  }

  async getTermById(termId: string): Promise<Term | null> {
    return this.repository.getTermById(termId);
  }

  async updateTermStatus(termId: string, newStatus: TermStatus): Promise<Term> {
    academicValidation.updateTermStatus.parse({ term_id: termId, status: newStatus });
    
    // DB function handles all validation
    await this.repository.transitionTermStatus(termId, newStatus);

    const updated = await this.repository.getTermById(termId);
    if (!updated) throw new Error('Failed to fetch updated term');
    return updated;
  }

  async activateTerm(termId: string): Promise<Term> {
    return this.updateTermStatus(termId, 'active');
  }

  async startGrading(termId: string): Promise<Term> {
    return this.updateTermStatus(termId, 'grading');
  }

  async closeTerm(termId: string): Promise<Term> {
    return this.updateTermStatus(termId, 'closed');
  }

  async revertTermToUpcoming(termId: string): Promise<Term> {
    return this.updateTermStatus(termId, 'upcoming');
  }

  // ====================== Grade ======================

  async createGrade(dto: CreateGradeDto): Promise<Grade> {
    const validated = academicValidation.createGrade.parse(dto) as CreateGradeDto;

    const existing = await this.repository.getAllGrades();
    if (existing.some(g => g.level_name.toLowerCase() === validated.level_name.toLowerCase())) {
      throw new Error(`Grade "${validated.level_name}" already exists`);
    }

    return this.repository.createGrade(validated);
  }

  async updateGrade(dto: UpdateGradeDto): Promise<Grade> {
    const grade = await this.repository.getGradeById(dto.grade_id);
    if (!grade) {
      throw new Error('Grade not found');
    }
    
    const supabase = await createSupabaseServerClient();
    const dependencyCheck = await AcademicRules.canModifyGrade(supabase, dto.grade_id);
    if (!dependencyCheck.allowed) {
      throw new Error(dependencyCheck.reason);
    }
    
    return this.repository.updateGrade(dto.grade_id, dto.level_name);
  }

  async deleteGrade(gradeId: string): Promise<void> {
    const supabase = await createSupabaseServerClient();
    const check = await AcademicRules.canModifyGrade(supabase, gradeId);
    if (!check.allowed) {
      throw new Error(check.reason);
    }
    await this.repository.deleteGrade(gradeId);
  }

  async toggleGradeStatus(dto: ToggleGradeStatusDto): Promise<Grade> {
    return this.repository.toggleGradeStatus(dto.grade_id);
  }

  async getAllGrades(): Promise<Grade[]> {
    return this.repository.getAllGrades();
  }

  async getGradeById(gradeId: string): Promise<Grade | null> {
    return this.repository.getGradeById(gradeId);
  }

  async getGradesWithStats(yearId?: string): Promise<GradeWithStats[]> {
    return this.repository.getGradesWithStats(yearId);
  }

  async getGradeWithStats(gradeId: string, yearId?: string): Promise<GradeWithStats | null> {
    return this.repository.getGradeWithStats(gradeId, yearId);
  }

  async gradeHasAssignments(gradeId: string): Promise<boolean> {
    return this.repository.gradeHasAssignments(gradeId);
  }

// ====================== Section ======================

  async createSection(dto: CreateSectionDto): Promise<Section> {
    academicValidation.createSection.parse(dto);
    return this.repository.createSection(dto);
  }

  async bulkCreateSections(gradeId: string, yearId: string, count: number): Promise<Section[]> {
    if (count < 1 || count > 10) {
      throw new Error('Section count must be between 1 and 10');
    }

    const existingSections = await this.repository.getSectionsByGrade(gradeId, yearId);
    
    if (existingSections.length > 0) {
      throw new Error('Sections have already been initialized for this grade in the current year.');
    }

    const createdSections: Section[] = [];
    const labels = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
    
    for (let i = 0; i < count; i++) {
      const section = await this.createSection({
        academic_year_id: yearId,
        grade_id: gradeId,
        label: labels[i],
        max_capacity: 50, // default max capacity
      });
      createdSections.push(section);
    }
    return createdSections;
  }

  async getSectionsByGrade(gradeId: string, yearId?: string): Promise<Section[]> {
    return this.repository.getSectionsByGrade(gradeId, yearId);
  }

  async getSectionWithStats(sectionId: string): Promise<SectionWithStats | null> {
    return this.repository.getSectionWithStats(sectionId);
  }

  async getSectionById(sectionId: string): Promise<Section | null> {
    return this.repository.getSectionById(sectionId);
  }

  // Note: Subject and Grade Subject functions moved to SubjectService
  // They're no longer needed here since we use subject.actions.ts which has its own service
}