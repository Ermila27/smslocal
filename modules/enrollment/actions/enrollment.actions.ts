// modules/enrollment/actions/enrollment.actions.ts
'use server';

import { EnrollmentService } from '../service/enrollment.service';
import { EnrollmentRepository } from '@/infrastructure/supabase/repositories/enrollment.repository';
import { enrollmentValidation } from '../validation/enrollment.schema';
import { handleError } from '@/core/errors';
import type { 
  CreateEnrollmentDto, 
  UpdateEnrollmentStatusDto, 
  EnrollStudentResponse,
  EnrollmentSuggestionsResponse 
} from '../types/enrollment.types';

// Dependency Injection - single instance
const repository = new EnrollmentRepository();
const service = new EnrollmentService(repository);

/**
 * Main action: Enroll a student in a section for the current academic year
 * Smart, safe, and follows all business constraints
 */
export async function enrollStudentAction(
  dto: CreateEnrollmentDto
): Promise<EnrollStudentResponse> {
  try {
    // 1. Server-side validation (Zod) - stays in action layer
    const validated = enrollmentValidation.createEnrollment.parse(dto);

    // 2. Delegate pure business logic to service
    const result = await service.enrollStudent(validated);

    return result;
  } catch (error: unknown) {
    const handled = handleError(error);
    return {
      success: false,
      error: handled.message,
    };
  }
}

/**
 * Get smart suggestions for enrollment UI
 * Helps admin choose correct grade/section (new vs existing student)
 */
export async function getEnrollmentSuggestionsAction(
  student_id: string
): Promise<EnrollmentSuggestionsResponse> {
  try {
    if (!student_id) {
      throw new Error('Student ID is required');
    }

    const suggestion = await service.getEnrollmentSuggestions(student_id);

    return {
      success: true,
      data: suggestion,
    };
  } catch (error: unknown) {
    const handled = handleError(error);
    return {
      success: false,
      error: handled.message,
    };
  }
}

/**
 * Update enrollment status - ONLY 'Left' is allowed manually
 * All other status changes (Promoted/Failed) are handled automatically by system
 */
export async function updateEnrollmentStatusAction(
  dto: UpdateEnrollmentStatusDto
): Promise<{ success: boolean; message?: string; error?: string }> {
  try {
    // Server-side validation
    const validated = enrollmentValidation.updateEnrollmentStatus.parse(dto);

    await service.updateEnrollmentStatus(validated);

    return {
      success: true,
      message: 'Enrollment status updated to Left successfully.',
    };
  } catch (error: unknown) {
    const handled = handleError(error);
    return {
      success: false,
      error: handled.message,
    };
  }
}

/**
 * Get full enrollment history for a student
 */
export async function getStudentEnrollmentsAction(student_id: string) {
  try {
    if (!student_id) {
      throw new Error('Student ID is required');
    }

    const enrollments = await service.getStudentEnrollments(student_id);

    return {
      success: true,
      data: enrollments,
    };
  } catch (error: unknown) {
    const handled = handleError(error);
    return {
      success: false,
      error: handled.message,
    };
  }
}