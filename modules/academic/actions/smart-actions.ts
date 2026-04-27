/**
 * Smart Academic Actions
 * 
 * These wrap original academic actions and automatically refresh
 * the Zustand store after successful mutations.
 * 
 * Direct store update ensures UI always reflects DB state.
 */

import { toast } from 'sonner';
import * as originalActions from './academic.actions';
import type { ActionResult } from './academic.actions';
import { useLaunchCenterStore } from '@/modules/launch-center/store/launch-center.store';
import { Phase as AcademicYearPhase } from '@/modules/academic/config/academic.config';

export const {
  getAcademicSetupStatusAction,
  getSetupStatusForYearAction,
  getAllAcademicYearsAction,
  getTermsByAcademicYearAction,
  getAllTermsAction,
  getGradeAction,
  getGradesWithStatsAction,
  getSectionsByGradeAction,
  getAssessmentSchemesAction,
  getSeedPreviewAction,
  getAllGradesAction,
  getCurrentAcademicSetupAction,
} = originalActions;

const normalizeStatus = (status: string): AcademicYearPhase => {
  const valid: AcademicYearPhase[] = ['PLANNING', 'REGISTRATION', 'ACTIVE', 'FINALIZED', 'ARCHIVED'];
  return valid.includes(status as AcademicYearPhase) 
    ? status as AcademicYearPhase 
    : 'PLANNING';
};

async function refreshStoreState() {
  // Empty, state management now handled seamlessly by React Query in launch-center-provider
}

function handleError(error: unknown): { code: 'INTERNAL_ERROR' | 'BUSINESS_RULE' | 'NOT_FOUND' | 'VALIDATION_ERROR' | 'FORBIDDEN'; message: string } {
  if (error instanceof Error) {
    const msg = error.message.toLowerCase();
    if (msg.includes('only available') || msg.includes('not allowed') || msg.includes('cannot') || msg.includes('blocked')) {
      return { code: 'BUSINESS_RULE', message: error.message };
    }
    if (msg.includes('not found')) {
      return { code: 'NOT_FOUND', message: error.message };
    }
    return { code: 'INTERNAL_ERROR', message: error.message };
  }
  return { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' };
}

export async function createAcademicYearAction(formData: any): Promise<ActionResult> {
  try {
    const result = await originalActions.createAcademicYearAction(formData);
    if (result.success) {
      await refreshStoreState();
    }
    return result;
  } catch (error) {
    return { success: false, error: handleError(error) };
  }
}

export async function transitionAcademicYearStatusAction(input: {
  year_id: string;
  new_status: 'PLANNING' | 'REGISTRATION' | 'ACTIVE' | 'FINALIZED' | 'ARCHIVED';
}): Promise<ActionResult> {
  try {
    console.log('[smart-actions] Before transition:', input);
    const result = await originalActions.transitionAcademicYearStatusAction(input);
    console.log('[smart-actions] Transition result:', result);
    if (result.success) {
      toast.success(`Year status changed to ${input.new_status}`);
      await refreshStoreState();
    } else if (result.error) {
      toast.error(result.error.message);
    }
    return result;
  } catch (error) {
    return { success: false, error: handleError(error) };
  }
}

export async function activateAcademicYearAction(input: { year_id: string }): Promise<ActionResult> {
  try {
    const result = await originalActions.activateAcademicYearAction(input);
    if (result.success) {
      toast.success('Academic year activated');
      await refreshStoreState();
    } else if (result.error) {
      toast.error(result.error.message);
    }
    return result;
  } catch (error) {
    return { success: false, error: handleError(error) };
  }
}

export async function createTermAction(dto: any): Promise<ActionResult> {
  try {
    const result = await originalActions.createTermAction(dto);
    if (result.success) {
      await refreshStoreState();
    }
    return result;
  } catch (error) {
    return { success: false, error: handleError(error) };
  }
}

export async function updateTermStatusAction(dto: any): Promise<ActionResult> {
  try {
    const result = await originalActions.updateTermStatusAction(dto);
    if (result.success) {
      await refreshStoreState();
    }
    return result;
  } catch (error) {
    return { success: false, error: handleError(error) };
  }
}

export async function createGradeAction(dto: any): Promise<ActionResult> {
  try {
    const result = await originalActions.createGradeAction(dto);
    if (result.success) {
      await refreshStoreState();
    }
    return result;
  } catch (error) {
    return { success: false, error: handleError(error) };
  }
}

export async function updateGradeAction(dto: any): Promise<ActionResult> {
  try {
    const result = await originalActions.updateGradeAction(dto);
    if (result.success) {
      await refreshStoreState();
    }
    return result;
  } catch (error) {
    return { success: false, error: handleError(error) };
  }
}

export async function toggleGradeStatusAction(dto: any): Promise<ActionResult> {
  try {
    const result = await originalActions.toggleGradeStatusAction(dto);
    if (result.success) {
      await refreshStoreState();
    }
    return result;
  } catch (error) {
    return { success: false, error: handleError(error) };
  }
}

export async function createSectionAction(dto: any): Promise<ActionResult> {
  try {
    const result = await originalActions.createSectionAction(dto);
    if (result.success) {
      await refreshStoreState();
    }
    return result;
  } catch (error) {
    return { success: false, error: handleError(error) };
  }
}

export async function seedGradeLevelAction(level: string): Promise<ActionResult> {
  try {
    const result = await originalActions.seedGradeLevelAction(level as any);
    if (result.success) {
      await refreshStoreState();
    }
    return result;
  } catch (error) {
    return { success: false, error: handleError(error) };
  }
}

export async function refreshAcademicState(): Promise<void> {
  await refreshStoreState();
}