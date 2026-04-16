// modules/academic/actions/academic.actions.ts
'use server';

import { createSupabaseServerClient } from '@/infrastructure/supabase/server';
import { AcademicService } from '../service/academic.service';
import { AcademicRepository } from '@/infrastructure/supabase/repositories/academic.repository';
import { academicValidation } from '../validation/academic.schema';
import { handleError, AppErrorResult } from '@/core/errors';
import type {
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
} from '../types/academic.types';

const repository = new AcademicRepository();
const service = new AcademicService(repository);

export type ActionResult<T = unknown> = {
  success: boolean;
  data?: T;
  message?: string;
  error?: AppErrorResult;
};

export type SeedLevel = 'kindergarten' | 'primary' | 'middle' | 'highschool' | 'kg-to-8' | 'all';

interface SeedResult {
  level: string;
  total_created: number;
  created: string[];
  skipped: string[];
  dry_run: boolean;
  total_grades?: number;
}

export async function getSeedPreviewAction(level: SeedLevel): Promise<ActionResult> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc('seed_grade_level', {
      p_level: level,
      p_dry_run: true,
    });

    if (error) throw new Error(error.message);

    return { success: true, data: data as unknown as SeedResult };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}

export async function seedGradeLevelAction(level: SeedLevel): Promise<ActionResult> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc('seed_grade_level', {
      p_level: level,
      p_dry_run: false,
    });

    if (error) throw new Error(error.message);

    const result = data as unknown as SeedResult;
    const totalCreated = result?.total_created ?? 0;
    const skipped = result?.skipped ?? [];
    const skippedCount = skipped.length;

    return {
      success: true,
      data: result,
      message: totalCreated > 0
        ? `Successfully created ${totalCreated} grade${totalCreated > 1 ? 's' : ''}${skippedCount > 0 ? `. ${skippedCount} skipped (already exist).` : '.'}`
        : skippedCount > 0
        ? `All ${skippedCount} grades already exist.`
        : 'No grades to create.',
    };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}


export async function getCurrentAcademicSetupAction(): Promise<ActionResult> {
  try {
    const currentYear = await service.getCurrentAcademicYear();
    const terms = currentYear 
      ? await service.getTermsByAcademicYear(currentYear.id) 
      : [];

    return {
      success: true,
      data: {
        currentYear,
        terms,
      },
    };
  } catch (error: unknown) {
    return { 
      success: false, 
      error: handleError(error) 
    };
  }
}

export async function getAllGradesAction(): Promise<ActionResult> {
  try {
    const grades = await service.getAllGrades();
    return { success: true, data: grades };
  } catch (error: unknown) {
    return { 
      success: false, 
      error: handleError(error) 
    };
  }
}

export async function getGradesWithStatsAction(): Promise<ActionResult> {
  try {
    const grades = await service.getGradesWithStats();
    return { success: true, data: grades };
  } catch (error: unknown) {
    return { 
      success: false, 
      error: handleError(error) 
    };
  }
}

export async function getSectionsByGradeAction(gradeId: string): Promise<ActionResult> {
  try {
    const sections = await service.getSectionsByGrade(gradeId);
    return { success: true, data: sections };
  } catch (error: unknown) {
    return { 
      success: false, 
      error: handleError(error) 
    };
  }
}


// ====================== WRITE ACTIONS ======================

export async function createAcademicYearAction(formData: CreateAcademicYearDto): Promise<ActionResult> {
  try {
    const validated = academicValidation.createAcademicYear.parse(formData);

    const result = await service.createAcademicYear(validated);

    return {
      success: true,
      data: result,
      message: `Academic year ${result.label} created successfully`,
    };
  } catch (error: unknown) {
    return {
      success: false,
      error: handleError(error),
    };
  }
}

export async function setCurrentAcademicYearAction(input: { year_id: string }): Promise<ActionResult> {
  try {
    const validated = academicValidation.setCurrentAcademicYear.parse(input);

    const result = await service.setCurrentAcademicYear(validated.year_id);

    return {
      success: true,
      data: result,
      message: `Academic year "${result.newYear.label}" is now the current year.${
        result.previousYear
          ? ` Previous year "${result.previousYear.label}" has been deactivated.`
          : ''
      }`,
    };
  } catch (error: unknown) {
    return {
      success: false,
      error: handleError(error),
    };
  }
}

// ====================== READ ACTIONS ======================

export async function getAllAcademicYearsAction(): Promise<ActionResult> {
  try {
    const data = await service.getAllAcademicYears();

    return {
      success: true,
      data,
    };
  } catch (error: unknown) {
    return {
      success: false,
      error: handleError(error),
    };
  }
}

export async function getTermsByAcademicYearAction(academicYearId: string): Promise<ActionResult> {
  try {
    const data = await service.getTermsByAcademicYear(academicYearId);

    return {
      success: true,
      data,
    };
  } catch (error: unknown) {
    return {
      success: false,
      error: handleError(error),
    };
  }
}

// ====================== GRADE ACTIONS ======================

