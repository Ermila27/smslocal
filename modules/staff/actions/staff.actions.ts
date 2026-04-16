// modules/staff/actions/staff.actions.ts
'use server';

import { StaffService } from '../service/staff.service';
import { StaffRepository } from '@/infrastructure/supabase/repositories/staff.repository';
import { handleError, AppErrorResult } from '@/core/errors';
import type { CreateStaffDto, CreateStaffResponse, StaffRow } from '../types/staff.types';
import type { PaginatedResult } from '../repository/staff.repository.interface';

const repository = new StaffRepository();
const service = new StaffService(repository);

export type ActionResult<T = unknown> = {
  success: boolean;
  data?: T;
  message?: string;
  error?: AppErrorResult;
};

export async function createStaffAction(dto: CreateStaffDto): Promise<CreateStaffResponse> {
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

export async function getStaffPaginatedAction(options: {
  page?: number;
  pageSize?: number;
  role?: 'admin' | 'registrar' | 'teacher';
  search?: string;
}): Promise<ActionResult<PaginatedResult<StaffRow>>> {
  try {
    const result = await service.getPaginated({
      page: options.page || 1,
      pageSize: options.pageSize || 20,
      role: options.role,
      search: options.search,
      includeInactive: false,
    });
    return { success: true, data: result };
  } catch (error: unknown) {
    const errorResult = handleError(error);
    return {
      success: false,
      error: errorResult,
      message: errorResult.message,
    };
  }
}
