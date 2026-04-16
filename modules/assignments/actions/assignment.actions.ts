// modules/assignments/actions/assignment.actions.ts
'use server';

import { AssignmentService } from '../service/assignment.service';
import { AssignmentRepository } from '@/infrastructure/supabase/repositories/assignment.repository';
import { AcademicRepository } from '@/infrastructure/supabase/repositories/academic.repository';
import { StaffRepository } from '@/infrastructure/supabase/repositories/staff.repository';
import { assignmentValidation } from '../validation/assignment.schema';
import { handleError, AppErrorResult } from '@/core/errors';
import type { AssignmentRow, AssignmentWithDetails } from '../types/assignment.types';
import type { AssignmentWithJoins } from '../repository/assignment.repository.interface';

const assignmentRepo = new AssignmentRepository();
const academicRepo = new AcademicRepository();
const staffRepo = new StaffRepository();
const service = new AssignmentService(assignmentRepo, academicRepo, staffRepo);

export type ActionResult<T = unknown> = {
  success: boolean;
  data?: T;
  message?: string;
  error?: AppErrorResult;
};

export async function createAssignmentAction(dto: {
  staff_id: string | null;
  grade_subject_id: string;
  section_id: string;
  term_id: string;
}): Promise<ActionResult> {
  try {
    assignmentValidation.createAssignment.parse(dto);
    const assignment = await service.createAssignment(dto);
    return {
      success: true,
      data: assignment,
      message: 'Assignment created successfully',
    };
  } catch (error: unknown) {
    const errorResult = handleError(error);
    return {
      success: false,
      error: errorResult,
      message: errorResult.message,
    };
  }
}

export async function deactivateAssignmentAction(assignmentId: string): Promise<ActionResult> {
  try {
    await service.deactivateAssignment(assignmentId);
    return {
      success: true,
      message: 'Assignment deactivated successfully',
    };
  } catch (error: unknown) {
    const errorResult = handleError(error);
    return {
      success: false,
      error: errorResult,
      message: errorResult.message,
    };
  }
}

export async function activateAssignmentAction(assignmentId: string): Promise<ActionResult> {
  try {
    await service.activateAssignment(assignmentId);
    return {
      success: true,
      message: 'Assignment activated successfully',
    };
  } catch (error: unknown) {
    const errorResult = handleError(error);
    return {
      success: false,
      error: errorResult,
      message: errorResult.message,
    };
  }
}

export async function getAssignmentsBySectionAndTermAction(
  sectionId: string,
  termId: string
): Promise<ActionResult<AssignmentWithDetails[]>> {
  try {
    const assignments = await service.getAssignmentsBySectionAndTerm(sectionId, termId);
    return {
      success: true,
      data: assignments,
    };
  } catch (error: unknown) {
    const errorResult = handleError(error);
    return {
      success: false,
      error: errorResult,
      message: errorResult.message,
    };
  }
}

export async function getAssignmentsByTeacherAndTermAction(
  staffId: string,
  termId: string
): Promise<ActionResult<AssignmentRow[]>> {
  try {
    const assignments = await service.getAssignmentsByTeacherAndTerm(staffId, termId);
    return {
      success: true,
      data: assignments,
    };
  } catch (error: unknown) {
    const errorResult = handleError(error);
    return {
      success: false,
      error: errorResult,
      message: errorResult.message,
    };
  }
}

export async function reassignTeacherAction(
  assignmentId: string,
  newStaffId: string
): Promise<ActionResult> {
  try {
    const assignment = await service.reassignTeacher(assignmentId, newStaffId);
    return {
      success: true,
      data: assignment,
      message: 'Teacher reassigned successfully',
    };
  } catch (error: unknown) {
    const errorResult = handleError(error);
    return {
      success: false,
      error: errorResult,
      message: errorResult.message,
    };
  }
}

export async function getAssignmentsBySectionsAndTermAction(
  sectionIds: string[],
  termId: string
): Promise<ActionResult<AssignmentWithJoins[]>> {
  try {
    const assignments = await service.getAssignmentsBySectionsAndTerm(sectionIds, termId);
    return {
      success: true,
      data: assignments,
    };
  } catch (error: unknown) {
    const errorResult = handleError(error);
    return {
      success: false,
      error: errorResult,
      message: errorResult.message,
    };
  }
}
