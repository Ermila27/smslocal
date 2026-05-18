'use server';

import { EnrollmentService } from '../service/enrollment.service';
import { EnrollmentRepository } from '@/infrastructure/supabase/repositories/enrollment.repository';
import { AcademicRepository } from '@/infrastructure/supabase/repositories/academic.repository';
import { enrollmentValidation } from '../validation/enrollment.schema';
import { handleError } from '@/core/errors';
import type {
  CreateEnrollmentDto,
  UpdateEnrollmentStatusDto,
  EnrollStudentResponse,
  EnrollmentSuggestionsResponse,
  ActionResponse,
  EnrolledStudentWithDetails,
  EnrollmentWithDetails,
} from '../types/enrollment.types';

const enrollmentRepo = new EnrollmentRepository();
const academicRepo = new AcademicRepository();
const service = new EnrollmentService(enrollmentRepo, academicRepo);

export async function enrollStudentAction(
  dto: CreateEnrollmentDto
): Promise<EnrollStudentResponse> {
  try {
    const validated = enrollmentValidation.createEnrollment.parse(dto);
    const result = await service.enrollStudent(validated);
    return { success: true, data: result, message: 'Student successfully enrolled.' };
  } catch (error: unknown) {
    const handled = handleError(error);
    return { success: false, error: handled };
  }
}

export async function getEnrollmentSuggestionsAction(
  student_id: string,
  academic_year_id?: string
): Promise<EnrollmentSuggestionsResponse> {
  try {
    if (!student_id) throw new Error('Student ID is required');
    const suggestion = await service.getEnrollmentSuggestions(student_id, academic_year_id);
    return { success: true, data: suggestion };
  } catch (error: unknown) {
    const handled = handleError(error);
    return { success: false, error: handled };
  }
}

export async function updateEnrollmentStatusAction(
  dto: UpdateEnrollmentStatusDto
): Promise<ActionResponse> {
  try {
    const validated = enrollmentValidation.updateEnrollmentStatus.parse(dto);
    await service.updateEnrollmentStatus(validated);
    return { success: true, message: 'Enrollment status updated to Withdrawn.' };
  } catch (error: unknown) {
    const handled = handleError(error);
    return { success: false, error: handled };
  }
}

export async function getEnrollmentsBySectionAction(
  section_id: string
): Promise<ActionResponse<EnrolledStudentWithDetails[]>> {
  try {
    if (!section_id) throw new Error('Section ID is required');
    const enrollments = await service.getEnrollmentsBySection(section_id);
    return { success: true, data: enrollments };
  } catch (error: unknown) {
    const handled = handleError(error);
    return { success: false, error: handled };
  }
}

export async function getStudentEnrollmentsAction(
  student_id: string
): Promise<ActionResponse<EnrollmentWithDetails[]>> {
  try {
    if (!student_id) throw new Error('Student ID is required');
    const enrollments = await service.getStudentEnrollments(student_id);
    return { success: true, data: enrollments };
  } catch (error: unknown) {
    const handled = handleError(error);
    return { success: false, error: handled };
  }
}
