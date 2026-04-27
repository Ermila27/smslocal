// modules/student/actions/student.actions.ts
'use server';

import { StudentService } from '../service/student.service';
import { StudentRepository } from '@/infrastructure/supabase/repositories/student.repository';
import { handleError } from '@/core/errors';
import type { CreateStudentDto, CreateStudentResponse } from '../types/student.types';

const repository = new StudentRepository();
const service = new StudentService(repository);

/**
 * Create new student with guardians
 */
export async function createStudentAction(dto: CreateStudentDto): Promise<CreateStudentResponse> {
  try {
    const result = await service.createStudent(dto);
    return result;
  } catch (error: unknown) {
    const errResult = handleError(error);
    return {
      success: false,
      error: errResult.message,
    };
  }
}

/**
 * Get all students
 */
export async function getAllStudentsAction(filters?: { is_active?: boolean }) {
  try {
    const students = await service.getAllStudents(filters);
    return {
      success: true,
      data: students,
    };
  } catch (error: unknown) {
    const errResult = handleError(error);
    return {
      success: false,
      error: errResult.message,
    };
  }
}

/**
 * Get single student with guardians (for profile view)
 */
export async function getStudentWithGuardiansAction(studentId: string) {
  try {
    const student = await service.getStudentWithGuardians(studentId);
    if (!student) {
      return {
        success: false,
        error: 'Student not found',
      };
    }
    return {
      success: true,
      data: student,
    };
  } catch (error: unknown) {
    const errResult = handleError(error);
    return {
      success: false,
      error: errResult.message,
    };
  }
}

/**
 * Update student profile
 */
export async function updateStudentAction(studentId: string, dto: Partial<CreateStudentDto>) {
  try {
    const student = await service.updateStudent(studentId, dto);
    return {
      success: true,
      data: student,
    };
  } catch (error: unknown) {
    const errResult = handleError(error);
    return {
      success: false,
      error: errResult.message,
    };
  }
}

/**
 * Soft delete student
 */
export async function softDeleteStudentAction(studentId: string) {
  try {
    await service.softDeleteStudent(studentId);
    return {
      success: true,
      message: 'Student soft deleted successfully',
    };
  } catch (error: unknown) {
    const errResult = handleError(error);
    return {
      success: false,
      error: errResult.message,
    };
  }
}

/**
 * Get student by student_id_string
 */
export async function getStudentByStudentIdStringAction(studentIdString: string) {
  try {
    const student = await service.getStudentByStudentIdString(studentIdString);
    if (!student) {
      return {
        success: false,
        error: 'Student not found with this ID',
      };
    }
    return {
      success: true,
      data: student,
    };
  } catch (error: unknown) {
    const errResult = handleError(error);
    return {
      success: false,
      error: errResult.message,
    };
  }
}