// modules/academic/service/subject.service.ts
import { ISubjectRepository } from '../repository/subject.repository.interface';
import { ISubjectRepository as IGradeSubjectRepository } from '../repository/subject.repository.interface';
import { subjectValidation, ETHIOPIAN_SUBJECTS, GRADE_SUBJECT_TEMPLATES, type SubjectKey, type GradeSubjectTemplateKey } from '../validation/subject.schema';
import type {
  Subject,
  SubjectWithStats,
  GradeWithSubjects,
  CreateSubjectDto,
  UpdateSubjectDto,
  LinkGradeSubjectDto,
  BatchLinkSubjectsDto,
  GradeSubjectsPageData,
  GradeCurriculumDetail,
} from '../types/subject.types';

export class SubjectService {
  constructor(private readonly repository: ISubjectRepository) {}

  // ====================== Subject CRUD ======================

  async createSubject(dto: CreateSubjectDto): Promise<Subject> {
    const validated = subjectValidation.createSubject.parse(dto);

    // Check for duplicate name
    const existing = await this.repository.getSubjectByName(validated.name);
    if (existing) {
      throw new Error(`Subject "${validated.name}" already exists`);
    }

    return this.repository.createSubject(validated);
  }

  async getAllSubjects(): Promise<Subject[]> {
    return this.repository.getAllSubjects();
  }

  async getActiveSubjects(): Promise<Subject[]> {
    return this.repository.getActiveSubjects();
  }

  async getSubjectsWithStats(): Promise<SubjectWithStats[]> {
    return this.repository.getSubjectsWithStats();
  }

  async updateSubject(dto: UpdateSubjectDto): Promise<Subject> {
    const validated = subjectValidation.updateSubject.parse(dto);

    const subject = await this.repository.getSubjectById(validated.subject_id);
    if (!subject) {
      throw new Error('Subject not found');
    }

    // Check for name conflict
    if (validated.name.toLowerCase() !== subject.name.toLowerCase()) {
      const existing = await this.repository.getSubjectByName(validated.name);
      if (existing && existing.id !== validated.subject_id) {
        throw new Error(`Subject "${validated.name}" already exists`);
      }
    }

    return this.repository.updateSubject(validated.subject_id, validated);
  }

  async toggleSubjectStatus(subjectId: string): Promise<Subject> {
    subjectValidation.toggleSubjectStatus.parse({ subject_id: subjectId });

    const subject = await this.repository.getSubjectById(subjectId);
    if (!subject) {
      throw new Error('Subject not found');
    }

    return this.repository.toggleSubjectStatus(subjectId);
  }

  // ====================== Grade-Subject Linking ======================

  async linkGradeSubject(dto: LinkGradeSubjectDto): Promise<GradeWithSubjects> {
    const validated = subjectValidation.linkGradeSubject.parse(dto);

    if (!validated.scheme_id) {
      const defaultScheme = await this.repository.getDefaultScheme();
      if (!defaultScheme) {
        throw new Error('No assessment scheme available. Please create one first.');
      }
      validated.scheme_id = defaultScheme.id;
    }

    await this.repository.linkGradeSubject(validated);

    const result = await this.repository.getGradeWithSubjects(validated.grade_id, validated.academic_year_id);
    if (!result) {
      throw new Error('Failed to fetch updated grade');
    }

    return result;
  }

  async unlinkGradeSubject(gradeId: string, subjectId: string, yearId: string): Promise<GradeWithSubjects> {
    subjectValidation.unlinkGradeSubject.parse({ grade_id: gradeId, subject_id: subjectId, academic_year_id: yearId });

    await this.repository.unlinkGradeSubject(gradeId, subjectId, yearId);

    const result = await this.repository.getGradeWithSubjects(gradeId, yearId);
    if (!result) {
      throw new Error('Failed to fetch updated grade');
    }

    return result;
  }

  async updateGradeSubjectScheme(
    gradeId: string,
    subjectId: string,
    newSchemeId: string,
    yearId: string,
    options?: { skipMarksCheck?: boolean }
  ): Promise<{ updated: boolean; warnings?: string[] }> {
    return this.repository.updateGradeSubjectScheme(gradeId, subjectId, newSchemeId, yearId, options);
  }

  async getGradeWithSubjects(gradeId: string, yearId: string): Promise<GradeWithSubjects | null> {
    return this.repository.getGradeWithSubjects(gradeId, yearId);
  }

  async getAvailableSubjectsForGrade(gradeId: string, yearId: string): Promise<Subject[]> {
    const allActiveSubjects = await this.repository.getActiveSubjects();
    const linkedSubjects = await this.repository.getSubjectsByGrade(gradeId, yearId);
    const linkedIds = new Set(linkedSubjects.map(s => s.id));

    return allActiveSubjects.filter(s => !linkedIds.has(s.id));
  }

  async getGradeSubjectsPageData(gradeId: string, yearId: string): Promise<GradeSubjectsPageData> {
    const [grade, assigned, available, schemes] = await Promise.all([
      this.repository.getGradeWithSubjects(gradeId, yearId), // Reusing to get grade metadata
      this.repository.getGradeCurriculumDetails(gradeId, yearId),
      this.repository.getAvailableSubjectsForGrade(gradeId, yearId),
      this.repository.getDefaultScheme().then(d => d ? [d] : []), // Or fetch all schemes
    ]);

    if (!grade) {
      throw new Error('Grade not found');
    }

    return {
      grade: {
        id: grade.id,
        level_name: grade.level_name,
        education_level: grade.education_level,
      },
      assigned,
      available,
      schemes: schemes as { id: string; name: string }[],
    };
  }

  async getGradeCurriculumDetails(gradeId: string, yearId: string): Promise<GradeCurriculumDetail[]> {
    return this.repository.getGradeCurriculumDetails(gradeId, yearId);
  }

  async updateGradeSubjectStreamType(
    gradeId: string,
    subjectId: string,
    yearId: string,
    streamType: any
  ): Promise<void> {
    return this.repository.updateGradeSubjectStreamType(gradeId, subjectId, yearId, streamType);
  }
}
