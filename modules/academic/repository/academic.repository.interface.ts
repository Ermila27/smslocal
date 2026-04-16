// modules/academic/repository/academic.repository.interface.ts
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
  UpdateTermStatusDto,
  CreateGradeDto,
  UpdateGradeDto,
  ToggleGradeStatusDto,
  CreateSectionDto,
  CreateSubjectDto,
  UpdateSubjectDto,
  AssignSubjectsToGradeDto,
  UpdateGradeSubjectDto,
} from '../types/academic.types';

export interface IAcademicRepository {
  // ====================== Academic Year (Yearly Setup) ======================
  createAcademicYear(dto: CreateAcademicYearDto): Promise<AcademicYear>;
  getCurrentAcademicYear(): Promise<AcademicYear | null>;
  getAcademicYearById(yearId: string): Promise<AcademicYear | null>;
  getAllAcademicYears(): Promise<AcademicYear[]>;
  setCurrentAcademicYear(yearId: string): Promise<void>;

  // ====================== Term (Yearly Setup) ======================
  createTerm(dto: CreateTermDto): Promise<Term>;
  getTermById(termId: string): Promise<Term | null>;
  getTermsByAcademicYear(academicYearId: string): Promise<Term[]>;
  updateTermStatus(termId: string, status: TermStatus): Promise<Term>;

  // ====================== Grades (Structural - Infrequent) ======================
  createGrade(dto: CreateGradeDto): Promise<Grade>;
  getAllGrades(): Promise<Grade[]>;
  getGradeById(gradeId: string): Promise<Grade | null>;
  getGradesWithStats(): Promise<GradeWithStats[]>;
  getGradeWithStats(gradeId: string): Promise<GradeWithStats | null>;
  updateGrade(gradeId: string, levelName: string): Promise<Grade>;
  toggleGradeStatus(gradeId: string): Promise<Grade>;
  gradeHasAssignments(gradeId: string): Promise<boolean>;

  // ====================== Section (Structural - Infrequent) ======================
  createSection(dto: CreateSectionDto): Promise<Section>;
  getSectionsByGrade(gradeId: string): Promise<Section[]>;
  getSectionWithStats(sectionId: string): Promise<SectionWithStats | null>;
  getSectionById(sectionId: string): Promise<Section | null>;

  // ====================== Subjects (Static Structure) ======================
  createSubject(dto: CreateSubjectDto): Promise<Subject>;
  getAllSubjects(): Promise<Subject[]>;
  getActiveSubjects(): Promise<Subject[]>;
  getSubjectById(subjectId: string): Promise<Subject | null>;
  updateSubject(dto: UpdateSubjectDto): Promise<Subject>;
  toggleSubjectStatus(subjectId: string): Promise<Subject>;
  getSubjectsWithStats(): Promise<SubjectWithStats[]>;

  // ====================== Grade Subject Assignment (Flexible) ======================
  getSubjectsForGrade(gradeId: string, streamType?: 'natural' | 'social' | null): Promise<SubjectForGrade[]>;
  getGradeSubjectAssignments(gradeId: string): Promise<GradeSubjectAssignment[]>;
  getGradeSubjectsByGrades(gradeIds: string[]): Promise<Record<string, GradeSubjectAssignment[]>>;
  assignSubjectsToGrade(dto: AssignSubjectsToGradeDto): Promise<GradeSubjectAssignment[]>;
  updateGradeSubject(dto: UpdateGradeSubjectDto): Promise<GradeSubjectAssignment>;
  removeGradeSubject(assignmentId: string): Promise<void>;
  getGradeSubjectWithDetails(gradeId: string): Promise<GradeSubjectWithDetails[]>;
  getGradeSubjectsWithDetailsByGrades(gradeIds: string[]): Promise<Record<string, GradeSubjectWithDetails[]>>;
  getGradeSubjectById(gradeSubjectId: string): Promise<GradeSubjectWithDetails | null>;
}