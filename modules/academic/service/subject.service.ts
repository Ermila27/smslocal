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

  async createSubjectsFromTemplate(keys: SubjectKey[]): Promise<{
    created: Subject[];
    skipped: string[];
    failed: { key: string; error: string }[];
  }> {
    const result = {
      created: [] as Subject[],
      skipped: [] as string[],
      failed: [] as { key: string; error: string }[],
    };

    for (const key of keys) {
      const template = ETHIOPIAN_SUBJECTS[key];
      if (!template) {
        result.failed.push({ key, error: 'Unknown subject template' });
        continue;
      }

      try {
        const existing = await this.repository.getSubjectByName(template.name);
        if (existing) {
          result.skipped.push(template.name);
          continue;
        }

        const subject = await this.repository.createSubject({
          name: template.name,
          code: template.code,
          category: template.category,
          is_core: template.is_core,
        });
        result.created.push(subject);
      } catch (error) {
        result.failed.push({
          key,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    return result;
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
    subjectValidation.linkGradeSubject.parse(dto);

    // Check if already linked
    const existing = await this.repository.getGradeSubjectScheme(dto.grade_id, dto.subject_id);
    if (existing) {
      throw new Error('This subject is already linked to this grade');
    }

    await this.repository.linkGradeSubject(dto);

    const result = await this.repository.getGradeWithSubjects(dto.grade_id);
    if (!result) {
      throw new Error('Failed to fetch updated grade');
    }

    return result;
  }

  async unlinkGradeSubject(gradeId: string, subjectId: string): Promise<GradeWithSubjects> {
    subjectValidation.unlinkGradeSubject.parse({ grade_id: gradeId, subject_id: subjectId });

    await this.repository.unlinkGradeSubject(gradeId, subjectId);

    const result = await this.repository.getGradeWithSubjects(gradeId);
    if (!result) {
      throw new Error('Failed to fetch updated grade');
    }

    return result;
  }

  /**
   * Batch link subjects to a grade using a template
   */
  async linkGradeSubjectsFromTemplate(
    gradeId: string,
    templateKey: GradeSubjectTemplateKey
  ): Promise<{
    grade: GradeWithSubjects;
    created: number;
    skipped: number;
  }> {
    const template = GRADE_SUBJECT_TEMPLATES[templateKey];
    if (!template) {
      throw new Error('Invalid template');
    }

    // First, ensure all subjects exist in the database
    const subjectIds: string[] = [];
    for (const key of template.subjects) {
      const subjectTemplate = ETHIOPIAN_SUBJECTS[key as SubjectKey];
      if (!subjectTemplate) continue;

      let subject = await this.repository.getSubjectByName(subjectTemplate.name);
      if (!subject) {
        // Create the subject
        subject = await this.repository.createSubject({
          name: subjectTemplate.name,
          code: subjectTemplate.code,
          category: subjectTemplate.category,
          is_core: subjectTemplate.is_core,
        });
      }
      subjectIds.push(subject.id);
    }

    // Now link subjects to grade
    const linkResult = await this.repository.batchLinkSubjects(gradeId, subjectIds);

    const grade = await this.repository.getGradeWithSubjects(gradeId);
    if (!grade) {
      throw new Error('Failed to fetch grade');
    }

    return {
      grade,
      created: linkResult.created,
      skipped: linkResult.skipped,
    };
  }

  async getGradeWithSubjects(gradeId: string): Promise<GradeWithSubjects | null> {
    return this.repository.getGradeWithSubjects(gradeId);
  }

  async getAvailableSubjectsForGrade(gradeId: string): Promise<Subject[]> {
    const allActiveSubjects = await this.repository.getActiveSubjects();
    const linkedSubjects = await this.repository.getSubjectsByGrade(gradeId);
    const linkedIds = new Set(linkedSubjects.map(s => s.id));

    return allActiveSubjects.filter(s => !linkedIds.has(s.id));
  }
}
