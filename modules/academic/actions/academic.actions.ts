'use server';

import { createSupabaseServerClient } from '@/infrastructure/supabase/server';
import { AcademicService } from '../service/academic.service';
import { AcademicRepository } from '@/infrastructure/supabase/repositories/academic.repository';
import { academicValidation } from '../validation/academic.schema';
import { getValidAcademicYearRange } from '@/lib/ethio-calendar';
import { handleError, type AppErrorResult } from '@/core/errors';

import type {
  AcademicYear,
  Term,
  Grade,
  Section,
} from '../types/academic.types';

const repository = new AcademicRepository();
const service = new AcademicService(repository);

export type ActionResult<T = unknown> =
  | { success: true; data: T; message?: string; error?: never }
  | { success: false; data?: never; message?: string; error: AppErrorResult };

export type SeedLevel = 'kindergarten' | 'primary' | 'middle' | 'highschool' | 'kg-to-8' | 'all';

// ======================================================
// YEARS
// ======================================================

export async function getAllAcademicYearsAction(): Promise<ActionResult<AcademicYear[]>> {
  try {
    const data = await service.getAllAcademicYears();
    return { success: true, data };
  } catch (error) {
    return { success: false, error: handleError(error) };
  }
}

export async function createAcademicYearAction(input: { label: string }): Promise<ActionResult<AcademicYear>> {
  try {
    const parsed = academicValidation.createAcademicYear.parse(input);

    // Server-side range validation (don't trust UI)
    const [startStr] = parsed.label.split('/');
    const startYear = parseInt(startStr, 10);
    const { minYear, maxYear } = getValidAcademicYearRange();
    if (startYear < minYear || startYear > maxYear) {
      throw new Error(
        `Academic year must be between ${minYear}/${minYear + 1} and ${maxYear}/${maxYear + 1}`
      );
    }

    const data = await service.createAcademicYear(parsed);
    return { success: true, data, message: `Academic year ${data.label} created successfully` };
  } catch (error) {
    return { success: false, error: handleError(error) };
  }
}

export async function transitionAcademicYearStatusAction(input: {
  year_id: string;
  status: 'PLANNING' | 'REGISTRATION' | 'ACTIVE' | 'FINALIZED' | 'ARCHIVED';
}): Promise<ActionResult<AcademicYear>> {
  try {
    const parsed = academicValidation.transitionAcademicYearStatus.parse(input);
    const data = await service.transitionAcademicYearStatus(parsed.year_id, parsed.status);
    return { success: true, data, message: `Academic year status changed to ${parsed.status}` };
  } catch (error) {
    return { success: false, error: handleError(error) };
  }
}

// ======================================================
// TERMS
// ======================================================

export async function createTermAction(input: {
  academic_year_id: string;
  term_number: number;
  start_date?: string;
  end_date?: string;
}): Promise<ActionResult<Term>> {
  try {
    const parsed = academicValidation.createTerm.parse(input);
    const data = await service.createTerm(parsed);
    return { success: true, data, message: `Term ${data.term_number} created successfully` };
  } catch (error) {
    return { success: false, error: handleError(error) };
  }
}

export async function bulkCreateTermsAction(input: { year_id: string; count: number }): Promise<ActionResult<Term[]>> {
  try {
    const parsed = academicValidation.bulkCreateTerms.parse(input);
    const data = await service.bulkCreateTerms(parsed.year_id, parsed.count);
    return { success: true, data, message: `Successfully initialized ${parsed.count} terms` };
  } catch (error) {
    return { success: false, error: handleError(error) };
  }
}

export async function transitionTermStatusAction(input: {
  term_id: string;
  status: 'upcoming' | 'active' | 'grading' | 'closed';
}): Promise<ActionResult<Term>> {
  try {
    const parsed = academicValidation.transitionTermStatus.parse(input);
    const data = await service.transitionTermStatus(parsed.term_id, parsed.status);
    return { success: true, data, message: `Term status updated to ${parsed.status}` };
  } catch (error) {
    return { success: false, error: handleError(error) };
  }
}

export async function getTermsByAcademicYearAction(academicYearId: string): Promise<ActionResult<Term[]>> {
  try {
    const data = await service.getTermsByAcademicYear(academicYearId);
    return { success: true, data };
  } catch (error) {
    return { success: false, error: handleError(error) };
  }
}

