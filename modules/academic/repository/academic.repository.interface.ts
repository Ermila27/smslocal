// modules/academic/repository/academic.repository.interface.ts
import type {
  AcademicYear,
  AcademicYearStatus,
  Term,
  TermStatus,
  Grade,
  GradeWithStats,
  Section,
  SectionWithStats,
  CreateAcademicYearDto,
  CreateTermDto,
  CreateGradeDto,
  CreateSectionDto,
} from '../types/academic.types';

export interface SetupDependencies {
  hasTerms: boolean;
  hasGrades: boolean;
  hasSubjects: boolean;
  hasSchemes: boolean;
  hasMappings: boolean;
  hasSections: boolean;
  missing: string[];
}

export interface IAcademicRepository {
  // ====================== Academic Year ======================
  createAcademicYear(dto: CreateAcademicYearDto): Promise<AcademicYear>;
  getCurrentAcademicYear(): Promise<AcademicYear | null>;
  getAcademicYearById(yearId: string): Promise<AcademicYear | null>;
  getAllAcademicYears(): Promise<AcademicYear[]>;
  transitionAcademicYearStatus(yearId: string, newStatus: string): Promise<void>;
  setAcademicYearStatus(yearId: string, status: AcademicYearStatus): Promise<void>;

  // ====================== Term ======================
  createTerm(dto: CreateTermDto): Promise<Term>;
  getTermById(termId: string): Promise<Term | null>;
  getTermsByAcademicYear(academicYearId: string): Promise<Term[]>;
  getAllTerms(): Promise<Term[]>;
  transitionTermStatus(termId: string, newStatus: string): Promise<void>;
  updateTermStatus(termId: string, status: TermStatus): Promise<Term>;

  // ====================== Grade ======================
  createGrade(dto: CreateGradeDto): Promise<Grade>;
  getAllGrades(): Promise<Grade[]>;
  getGradeById(gradeId: string): Promise<Grade | null>;
  getGradesWithStats(yearId?: string): Promise<GradeWithStats[]>;
  getGradeWithStats(gradeId: string, yearId?: string): Promise<GradeWithStats | null>;
  updateGrade(gradeId: string, levelName: string): Promise<Grade>;
  toggleGradeStatus(gradeId: string): Promise<Grade>;
  gradeHasAssignments(gradeId: string): Promise<boolean>;
  deleteGrade(gradeId: string): Promise<void>;

  // ====================== Section ======================
  createSection(dto: CreateSectionDto): Promise<Section>;
  getSectionsByGrade(gradeId: string, yearId?: string): Promise<Section[]>;
  getSectionWithStats(sectionId: string): Promise<SectionWithStats | null>;
  getSectionById(sectionId: string): Promise<Section | null>;

  // ====================== Grade Subject (for assignments) ======================
  getGradeSubjectById(gradeSubjectId: string): Promise<{
    id: string;
    grade_id: string;
    subject_id: string;
    academic_year_id: string;
    is_active: boolean;
    subject_name?: string;
    grade_name?: string;
  } | null>;

  // ====================== Dependency Checks (for service layer) ======================
  checkSetupDependencies(yearId: string): Promise<SetupDependencies>;
  hasTerms(yearId: string): Promise<boolean>;
  hasGrades(): Promise<boolean>;
  hasSubjects(): Promise<boolean>;
  hasSchemes(): Promise<boolean>;
  hasMappings(): Promise<boolean>;
  hasSections(yearId: string): Promise<boolean>;
}
