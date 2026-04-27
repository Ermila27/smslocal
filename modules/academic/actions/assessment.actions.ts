// modules/academic/actions/assessment.actions.ts
'use server';

import { AssessmentService } from '@/modules/academic/service/assessment.service';
import { AssessmentRepository } from '@/infrastructure/supabase/repositories/assessment.repository';
import { handleError, AppErrorResult } from '@/core/errors';
import type {
  AssessmentScheme,
  AssessmentSchemeWithStats,
  SchemeComponent,
  CreateAssessmentSchemeDto,
  UpdateAssessmentSchemeDto,
  CreateSchemeComponentDto,
  UpdateSchemeComponentDto,
} from '@/modules/academic/types/academic.types';

const repository = new AssessmentRepository();
const service = new AssessmentService(repository);

type ActionResult<T = unknown> = {
  success: boolean;
  data?: T;
  message?: string;
  error?: AppErrorResult;
};

// ====================== Scheme Actions ======================

export async function createAssessmentSchemeAction(dto: CreateAssessmentSchemeDto): Promise<ActionResult> {
  try {
    const result = await service.createScheme(dto);
    return {
      success: true,
      data: result,
      message: `Scheme "${result.name}" created successfully`,
    };
  } catch (error: unknown) {
    return {
      success: false,
      error: handleError(error),
    };
  }
}

export async function getAllAssessmentSchemesAction(): Promise<ActionResult> {
  try {
    const schemes = await service.getAllSchemesWithStats();
    return { success: true, data: schemes };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}

export async function getAssessmentSchemeByIdAction(schemeId: string): Promise<ActionResult> {
  try {
    const result = await service.getSchemeById(schemeId);
    return { success: true, data: result };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}

export async function getAssessmentSchemeWithComponentsAction(schemeId: string): Promise<ActionResult<{ scheme: AssessmentSchemeWithStats | null; components: SchemeComponent[]; currentTotal: number; remainingWeight: number; isLocked: boolean; }>> {
  try {
    const result = await service.getSchemeWithComponents(schemeId);
    return { success: true, data: result };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}

export async function updateAssessmentSchemeAction(dto: UpdateAssessmentSchemeDto): Promise<ActionResult> {
  try {
    const result = await service.updateScheme(dto);
    return {
      success: true,
      data: result,
      message: 'Scheme updated successfully',
    };
  } catch (error: unknown) {
    return {
      success: false,
      error: handleError(error),
    };
  }
}

export async function toggleAssessmentSchemeStatusAction(schemeId: string): Promise<ActionResult> {
  try {
    const result = await service.toggleSchemeStatus(schemeId);
    return {
      success: true,
      data: result,
      message: `Scheme ${result.is_active ? 'activated' : 'deactivated'}`,
    };
  } catch (error: unknown) {
    return {
      success: false,
      error: handleError(error),
    };
  }
}

export async function deleteAssessmentSchemeAction(schemeId: string): Promise<ActionResult> {
  try {
    await service.deleteScheme(schemeId);
    return {
      success: true,
      message: 'Scheme deleted successfully',
    };
  } catch (error: unknown) {
    return {
      success: false,
      error: handleError(error),
    };
  }
}

// ====================== Component Actions ======================

export async function createSchemeComponentAction(dto: CreateSchemeComponentDto): Promise<ActionResult> {
  try {
    const result = await service.createComponent(dto);
    return {
      success: true,
      data: result,
      message: 'Component created successfully',
    };
  } catch (error: unknown) {
    return {
      success: false,
      error: handleError(error),
    };
  }
}

export async function getSchemeComponentsAction(schemeId: string): Promise<ActionResult> {
  try {
    const components = await service.getComponentsByScheme(schemeId);
    return { success: true, data: components };
  } catch (error: unknown) {
    return { success: false, error: handleError(error) };
  }
}

export async function updateSchemeComponentAction(dto: UpdateSchemeComponentDto): Promise<ActionResult> {
  try {
    const result = await service.updateComponent(dto);
    return {
      success: true,
      data: result,
      message: 'Component updated successfully',
    };
  } catch (error: unknown) {
    return {
      success: false,
      error: handleError(error),
    };
  }
}

export async function deleteSchemeComponentAction(componentId: string): Promise<ActionResult> {
  try {
    await service.deleteComponent(componentId);
    return {
      success: true,
      message: 'Component deleted successfully',
    };
  } catch (error: unknown) {
    return {
      success: false,
      error: handleError(error),
    };
  }
}
