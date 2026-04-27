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
} from '../types';

const repository = new AcademicRepository();
const service = new AcademicService(repository);

export type ActionResult<T = unknown> = {
  success: boolean;
  data?: T;
  message?: string;
  error?: AppErrorResult;
};

export type SeedLevel = 'kindergarten' | 'primary' | 'middle' | 'highschool' | 'kg-to-8' | 'all';

// Subject and Grade Subject actions are in subject.actions.ts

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
    const { data, error } = await supabase.rpc('seed_grade_level' as any, {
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
    const { data, error } = await supabase.rpc('seed_grade_level' as any, {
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

export async function getGradeAction(gradeId: string): Promise<ActionResult> {
  try {
    const grade = await service.getGradeById(gradeId);
    if (!grade) {
      return { success: false, error: { code: 'NOT_FOUND', message: 'Grade not found' } };
    }
    return { success: true, data: grade };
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

export async function activateAcademicYearAction(input: { year_id: string }): Promise<ActionResult> {
  try {
    const validated = academicValidation.setCurrentAcademicYear.parse(input);

    const result = await service.activateAcademicYear(validated.year_id);

    return {
      success: true,
      data: result.activated,
      message: `Academic year "${result.activated.label}" is now active`,
    };
  } catch (error: unknown) {
    return {
      success: false,
      error: handleError(error),
    };
  }
}

export async function transitionAcademicYearStatusAction(input: {
  year_id: string;
  new_status: 'PLANNING' | 'REGISTRATION' | 'ACTIVE' | 'FINALIZED' | 'ARCHIVED';
}): Promise<ActionResult> {
  try {
    academicValidation.transitionAcademicYearStatus.parse(input);
    const result = await service.transitionAcademicYearStatus(input.year_id, input.new_status);

    return {
      success: true,
      data: result,
      message: `Academic year transitioned to ${input.new_status}`,
    };
  } catch (error: unknown) {
    return {
      success: false,
      error: handleError(error),
    };
  }
}

// ====================== STATE-DRIVEN ACTIONS ======================

/**
 * NEW RETURN TYPE:
 * {
 *   workingYear: { id, label, status, is_current } | null,
 *   activeYear: { id, label } | null,
 *   allYears: [...],
 *   stats: { termsCount, gradesCount, subjectsCount, schemesCount, mappingsCount },
 *   flags: { hasTerms, hasGrades, hasSubjects, hasSchemes, hasMappings, canOpenRegistration, canActivate },
 *   missing: string[]
 * }
 */
export async function getAcademicSetupStatusAction(selectedYearId?: string): Promise<ActionResult> {
  try {
    const supabase = await createSupabaseServerClient();
    
    const { data: allYearsData } = await supabase
      .from('academic_years')
      .select('id, label, status, is_current')
      .order('created_at', { ascending: false });

    const allYears = allYearsData ?? [];
    
    // 1. activeYear: the globally live year (status = ACTIVE)
    const activeYear = allYears.find(y => y.status === 'ACTIVE') ?? null;

    // 2. workingYear: selected OR is_current OR REGISTRATION OR PLANNING OR any year
    const workingYear = selectedYearId
      ? allYears.find(y => y.id === selectedYearId) ?? null
      : allYears.find(y => y.is_current) ?? 
        allYears.find(y => y.status === 'REGISTRATION') ?? 
        allYears.find(y => y.status === 'PLANNING') ??
        allYears.find(y => y.status === 'ACTIVE') ??  // fallback to ACTIVE
        null;  // last resort: any year
    
    if (!workingYear) {
      return { 
        success: true,
        data: {
          workingYear: null,
          activeYear: activeYear ? { id: activeYear.id, label: activeYear.label } : null,
          allYears: allYears.map(y => ({ id: y.id, label: y.label, status: y.status, is_current: y.is_current })),
          stats: { termsCount: 0, gradesCount: 0, subjectsCount: 0, schemesCount: 0, mappingsCount: 0 },
          flags: { hasTerms: false, hasGrades: false, hasSubjects: false, hasSchemes: false, hasMappings: false, canOpenRegistration: false, canActivate: false },
          missing: ['academic_year'],
        },
      };
    }
    
    const yearId = workingYear.id;
    
    const [termsResult, gradesResult, subjectsResult, schemesResult, mappingsResult] = await Promise.all([
      supabase.from('terms').select('id', { count: 'exact', head: true }).eq('academic_year_id', yearId),
      supabase.from('grades').select('id', { count: 'exact', head: true }),
      supabase.from('subjects').select('id', { count: 'exact', head: true }),
      supabase.from('assessment_schemes').select('id', { count: 'exact', head: true }),
      supabase.from('grade_subject_schemes').select('id', { count: 'exact', head: true }),
    ]);
    
    const termsCount = termsResult.count ?? 0;
    const gradesCount = gradesResult.count ?? 0;
    const subjectsCount = subjectsResult.count ?? 0;
    const schemesCount = schemesResult.count ?? 0;
    const mappingsCount = mappingsResult.count ?? 0;
    
    const hasTerms = termsCount >= 1;
    const hasGrades = gradesCount >= 1;
    const hasSubjects = subjectsCount >= 1;
    const hasSchemes = schemesCount >= 1;
    const hasMappings = mappingsCount >= 1;
    
    // canOpenRegistration: PLANNING + hasTerms + hasGrades
    const canOpenRegistration = workingYear.status === 'PLANNING' && hasTerms && hasGrades;
    // canActivate: REGISTRATION + foundation complete
    const canActivate = workingYear.status === 'REGISTRATION' && hasGrades && hasSubjects && hasSchemes && hasMappings;
    
    const missing: string[] = [];
    if (!hasTerms) missing.push('terms');
    if (!hasGrades) missing.push('grades');
    if (!hasSubjects) missing.push('subjects');
    if (!hasSchemes) missing.push('assessment_schemes');
    if (!hasMappings) missing.push('assessment_mapping');
    
    return {
      success: true,
      data: {
        workingYear: { id: workingYear.id, label: workingYear.label, status: workingYear.status, is_current: workingYear.is_current },
        activeYear: activeYear ? { id: activeYear.id, label: activeYear.label } : null,
        allYears: allYears.map(y => ({ id: y.id, label: y.label, status: y.status, is_current: y.is_current })),
        stats: { termsCount, gradesCount, subjectsCount, schemesCount, mappingsCount },
        flags: { hasTerms, hasGrades, hasSubjects, hasSchemes, hasMappings, canOpenRegistration, canActivate },
        missing,
      },
};
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}

/**
 * Year-context-aware version: loads setup status for a specific year.
 * Used by YearContextSwitcher when admin selects a different year to inspect.
 */
export async function getSetupStatusForYearAction(yearId: string): Promise<ActionResult> {
  try {
    const supabase = await createSupabaseServerClient();

    // Get the specific year
    const { data: yearData, error: yearError } = await supabase
      .from('academic_years')
      .select('id, label, status, is_current')
      .eq('id', yearId)
      .single();

    if (yearError || !yearData) {
      return { success: false, error: { code: 'NOT_FOUND', message: 'Academic year not found' } };
    }

    // Get all years to find active year
    const { data: allYearsData } = await supabase
      .from('academic_years')
      .select('id, label, status, is_current')
      .order('created_at', { ascending: false });

    const allYears = allYearsData ?? [];
    const activeYear = allYears.find(y => y.status === 'ACTIVE') ?? null;

    const [termsResult, gradesResult, subjectsResult, schemesResult, mappingsResult] = await Promise.all([
      supabase.from('terms').select('id', { count: 'exact', head: true }).eq('academic_year_id', yearId),
      supabase.from('grades').select('id', { count: 'exact', head: true }),
      supabase.from('subjects').select('id', { count: 'exact', head: true }),
      supabase.from('assessment_schemes').select('id', { count: 'exact', head: true }),
      supabase.from('grade_subject_schemes').select('id', { count: 'exact', head: true }),
    ]);

    const termsCount = termsResult.count ?? 0;
    const gradesCount = gradesResult.count ?? 0;
    const subjectsCount = subjectsResult.count ?? 0;
    const schemesCount = schemesResult.count ?? 0;
    const mappingsCount = mappingsResult.count ?? 0;

    const hasTerms = termsCount >= 1;
    const hasGrades = gradesCount >= 1;
    const hasSubjects = subjectsCount >= 1;
    const hasSchemes = schemesCount >= 1;
    const hasMappings = mappingsCount >= 1;

    const canOpenRegistration = yearData.status === 'PLANNING' && hasTerms && hasGrades;
    const canActivate = yearData.status === 'REGISTRATION' && hasGrades && hasSubjects && hasSchemes && hasMappings;

    const missing: string[] = [];
    if (!hasTerms) missing.push('terms');
    if (!hasGrades) missing.push('grades');
    if (!hasSubjects) missing.push('subjects');
    if (!hasSchemes) missing.push('assessment_schemes');
    if (!hasMappings) missing.push('assessment_mapping');

    return {
      success: true,
      data: {
        workingYear: { id: yearData.id, label: yearData.label, status: yearData.status, is_current: yearData.is_current },
        activeYear: activeYear ? { id: activeYear.id, label: activeYear.label } : null,
        allYears: allYears.map(y => ({ id: y.id, label: y.label, status: y.status, is_current: y.is_current })),
        stats: { termsCount, gradesCount, subjectsCount, schemesCount, mappingsCount },
        flags: { hasTerms, hasGrades, hasSubjects, hasSchemes, hasMappings, canOpenRegistration, canActivate },
        missing,
      },
    };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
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

export async function getAllTermsAction(): Promise<ActionResult> {
  try {
    const data = await service.getAllTerms();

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
    const grade = await service.toggleGradeStatus(dto);

    return {
      success: true,
      data: grade,
      message: `Grade status toggled`,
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
// Subject and Grade Subject actions are in subject.actions.ts
// They use SubjectService, not AcademicService
// See re-exports in index.ts

// ====================== ASSESSMENT SCHEMES ======================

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

// ====================== SUBJECT & GRADE SUBJECT STUBS ======================
// Re-export from subject.actions for compatibility

// Subject actions are in subject.actions.ts
// Import from '@/modules/academic/actions' or '@/modules/academic/actions/subject.actions'