// modules/academic/service/academic.service.ts

import { IAcademicRepository } from "../repository/academic.repository.interface";
import { academicValidation } from "../validation/academic.schema";
import { AcademicRules } from "../rules/academic.rules";

import type {
  AcademicYear,
  Term,
  Grade,
  Section,
} from "@/infrastructure/supabase/database.types";

import type {
  AcademicPhase,
  TermStatus,
  AcademicContext,
  CreateAcademicYearDto,
  CreateTermDto,
  CreateGradeDto,
  CreateSectionDto,
  UpdateGradeDto,
  UpdateSectionDto,
} from "../types/academic.types";

export class AcademicService {
  constructor(
    private readonly repository: IAcademicRepository
  ) {}

  // ======================================================
  // Context
  // ======================================================

  async getAcademicContext(
    selectedYearId?: string
  ): Promise<AcademicContext> {
    const allYears =
      await this.repository.getAllAcademicYears();

    const currentYear =
      allYears.find((y) => y.is_current) ?? null;

    let selectedYear = currentYear;
    if (selectedYearId) {
      const found = allYears.find(
        (y) => y.id === selectedYearId
      );
      if (found) selectedYear = found;
    }

    let activeTerm: Term | null = null;
    let phase: AcademicPhase | null = null;

    if (selectedYear) {
      activeTerm =
        await this.repository.getActiveTermByAcademicYear(
          selectedYear.id
        );
      phase = selectedYear.status as AcademicPhase;
    }

    return {
      selectedYear,
      currentYear,
      activeTerm,
      phase,
    };
  }

  // ======================================================
  // Academic Years
  // ======================================================

  async createAcademicYear(
    dto: CreateAcademicYearDto
  ): Promise<AcademicYear> {
    academicValidation.createAcademicYear.parse(dto);

    return this.repository.createAcademicYear(dto);
  }

  async transitionAcademicYearStatus(
    yearId: string,
    status: AcademicPhase
  ): Promise<AcademicYear> {
    const year =
      await this.repository.getAcademicYearById(yearId);

    if (!year) {
      throw new Error("Academic year not found");
    }

    return this.repository.transitionAcademicYearStatus(
      yearId,
      status
    );
  }

  async getAcademicYearById(
    yearId: string
  ): Promise<AcademicYear | null> {
    return this.repository.getAcademicYearById(yearId);
  }

  async getCurrentAcademicYear(): Promise<AcademicYear | null> {
    return this.repository.getCurrentAcademicYear();
  }

  async getAllAcademicYears(): Promise<AcademicYear[]> {
    return this.repository.getAllAcademicYears();
  }

  // ======================================================
  // Terms
  // ======================================================

  async createTerm(dto: CreateTermDto): Promise<Term> {
    academicValidation.createTerm.parse(dto);

    return this.repository.createTerm(dto);
  }

  async bulkCreateTerms(
    yearId: string,
    count: number
  ): Promise<Term[]> {
    if (count < 1 || count > 4) {
      throw new Error(
        "Term count must be between 1 and 4"
      );
    }

    const existingTerms =
      await this.repository.getTermsByAcademicYear(yearId);

    if (existingTerms.length > 0) {
      throw new Error(
        "Terms have already been initialized for this year."
      );
    }

    const createdTerms: Term[] = [];

    for (let i = 1; i <= count; i++) {
      const term = await this.repository.createTerm({
        academic_year_id: yearId,
        term_number: i,
      });

      createdTerms.push(term);
    }

    return createdTerms;
  }

  async transitionTermStatus(
    termId: string,
    status: TermStatus
  ): Promise<Term> {
    academicValidation.transitionTermStatus.parse({
      term_id: termId,
      status,
    });

    return this.repository.transitionTermStatus(
      termId,
      status
    );
  }

  async activateTerm(termId: string): Promise<Term> {
    return this.transitionTermStatus(termId, "active");
  }

  async startGrading(termId: string): Promise<Term> {
    return this.transitionTermStatus(termId, "grading");
  }

  async closeTerm(termId: string): Promise<Term> {
    return this.transitionTermStatus(termId, "closed");
  }

  async getTermById(
    termId: string
  ): Promise<Term | null> {
    return this.repository.getTermById(termId);
  }

  async getTermsByAcademicYear(
    yearId: string
  ): Promise<Term[]> {
    return this.repository.getTermsByAcademicYear(yearId);
  }

  // ======================================================
  // Grades (Global Master Data)
  // ======================================================

  async createGrade(dto: CreateGradeDto): Promise<Grade> {
    academicValidation.createGrade.parse(dto);

    return this.repository.createGrade(dto);
  }

  async updateGrade(
    gradeId: string,
    dto: UpdateGradeDto
  ): Promise<Grade> {
    const grade =
      await this.repository.getGradeById(gradeId);

    if (!grade) {
      throw new Error("Grade not found");
    }

    return this.repository.updateGrade(gradeId, dto);
  }

  async getAllGrades(): Promise<Grade[]> {
    return this.repository.getAllGrades();
  }

  async getGradeById(
    gradeId: string
  ): Promise<Grade | null> {
    return this.repository.getGradeById(gradeId);
  }

  // ======================================================
  // Sections (Year-Scoped)
  // ======================================================

  async createSection(
    dto: CreateSectionDto
  ): Promise<Section> {
    academicValidation.createSection.parse(dto);

    return this.repository.createSection(dto);
  }

  async bulkCreateSections(
    gradeId: string,
    yearId: string,
    count: number
  ): Promise<Section[]> {
    if (count < 1 || count > 10) {
      throw new Error(
        "Section count must be between 1 and 10"
      );
    }

    const existingSections =
      await this.repository.getSectionsByGrade(
        gradeId,
        yearId
      );

    if (existingSections.length > 0) {
      throw new Error(
        "Sections have already been initialized for this grade in the current year."
      );
    }

    const labels = [
      "A", "B", "C", "D", "E",
      "F", "G", "H", "I", "J",
    ];

    const createdSections: Section[] = [];

    for (let i = 0; i < count; i++) {
      const section = await this.repository.createSection({
        academic_year_id: yearId,
        grade_id: gradeId,
        label: labels[i],
        max_capacity: 50,
      });

      createdSections.push(section);
    }

    return createdSections;
  }

  async getSectionById(
    sectionId: string
  ): Promise<Section | null> {
    return this.repository.getSectionById(sectionId);
  }

  async getSectionsByGrade(
    gradeId: string,
    academicYearId?: string
  ): Promise<Section[]> {
    return this.repository.getSectionsByGrade(
      gradeId,
      academicYearId
    );
  }

  async getSectionsByAcademicYear(
    academicYearId: string
  ): Promise<Section[]> {
    return this.repository.getSectionsByAcademicYear(
      academicYearId
    );
  }

  async updateSection(
    sectionId: string,
    dto: UpdateSectionDto
  ): Promise<Section> {
    if (dto.is_active === false) {
      const hasEnrollments =
        await this.repository.sectionHasActiveEnrollments(
          sectionId
        );

      AcademicRules.ensureSectionHasNoActiveEnrollments(
        hasEnrollments
      );
    }

    return this.repository.updateSection(sectionId, dto);
  }
}
