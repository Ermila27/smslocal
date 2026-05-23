// modules/academic/repository/academic.repository.interface.ts

import type {
  AcademicYear,
  Term,
  Grade,
  Section,
  GradeSubjectScheme,
} from "@/infrastructure/supabase/database.types";

import type {
  CreateAcademicYearDto,
  CreateTermDto,
  CreateGradeDto,
  CreateSectionDto,
  UpdateGradeDto,
  UpdateSectionDto,
} from "@/modules/academic/types";

import type {
  AcademicPhase,
  TermStatus,
} from "@/modules/academic/types/academic.types";

// ======================================================
// Academic Repository Interface
// ------------------------------------------------------
// Pure persistence contract for the academic domain.
//
// Covers: academic_years, terms, grades, sections
//
// Repository returns FACTS only.
// No business rules, no workflow policy, no setup readiness.
// ======================================================

export interface IAcademicRepository {
  // ======================================================
  // Academic Years
  // ======================================================

  createAcademicYear(
    dto: CreateAcademicYearDto
  ): Promise<AcademicYear>;

  getAcademicYearById(
    yearId: string
  ): Promise<AcademicYear | null>;

  getCurrentAcademicYear(): Promise<AcademicYear | null>;

  getAllAcademicYears(): Promise<AcademicYear[]>;

  transitionAcademicYearStatus(
    yearId: string,
    status: AcademicPhase
  ): Promise<AcademicYear>;

  // ======================================================
  // Terms
  // ======================================================

  createTerm(
    dto: CreateTermDto
  ): Promise<Term>;

  getTermById(
    termId: string
  ): Promise<Term | null>;

  getTermsByAcademicYear(
    yearId: string
  ): Promise<Term[]>;

  getActiveTermByAcademicYear(
    yearId: string
  ): Promise<Term | null>;

  transitionTermStatus(
    termId: string,
    status: TermStatus
  ): Promise<Term>;

  // ======================================================
  // Grades (Global Master Data)
  // ======================================================

  createGrade(
    dto: CreateGradeDto
  ): Promise<Grade>;

  getAllGrades(): Promise<Grade[]>;

  getGradeById(
    gradeId: string
  ): Promise<Grade | null>;

  updateGrade(
    gradeId: string,
    dto: UpdateGradeDto
  ): Promise<Grade>;

  getGradeSubjectById(
    id: string
  ): Promise<GradeSubjectScheme | null>;

  // ======================================================
  // Sections (Year-Scoped)
  // ======================================================

  createSection(
    dto: CreateSectionDto
  ): Promise<Section>;

  getSectionById(
    sectionId: string
  ): Promise<Section | null>;

  getSectionsByGrade(
    gradeId: string,
    academicYearId?: string
  ): Promise<Section[]>;

  getSectionsByAcademicYear(
    academicYearId: string
  ): Promise<Section[]>;

  updateSection(
    sectionId: string,
    dto: UpdateSectionDto
  ): Promise<Section>;

  // ======================================================
  // Truth Queries
  // Repository returns facts. Service interprets meaning.
  // ======================================================

  sectionHasActiveEnrollments(
    sectionId: string
  ): Promise<boolean>;

  mappingHasRecordedMarks(
    gradeSubjectSchemeId: string
  ): Promise<boolean>;

  schemeHasRecordedMarks(
    schemeId: string
  ): Promise<boolean>;
}
