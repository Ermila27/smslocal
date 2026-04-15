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

type ActionResult<T = unknown> = {
  success: boolean;
  data?: T;
  message?: string;
  error?: AppErrorResult;
};

// ====================== READ ACTIONS ======================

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

// ====================== WRITE ACTIONS ======================

export async function createSubjectAction(dto: CreateSubjectDto): Promise<ActionResult> {
  try {
    const result = await service.createSubject(dto);
    return {
      success: true,
      data: result,
      message: `Subject "${result.name}" created successfully`,
    };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}

export async function createSubjectsFromTemplateAction(keys: SubjectKey[]): Promise<ActionResult> {
  try {
    const result = await service.createSubjectsFromTemplate(keys);
    
    let message = '';
    if (result.created.length > 0) {
      message += `Created ${result.created.length} subjects.`;
    }
    if (result.skipped.length > 0) {
      message += ` Skipped ${result.skipped.length} existing.`;
    }
    if (result.failed.length > 0) {
      message += ` Failed ${result.failed.length}.`;
    }

    return {
      success: true,
      data: result,
      message,
    };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}

export async function updateSubjectAction(dto: UpdateSubjectDto): Promise<ActionResult> {
  try {
    const result = await service.updateSubject(dto);
    return {
      success: true,
      data: result,
      message: `Subject updated to "${result.name}"`,
    };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}

export async function toggleSubjectStatusAction(subjectId: string): Promise<ActionResult> {
  try {
    const result = await service.toggleSubjectStatus(subjectId);
    const status = result.is_active ? 'activated' : 'deactivated';
    return {
      success: true,
      data: result,
      message: `Subject "${result.name}" has been ${status}`,
    };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}

// ====================== GRADE-SUBJECT LINKING ======================

export async function linkGradeSubjectAction(dto: LinkGradeSubjectDto): Promise<ActionResult> {
  try {
    const result = await service.linkGradeSubject(dto);
    return {
      success: true,
      data: result,
      message: `Subject linked to ${result.level_name}`,
    };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}

export async function unlinkGradeSubjectAction(gradeId: string, subjectId: string): Promise<ActionResult> {
  try {
    const result = await service.unlinkGradeSubject(gradeId, subjectId);
    return {
      success: true,
      data: result,
      message: `Subject unlinked successfully`,
    };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}

export async function linkGradeSubjectsFromTemplateAction(
  gradeId: string,
  templateKey: GradeSubjectTemplateKey
): Promise<ActionResult> {
  try {
    const result = await service.linkGradeSubjectsFromTemplate(gradeId, templateKey);
    return {
      success: true,
      data: result,
      message: `Linked ${result.created} subjects to ${result.grade.level_name}. ${result.skipped} were already linked.`,
    };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}
