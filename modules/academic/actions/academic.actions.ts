// modules/academic/actions/academic.actions.ts
'use server';

import { createSupabaseServerClient } from '@/infrastructure/supabase/server';
import { AcademicService } from '../service/academic.service';
import { AcademicRepository } from '@/infrastructure/supabase/repositories/academic.repository';
import { academicValidation } from '../validation/academic.schema';
import { handleError, AppErrorResult } from '@/core/errors';
import type { AcademicYear } from '../types/academic.types';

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

export type ActionResult<T = unknown> =
  | { success: true; data: T; message?: string; error?: never }
  | { success: false; data?: never; message?: string; error: AppErrorResult };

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

export async function getAllAcademicYearsAction(): Promise<ActionResult<AcademicYear[]>> {
  try {
    const supabase = await createSupabaseServerClient();
    
    const { data, error } = await supabase
      .from('academic_years')
      .select('id, label, status, is_current')
      .order('created_at', { ascending: false });

    if (error) {
      return { success: false, error: handleError(error) };
    }

    const years: AcademicYear[] = (data ?? []).map(y => ({
      id: y.id,
      label: y.label,
      status: y.status as AcademicYear['status'],
      is_current: y.is_current ?? false,
    }));

    return { success: true, data: years };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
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

export async function getGradesWithStatsAction(yearId?: string): Promise<ActionResult> {
  try {
    const grades = await service.getGradesWithStats(yearId);
    return { success: true, data: grades };
  } catch (error: unknown) {
    return { 
      success: false, 
      error: handleError(error) 
    };
  }
}

export async function getSectionsByGradeAction(gradeId: string, yearId?: string): Promise<ActionResult> {
  try {
    const sections = await service.getSectionsByGrade(gradeId, yearId);
    return { success: true, data: sections };
  } catch (error: unknown) {
    return { 
      success: false, 
      error: handleError(error) 
    };
  }
}

export async function getSectionAction(sectionId: string): Promise<ActionResult> {
  try {
    const section = await service.getSectionById(sectionId);
    if (!section) return { success: false, error: { code: 'NOT_FOUND', message: 'Section not found' } };
    return { success: true, data: section };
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
// modules/academic/actions/getAcademicSetupStatusAction.ts


export type AcademicSetupData = {
  system: { allYears: AcademicYear[] };
  currentYear: AcademicYear | null;
  workingYear: AcademicYear | null;
  global: { gradesCount: number; subjectsCount: number; schemesCount: number ; mappingsCount: number;};
  year: { termsCount: number; sectionsCount: number; mappingsCount: number };
};

export async function getAcademicSetupStatusAction(
  selectedYearId?: string
): Promise<ActionResult<AcademicSetupData>> {
  try {
    const supabase = await createSupabaseServerClient();

    // =========================
    // 1. LOAD YEARS
    // =========================
    const { data: yearsData, error } = await supabase
      .from('academic_years')
      .select('id, label, status, is_current')
      .order('created_at', { ascending: false });

    if (error) {
      return { success: false, error: handleError(error) };
    }

    const VALID = ['PLANNING','REGISTRATION','ACTIVE','FINALIZED','ARCHIVED'] as const;

    const allYears: AcademicYear[] = (yearsData ?? []).map(y => ({
      id: y.id,
      label: y.label ?? '',
      status: (VALID.includes(y.status as any) ? y.status : 'PLANNING') as AcademicYear['status'],
      is_current: y.is_current ?? false,
    }));

    // =========================
    // 2. SINGLE SOURCE OF TRUTH
    // =========================

    // DB guarantees only one exists
    const currentYear = allYears.find(y => y.is_current) ?? null;

    // =========================
    // 3. VALIDATE SELECTION
    // =========================

    let selectedYear: AcademicYear | null = null;

    if (selectedYearId) {
      selectedYear = allYears.find(y => y.id === selectedYearId) ?? null;

      if (!selectedYear) {
        return {
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Selected academic year not found',
          },
        };
      }
    }

    // =========================
    // 4. GLOBAL COUNTS (REAL GLOBAL)
    // =========================

    const [grades, subjects, schemes] = await Promise.all([
      supabase.from('grades').select('id', { count: 'exact', head: true }),
      supabase.from('subjects').select('id', { count: 'exact', head: true }),
      supabase.from('assessment_schemes').select('id', { count: 'exact', head: true }),
    ]);

    const global = {
      gradesCount: grades.count ?? 0,
      subjectsCount: subjects.count ?? 0,
      schemesCount: schemes.count ?? 0,
      mappingsCount: 0, // filled only if year selected
    };

    // =========================
    // 5. YEAR DATA (ONLY IF SELECTED)
    // =========================

    let year = {
      termsCount: 0,
      sectionsCount: 0,
      mappingsCount: 0,
    };

    if (selectedYear) {
      const yearId = selectedYear.id;

      const [terms, sections, mappings] = await Promise.all([
        supabase
          .from('terms')
          .select('id', { count: 'exact', head: true })
          .eq('academic_year_id', yearId),

        supabase
          .from('sections')
          .select('id', { count: 'exact', head: true })
          .eq('academic_year_id', yearId)
          .eq('is_active', true),

        supabase
          .from('grade_subject_schemes')
          .select('id', { count: 'exact', head: true })
          .eq('academic_year_id', yearId),
      ]);

      year = {
        termsCount: terms.count ?? 0,
        sectionsCount: sections.count ?? 0,
        mappingsCount: mappings.count ?? 0,
      };

      global.mappingsCount = mappings.count ?? 0;
    }

    // =========================
    // 6. RETURN
    // =========================

    return {
      success: true,
      data: {
        system: { allYears },

        currentYear, // ✅ ONLY truth
        workingYear: selectedYear, // ✅ ONLY user intent

        global,
        year,
      },
    };

  } catch (error) {
    return {
      success: false,
      error: handleError(error),
    };
  }
}

// ====================== READ ACTIONS ======================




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

export async function bulkCreateSectionsAction(input: { gradeId: string, yearId: string, count: number }): Promise<ActionResult> {
  try {
    const result = await service.bulkCreateSections(input.gradeId, input.yearId, input.count);

    return {
      success: true,
      data: result,
      message: `Successfully generated ${input.count} sections`,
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

export async function bulkCreateTermsAction(input: { yearId: string, count: number }): Promise<ActionResult> {
  try {
    const result = await service.bulkCreateTerms(input.yearId, input.count);

    return {
      success: true,
      data: result,
      message: `Successfully initialized ${input.count} terms`,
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
// See assessment.actions.ts for full assessment management

// ====================== COMPATIBILITY RE-EXPORTS ======================
// These are used by pages that import directly from this file.
// Prefer importing from '@/modules/academic/actions' (the barrel index).

// export  {
//   getGradeSubjectAssignmentsAction,
// } from './subject.actions';