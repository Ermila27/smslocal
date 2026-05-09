// modules/academic/repository/subject.repository.interface.ts
import type {
  Subject,
  GradeSubjectScheme,
  SubjectWithStats,
  CreateSubjectDto,
  UpdateSubjectDto,
  LinkGradeSubjectDto,
  GradeWithSubjects,
  SubjectWithGrades,
  GradeCurriculumDetail,
  StreamType,
} from '../types/subject.types';

export interface ISubjectRepository {
  // ====================== Subject CRUD ======================
  createSubject(dto: CreateSubjectDto): Promise<Subject>;
  getAllSubjects(): Promise<Subject[]>;
  getActiveSubjects(): Promise<Subject[]>;
  getSubjectById(subjectId: string): Promise<Subject | null>;
  getSubjectByName(name: string): Promise<Subject | null>;
  updateSubject(subjectId: string, dto: UpdateSubjectDto): Promise<Subject>;
  toggleSubjectStatus(subjectId: string): Promise<Subject>;

  // ====================== Grade-Subject Linking ======================
  linkGradeSubject(dto: LinkGradeSubjectDto): Promise<GradeSubjectScheme>;
  unlinkGradeSubject(gradeId: string, subjectId: string, yearId: string): Promise<void>;
  getSubjectsByGrade(gradeId: string, yearId: string): Promise<Subject[]>;
  getGradesBySubject(subjectId: string): Promise<GradeSubjectScheme[]>;
  getGradeSubjectScheme(gradeId: string, subjectId: string, yearId: string): Promise<GradeSubjectScheme | null>;
  
  // ====================== Stats & Views ======================
  getGradeWithSubjects(gradeId: string, yearId: string): Promise<GradeWithSubjects | null>;
  getGradeCurriculumDetails(gradeId: string, yearId: string): Promise<GradeCurriculumDetail[]>;
  getAvailableSubjectsForGrade(gradeId: string, yearId: string): Promise<Subject[]>;
  getSubjectWithGrades(subjectId: string): Promise<SubjectWithGrades | null>;
  getSubjectsWithStats(): Promise<SubjectWithStats[]>;
  getDefaultScheme(): Promise<{ id: string; name: string } | null>;
  
  // ====================== Batch Operations ======================
  batchLinkSubjects(gradeId: string, subjectIds: string[], schemeId: string, yearId: string): Promise<{ created: number; skipped: number }>;
  
  updateGradeSubjectScheme(
    grade_id: string,
    subject_id: string,
    new_scheme_id: string,
    year_id: string,
    options?: { skipMarksCheck?: boolean }
  ): Promise<{ updated: boolean; warnings?: string[] }>;

  updateGradeSubjectStreamType(
    gradeId: string,
    subjectId: string,
    yearId: string,
    streamType: StreamType
  ): Promise<void>;
}
