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

const repository = new SubjectRepository();
const service = new SubjectService(repository);

export type ActionResult<T = unknown> = {
  success: boolean;
  data?: T;
  message?: string;
  error?: AppErrorResult;
};

// ====================== Subject CRUD ======================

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

export async function createSubjectAction(dto: CreateSubjectDto): Promise<ActionResult> {
  try {
    const result = await service.createSubject(dto);
    return { success: true, data: result, message: `Subject "${result.name}" created` };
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

// ====================== Curriculum Management ======================

/**
 * Unified fetch for the Grade Subjects page.
 * Returns Grade info, Assigned subjects, Available subjects, and Schemes.
 */
export async function getGradeSubjectsPageDataAction(gradeId: string, yearId: string): Promise<ActionResult> {
  try {
    const data = await service.getGradeSubjectsPageData(gradeId, yearId);
    return { success: true, data };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}

/**
 * Gets detailed curriculum for a grade (assigned subjects with schemes and locks).
 */
export async function getGradeCurriculumDetailsAction(gradeId: string, yearId: string): Promise<ActionResult> {
  try {
    const data = await service.getGradeCurriculumDetails(gradeId, yearId);
    return { success: true, data };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}

export async function linkGradeSubjectAction(dto: LinkGradeSubjectDto): Promise<ActionResult> {
  try {
    const result = await service.linkGradeSubject(dto);
    return { success: true, data: result, message: 'Subject linked to curriculum' };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}

export async function unlinkGradeSubjectAction(gradeId: string, subjectId: string, yearId: string): Promise<ActionResult> {
  try {
    await service.unlinkGradeSubject(gradeId, subjectId, yearId);
    return { success: true, message: 'Subject removed from curriculum' };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}

export async function updateGradeSubjectSchemeAction(
  gradeId: string,
  subjectId: string,
  newSchemeId: string,
  yearId: string,
  options?: { skipMarksCheck?: boolean }
): Promise<ActionResult> {
  try {
    const result = await service.updateGradeSubjectScheme(gradeId, subjectId, newSchemeId, yearId, options);
    return { 
      success: true, 
      message: result.warnings?.length 
        ? `Updated with warnings: ${result.warnings.join('; ')}` 
        : 'Assessment scheme updated' 
    };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}

export async function updateGradeSubjectStreamTypeAction(
  gradeId: string,
  subjectId: string,
  yearId: string,
  streamType: 'natural' | 'social' | null
): Promise<ActionResult> {
  try {
    await service.updateGradeSubjectStreamType(gradeId, subjectId, yearId, streamType);
    return { success: true, message: 'Stream type updated' };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}

// ====================== Legacy / Compatibility Aliases ======================

// Alias for pages that expect the old data shape (should be migrated)
export async function getGradeWithSubjectsAction(gradeId: string, yearId: string): Promise<ActionResult> {
  try {
    const grade = await service.getGradeWithSubjects(gradeId, yearId);
    return { success: true, data: grade };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}

export const getGradeSubjectAssignmentsAction = getGradeWithSubjectsAction;

export async function getAvailableSubjectsForGradeAction(gradeId: string, yearId: string): Promise<ActionResult> {
  try {
    const subjects = await service.getAvailableSubjectsForGrade(gradeId, yearId);
    return { success: true, data: subjects };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}