// ======================================================
// GRADES
// ======================================================

export async function createGradeAction(input: {
  level_name: string;
  education_level?: string;
  display_order?: number;
}): Promise<ActionResult<Grade>> {
  try {
    const parsed = academicValidation.createGrade.parse(input);
    const data = await service.createGrade(parsed);
    return { success: true, data, message: `Grade "${data.level_name}" created successfully` };
  } catch (error) {
    return { success: false, error: handleError(error) };
  }
}

export async function updateGradeAction(input: {
  grade_id: string;
  level_name?: string;
  education_level?: string;
  display_order?: number;
  is_active?: boolean;
}): Promise<ActionResult<Grade>> {
  try {
    const parsed = academicValidation.updateGrade.parse(input);
    const { grade_id, ...dto } = parsed;
    const data = await service.updateGrade(grade_id, dto);
    return { success: true, data, message: `Grade "${data.level_name}" updated` };
  } catch (error) {
    return { success: false, error: handleError(error) };
  }
}

export async function getAllGradesAction(): Promise<ActionResult<Grade[]>> {
  try {
    const data = await service.getAllGrades();
    return { success: true, data };
  } catch (error) {
    return { success: false, error: handleError(error) };
  }
}

export async function getGradeAction(gradeId: string): Promise<ActionResult<Grade>> {
  try {
    const data = await service.getGradeById(gradeId);
    if (!data) return { success: false, error: { code: 'NOT_FOUND', message: 'Grade not found' } };
    return { success: true, data };
  } catch (error) {
    return { success: false, error: handleError(error) };
  }
}

// ======================================================
// SECTIONS
// ======================================================

export async function createSectionAction(input: {
  academic_year_id: string;
  grade_id: string;
  label: string;
  max_capacity?: number;
}): Promise<ActionResult<Section>> {
  try {
    const parsed = academicValidation.createSection.parse(input);
    const data = await service.createSection(parsed);
    return { success: true, data, message: `Section "${data.label}" created successfully` };
  } catch (error) {
    return { success: false, error: handleError(error) };
  }
}

export async function bulkCreateSectionsAction(input: {
  grade_id: string;
  year_id: string;
  count: number;
}): Promise<ActionResult<Section[]>> {
  try {
    const parsed = academicValidation.bulkCreateSections.parse(input);
    const data = await service.bulkCreateSections(parsed.grade_id, parsed.year_id, parsed.count);
    return { success: true, data, message: `Successfully generated ${parsed.count} sections` };
  } catch (error) {
    return { success: false, error: handleError(error) };
  }
}

export async function updateSectionAction(input: {
  section_id: string;
  label?: string;
  max_capacity?: number;
  is_active?: boolean;
}): Promise<ActionResult<Section>> {
  try {
    const parsed = academicValidation.updateSection.parse(input);
    const { section_id, ...dto } = parsed;
    const data = await service.updateSection(section_id, dto);
    return { success: true, data, message: `Section updated` };
  } catch (error) {
    return { success: false, error: handleError(error) };
  }
}

export async function getSectionsByGradeAction(gradeId: string, yearId?: string): Promise<ActionResult<Section[]>> {
  try {
    const data = await service.getSectionsByGrade(gradeId, yearId);
    return { success: true, data };
  } catch (error) {
    return { success: false, error: handleError(error) };
  }
}

export async function getSectionAction(sectionId: string): Promise<ActionResult<Section>> {
  try {
    const data = await service.getSectionById(sectionId);
    if (!data) return { success: false, error: { code: 'NOT_FOUND', message: 'Section not found' } };
    return { success: true, data };
  } catch (error) {
    return { success: false, error: handleError(error) };
  }
}

// ======================================================
// SEEDING (Admin — direct RPC, bypasses service)
// ======================================================

interface SeedResult {
  level: string;
  total_created: number;
  created: string[];
  skipped: string[];
  dry_run: boolean;
  total_grades?: number;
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
        ? `Created ${totalCreated} grade${totalCreated > 1 ? 's' : ''}${skippedCount > 0 ? `. ${skippedCount} skipped (already exist).` : '.'}`
        : skippedCount > 0
        ? `All ${skippedCount} grades already exist.`
        : 'No grades to create.',
    };
  } catch (error) {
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
  } catch (error) {
    return { success: false, error: handleError(error) };
  }
}
