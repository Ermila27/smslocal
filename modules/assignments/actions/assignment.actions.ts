// modules/assignments/actions/assignment.actions.ts

'use server';

import { handleError } from '@/core/errors';

import type { ActionResult } from '@/core/types/action-result.types';

import {
  CreateTeachingAssignmentDto,
  ReassignTeacherDto,
  SectionTeachingOverview,
  TeachingAssignmentDetails,
  TeachingAssignmentRow,
  TeacherOption,
} from '../types';

import { TeachingAssignmentService } from '../service/assignment.service';

import { TeachingAssignmentRepository } from '@/infrastructure/supabase/repositories/assignment.repository';

import { AcademicRepository } from '@/infrastructure/supabase/repositories/academic.repository';

import { StaffRepository } from '@/infrastructure/supabase/repositories/staff.repository';

/* -------------------------------------------------------------------------- */
/*                                DEPENDENCIES                                */
/* -------------------------------------------------------------------------- */

const assignmentRepository =
  new TeachingAssignmentRepository();

const academicRepository =
  new AcademicRepository();

const staffRepository =
  new StaffRepository();

const service =
  new TeachingAssignmentService(
    assignmentRepository,
    academicRepository,
    staffRepository
  );

/* -------------------------------------------------------------------------- */
/*                             ASSIGN TEACHER                                 */
/* -------------------------------------------------------------------------- */

export async function assignTeacherAction(
  payload: CreateTeachingAssignmentDto
): Promise<ActionResult<TeachingAssignmentRow>> {
  try {
    const result =
      await service.assignTeacher(payload);

    return {
      success: true,
      data: result,
      message: 'Teacher assigned successfully.',
    };
  } catch (error) {
    return {
      success: false,
      error: handleError(error),
    };
  }
}

/* -------------------------------------------------------------------------- */
/*                            REASSIGN TEACHER                                */
/* -------------------------------------------------------------------------- */

export async function reassignTeacherAction(
  payload: ReassignTeacherDto
): Promise<ActionResult<TeachingAssignmentRow>> {
  try {
    const result =
      await service.reassignTeacher(
        payload.assignment_id,
        payload.new_staff_id
      );

    return {
      success: true,
      data: result,
      message: 'Teacher reassigned successfully.',
    };
  } catch (error) {
    return {
      success: false,
      error: handleError(error),
    };
  }
}

/* -------------------------------------------------------------------------- */
/*                        SECTION ASSIGNMENTS                                 */
/* -------------------------------------------------------------------------- */

export async function getSectionAssignmentsAction(
  sectionId: string,
  termId: string
): Promise<ActionResult<TeachingAssignmentDetails[]>> {
  try {
    const result =
      await service.getSectionAssignments(
        sectionId,
        termId
      );

    return {
      success: true,
      data: result,
    };
  } catch (error) {
    return {
      success: false,
      error: handleError(error),
    };
  }
}

/* -------------------------------------------------------------------------- */
/*                         TEACHER ASSIGNMENTS                                */
/* -------------------------------------------------------------------------- */

export async function getTeacherAssignmentsAction(
  staffId: string,
  termId: string
): Promise<ActionResult<TeachingAssignmentDetails[]>> {
  try {
    const result =
      await service.getTeacherAssignments(
        staffId,
        termId
      );

    return {
      success: true,
      data: result,
    };
  } catch (error) {
    return {
      success: false,
      error: handleError(error),
    };
  }
}

/* -------------------------------------------------------------------------- */
/*                      SECTION TEACHING OVERVIEW                             */
/* -------------------------------------------------------------------------- */

export async function getSectionTeachingOverviewAction(
  sectionId: string,
  termId: string
): Promise<ActionResult<SectionTeachingOverview>> {
  try {
    const result =
      await service.getSectionTeachingOverview(
        sectionId,
        termId
      );

    return {
      success: true,
      data: result,
    };
  } catch (error) {
    return {
      success: false,
      error: handleError(error),
    };
  }
}

export async function getSectionTeachingOverviewForCurrentTermAction(
  sectionId: string
): Promise<ActionResult<SectionTeachingOverview>> {
  try {
    const result =
      await service.getSectionTeachingOverviewForCurrentTerm(
        sectionId
      );

    return {
      success: true,
      data: result,
    };
  } catch (error) {
    return {
      success: false,
      error: handleError(error),
    };
  }
}

export async function getTeacherOptionsForTermAction(
  termId: string
): Promise<ActionResult<TeacherOption[]>> {
  try {
    const staff = await staffRepository.getAll('teacher');

    const activeTeachers = staff.filter(
      (teacher) => teacher.is_active !== false
    );

    const options = await Promise.all(
      activeTeachers.map(async (teacher) => ({
        id: teacher.id,
        staff_id_string: teacher.staff_id_string,
        name: [
          teacher.first_name,
          teacher.middle_name,
          teacher.last_name,
        ]
          .filter(Boolean)
          .join(' '),
        workload_count:
          await assignmentRepository.countTeacherAssignments(
            teacher.id,
            termId
          ),
      }))
    );

    return {
      success: true,
      data: options.sort((a, b) =>
        a.name.localeCompare(b.name)
      ),
    };
  } catch (error) {
    return {
      success: false,
      error: handleError(error),
    };
  }
}
