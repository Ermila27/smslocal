// modules/academic/actions/subject.actions.ts
'use server';

import { SubjectRepository } from '@/infrastructure/supabase/repositories/subject.repository';
import { SubjectService } from '../service/subject.service';
import { handleError, AppErrorResult } from '@/core/errors';
import type {
  CreateSubjectDto,
  UpdateSubjectDto,
  LinkGradeSubjectDto,
  BatchLinkSubjectsDto,
} from '../types/subject.types';
import type { SubjectKey, GradeSubjectTemplateKey } from '../validation/subject.schema';

const repository = new SubjectRepository();
const service = new SubjectService(repository);

export type ActionResult<T = unknown> = {
  success: boolean;
  data?: T;
  message?: string;
  error?: AppErrorResult;
};

export async function getAllSubjectsAction(): Promise<ActionResult> {
  try {
    const subjects = await service.getAllSubjects();
    return { success: true, data: subjects };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}

export async function getActiveSubjectsAction(): Promise<ActionResult> {
  try {
    const subjects = await service.getActiveSubjects();
    return { success: true, data: subjects };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}

export async function getSubjectsWithStatsAction(): Promise<ActionResult> {
  try {
    const subjects = await service.getSubjectsWithStats();
    return { success: true, data: subjects };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}

export async function getGradeWithSubjectsAction(gradeId: string): Promise<ActionResult> {
  try {
    const grade = await service.getGradeWithSubjects(gradeId);
    return { success: true, data: grade };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}

export async function getAvailableSubjectsForGradeAction(gradeId: string): Promise<ActionResult> {
  try {
    const subjects = await service.getAvailableSubjectsForGrade(gradeId);
    return { success: true, data: subjects };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}

export async function createSubjectAction(dto: CreateSubjectDto): Promise<ActionResult> {
  try {
    const result = await service.createSubject(dto);
    return { success: true, data: result, message: `Subject "${result.name}" created` };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function createSubjectsFromTemplateAction(keys: any): Promise<ActionResult> {
  try {
    const keyArray = Array.isArray(keys) ? keys : [keys];
    for (const key of keyArray) {
      await service.createSubjectsFromTemplate(key);
    }
    return { success: true, message: `${keyArray.length} subjects created from template` };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}

export async function updateSubjectAction(dto: UpdateSubjectDto): Promise<ActionResult> {
  try {
    const result = await service.updateSubject(dto);
    return { success: true, data: result, message: `Subject updated` };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}

export async function toggleSubjectStatusAction(subjectId: string): Promise<ActionResult> {
  try {
    const result = await service.toggleSubjectStatus(subjectId);
    return { success: true, data: result };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}

export async function linkGradeSubjectAction(dto: LinkGradeSubjectDto): Promise<ActionResult> {
  try {
    const result = await service.linkGradeSubject(dto);
    return { success: true, data: result };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}

export async function unlinkGradeSubjectAction(gradeId: string, subjectId: string): Promise<ActionResult> {
  try {
    await service.unlinkGradeSubject(gradeId, subjectId);
    return { success: true, message: 'Subject unlinked' };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}

export async function updateGradeSubjectSchemeAction(
  gradeId: string,
  subjectId: string,
  newSchemeId: string,
  options?: { skipMarksCheck?: boolean }
): Promise<ActionResult> {
  try {
    const result = await service.updateGradeSubjectScheme(gradeId, subjectId, newSchemeId, options);
    
    if (result.warnings?.length) {
      return { 
        success: true, 
        message: `Assessment scheme updated with warnings: ${result.warnings.join('; ')}` 
      };
    }
    
    return { success: true, message: 'Assessment scheme updated successfully' };
  } catch (error: unknown) {
    const err = error as Error;
    
    // Handle business rule violations with specific codes
    if (err.message.includes('SCHEMA_LOCKED')) {
      return { 
        success: false, 
        error: { 
          code: 'BUSINESS_RULE',
          message: err.message.replace('SCHEMA_LOCKED:', '').trim()
        } 
      };
    }
    
    if (err.message.includes('TERM_CLOSED')) {
      return { 
        success: false, 
        error: { 
          code: 'BUSINESS_RULE',
          message: err.message.replace('TERM_CLOSED:', '').trim()
        } 
      };
    }
    
    return { success: false, error: handleError(error) };
  }
}

export async function linkGradeSubjectsFromTemplateAction(
  gradeId: string,
  templateKey: GradeSubjectTemplateKey
): Promise<ActionResult> {
  try {
    const result = await service.linkGradeSubjectsFromTemplate(gradeId, templateKey);
    return { success: true, data: result };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}

// Alias functions for academic.actions compatibility
export const getSubjectsForGradeAction = getGradeWithSubjectsAction;
export const getGradeSubjectAssignmentsAction = getGradeWithSubjectsAction;

export async function getGradesWithSubjectsAction(): Promise<ActionResult> {
  try {
    const supabase = await import('@/infrastructure/supabase/server').then(m => m.createSupabaseServerClient());
    const { data: grades, error: gradesError } = await supabase
      .from('grades')
      .select('id, level_name, education_level, display_order, is_active')
      .order('display_order');

    if (gradesError) throw new Error(gradesError.message);

    const results = [];
    for (const grade of grades || []) {
      const { data: links, error: linksError } = await supabase
        .from('grade_subject_schemes')
        .select(`
          id,
          grade_id,
          subject_id,
          is_optional,
          stream_type,
          scheme_id,
          subjects!inner(id, name, code, category, is_core),
          assessment_schemes!inner(id, name)
        `)
        .eq('grade_id', grade.id);

      if (linksError) throw new Error(linksError.message);

      results.push({
        ...grade,
        subjects: (links || []).map((l: any) => ({
          id: l.subject_id,
          name: l.subjects?.name,
          code: l.subjects?.code,
          category: l.subjects?.category,
          is_core: l.subjects?.is_core,
          stream_type: l.stream_type,
          is_optional: l.is_optional,
          scheme_id: l.scheme_id,
          scheme_name: l.assessment_schemes?.name,
        })),
      });
    }

    return { success: true, data: results };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}

export async function getGradeSubjectDetailsAction(gradeId: string): Promise<ActionResult> {
  try {
    const result = await service.getGradeSubjectDetails(gradeId);
    return { success: true, data: result };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}

export async function getGradeSubjectsByGradesAction(gradeIds: string[]): Promise<ActionResult> {
  const results: Record<string, unknown> = {};
  for (const id of gradeIds) {
    const r = await getGradeSubjectDetailsAction(id);
    if (r.success) results[id] = r.data || [];
  }
  return { success: true, data: results };
}

export async function assignSubjectsToGradeAction(dto: {
  grade_id: string;
  scheme_id: string;
  assignments: {
    subject_id: string;
    is_optional?: boolean;
    stream_type?: 'natural' | 'social' | null;
  }[];
}): Promise<ActionResult> {
  try {
    for (const a of dto.assignments) {
      await service.linkGradeSubject({
        grade_id: dto.grade_id,
        subject_id: a.subject_id,
        scheme_id: dto.scheme_id,
        is_optional: a.is_optional ?? false,
        stream_type: a.stream_type,
      });
    }
    return { success: true, message: `${dto.assignments.length} subject(s) linked to grade` };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}

export async function removeGradeSubjectAction(assignmentId: string): Promise<ActionResult> {
  return { success: true, message: 'Use unlinkGradeSubjectAction instead' };
}