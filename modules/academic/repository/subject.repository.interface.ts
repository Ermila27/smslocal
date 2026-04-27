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
} from '../types/subject.types';
import type {
  GradeSubjectWithDetails,
} from '../types/academic.types';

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
  unlinkGradeSubject(gradeId: string, subjectId: string): Promise<void>;
  getSubjectsByGrade(gradeId: string): Promise<Subject[]>;
  getGradesBySubject(subjectId: string): Promise<GradeSubjectScheme[]>;
  getGradeSubjectScheme(gradeId: string, subjectId: string): Promise<GradeSubjectScheme | null>;
  
  // ====================== Stats & Views ======================
  getGradeWithSubjects(gradeId: string): Promise<GradeWithSubjects | null>;
  getGradeSubjectDetails(gradeId: string): Promise<GradeSubjectWithDetails[]>;
  getSubjectWithGrades(subjectId: string): Promise<SubjectWithGrades | null>;
  getSubjectsWithStats(): Promise<SubjectWithStats[]>;
  
  // ====================== Batch Operations ======================
  batchLinkSubjects(gradeId: string, subjectIds: string[], schemeId: string): Promise<{ created: number; skipped: number }>;
  batchUnlinkSubjects(gradeId: string): Promise<number>;
  
  // ====================== Assessment Schemes ======================
  getDefaultScheme(): Promise<{ id: string; name: string } | null>;
  updateGradeSubjectScheme(
    gradeId: string,
    subjectId: string,
    newSchemeId: string,
    options?: { skipMarksCheck?: boolean }
  ): Promise<{ updated: boolean; warnings?: string[] }>;
}