export async function createGradeAction(dto: CreateGradeDto): Promise<ActionResult> {
  try {
    academicValidation.createGrade.parse(dto);
    const result = await service.createGrade(dto);

    return {
      success: true,
      data: result,
      message: `Grade "${result.level_name}" created successfully`,
    };
  } catch (error: unknown) {
    return {
      success: false,
      error: handleError(error),
    };
  }
}

export async function updateGradeAction(dto: UpdateGradeDto): Promise<ActionResult> {
  try {
    const result = await service.updateGrade(dto);

    return {
      success: true,
      data: result,
      message: `Grade renamed to "${result.level_name}"`,
    };
  } catch (error: unknown) {
    return {
      success: false,
      error: handleError(error),
    };
  }
}

export async function toggleGradeStatusAction(dto: ToggleGradeStatusDto): Promise<ActionResult> {
  try {
    const result = await service.toggleGradeStatus(dto);
    const newStatus = result.grade.is_active ? 'activated' : 'deactivated';

    return {
      success: true,
      data: result,
      message: `Grade "${result.grade.level_name}" has been ${newStatus}`,
    };
  } catch (error: unknown) {
    return {
      success: false,
      error: handleError(error),
    };
  }
}

// ====================== SECTION & TERM ACTIONS ======================

export async function createSectionAction(dto: CreateSectionDto): Promise<ActionResult> {
  try {
    academicValidation.createSection.parse(dto);
    const result = await service.createSection(dto);

    return {
      success: true,
      data: result,
      message: `Section "${result.label}" created successfully`,
    };
  } catch (error: unknown) {
    return {
      success: false,
      error: handleError(error),
    };
  }
}

export async function createTermAction(dto: CreateTermDto): Promise<ActionResult> {
  try {
    academicValidation.createTerm.parse(dto);
    const result = await service.createTerm(dto);

    return {
      success: true,
      data: result,
      message: `Term ${result.term_number} created successfully`,
    };
  } catch (error: unknown) {
    return {
      success: false,
      error: handleError(error),
    };
  }
}

export async function updateTermStatusAction(dto: UpdateTermStatusDto): Promise<ActionResult> {
  try {
    academicValidation.updateTermStatus.parse(dto);
    const result = await service.updateTermStatus(dto.term_id, dto.status);

    return {
      success: true,
      data: result,
      message: `Term status updated to ${dto.status}`,
    };
  } catch (error: unknown) {
    return {
      success: false,
      error: handleError(error),
    };
  }
}

// ====================== SUBJECT ACTIONS ======================

export async function getAllSubjectsAction(): Promise<ActionResult> {
  try {
    const subjects = await service.getSubjectsWithStats();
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

export async function createSubjectAction(dto: CreateSubjectDto): Promise<ActionResult> {
  try {
    academicValidation.createSubject.parse(dto);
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

export async function updateSubjectAction(dto: UpdateSubjectDto): Promise<ActionResult> {
  try {
    academicValidation.updateSubject.parse(dto);
    const result = await service.updateSubject(dto);

    return {
      success: true,
      data: result,
      message: `Subject "${result.name}" updated successfully`,
    };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}

export async function toggleSubjectStatusAction(subjectId: string): Promise<ActionResult> {
  try {
    const result = await service.toggleSubjectStatus(subjectId);

    return {
      success: true,
      data: result,
      message: `Subject "${result.name}" is now ${result.is_active ? 'active' : 'inactive'}`,
    };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}

// ====================== GRADE SUBJECT ASSIGNMENT ACTIONS ======================

export async function getSubjectsForGradeAction(gradeId: string, streamType?: 'natural' | 'social' | null): Promise<ActionResult> {
  try {
    const subjects = await service.getSubjectsForGrade(gradeId, streamType);
    return { success: true, data: subjects };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}

export async function getGradeSubjectAssignmentsAction(gradeId: string): Promise<ActionResult> {
  try {
    const assignments = await service.getGradeSubjectWithDetails(gradeId);
    return { success: true, data: assignments };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}

export async function getGradeSubjectsByGradesAction(gradeIds: string[]): Promise<ActionResult> {
  try {
    const assignments = await service.getGradeSubjectsWithDetailsByGrades(gradeIds);
    return { success: true, data: assignments };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}

export async function assignSubjectsToGradeAction(dto: AssignSubjectsToGradeDto): Promise<ActionResult> {
  try {
    academicValidation.assignSubjectsToGrade.parse(dto);
    const result = await service.assignSubjectsToGrade(dto);

    return {
      success: true,
      data: result,
      message: `${result.length} subject(s) assigned to grade`,
    };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}

export async function removeGradeSubjectAction(assignmentId: string): Promise<ActionResult> {
  try {
    await service.removeGradeSubject(assignmentId);
    return { success: true, message: 'Subject removed from grade' };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}

export async function getAssessmentSchemesAction(): Promise<ActionResult> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('assessment_schemes')
      .select('id, name')
      .eq('is_active', true)
      .order('name');

    if (error) throw new Error(error.message);
    return { success: true, data: data ?? [] };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}