// modules/staff/actions/staff.actions.ts
'use server';

import { StaffService } from '../service/staff.service';
import { StaffRepository } from '@/infrastructure/supabase/repositories/staff.repository';
import { handleError, AppErrorResult } from '@/core/errors';
import type { CreateStaffDto, StaffRow } from '../types/staff.types';

const repository = new StaffRepository();
const service = new StaffService(repository);

export type ActionResult<T = unknown> = {
  success: boolean;
  data?: T;
  message?: string;
  error?: AppErrorResult;
};

export async function createStaffAction(dto: CreateStaffDto): Promise<ActionResult> {
  try {
    const result = await service.createStaff(dto);
    return result;
  } catch (error: unknown) {
    const errorResult = handleError(error);
    return {
      success: false,
      error: errorResult,
      message: errorResult.message,
    };
  }
}

export async function getAllStaffAction(role?: 'admin' | 'registrar' | 'teacher'): Promise<ActionResult> {
  try {
    const staff = await service.getAllStaff(role);
    return { success: true, data: staff };
  } catch (error: unknown) {
    const errorResult = handleError(error);
    return {
      success: false,
      error: errorResult,
      message: errorResult.message,
    };
  }
}

export async function getStaffByIdAction(id: string): Promise<ActionResult> {
  try {
    const staff = await service.getStaffById(id);
    return { success: true, data: staff };
  } catch (error: unknown) {
    const errorResult = handleError(error);
    return {
      success: false,
      error: errorResult,
      message: errorResult.message,
    };
  }
}

export async function updateStaffAction(id: string, data: Partial<StaffRow>): Promise<ActionResult> {
  try {
    const staff = await service.updateStaff(id, data);
    return {
      success: true,
      data: staff,
      message: 'Staff updated successfully',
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

export async function deactivateStaffAction(id: string): Promise<ActionResult> {
  try {
    await service.deactivateStaff(id);
    return {
      success: true,
      message: 'Staff deactivated successfully',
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
