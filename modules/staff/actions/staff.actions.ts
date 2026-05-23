// modules/staff/actions/staff.actions.ts

'use server';

import { handleError } from '@/core/errors';

import type { ActionResult } from '@/core/types/action-result.types';

export type { ActionResult } from '@/core/types/action-result.types';

import { StaffService } from '../service/staff.service';

import { StaffRepository } from '@/infrastructure/supabase/repositories/staff.repository';

import type {
  CreateStaffDto,
  UpdateStaffDto,
  Staff,
  StaffProfile,
  StaffSummary,
  PaginatedStaffResult,
  CreateStaffResult,
  StaffRole,
} from '../types';

/* -------------------------------------------------------------------------- */
/*                               DEPENDENCIES                                 */
/* -------------------------------------------------------------------------- */

const repository = new StaffRepository();

const service = new StaffService(repository);

/* -------------------------------------------------------------------------- */
/*                               CREATE STAFF                                 */
/* -------------------------------------------------------------------------- */

export async function createStaffAction(
  payload: CreateStaffDto
): Promise<ActionResult<CreateStaffResult>> {
  try {
    const result =
      await service.createStaff(payload);

    return {
      success: true,

      data: result,

      message:
        'Staff member created successfully.',
    };
  } catch (error) {
    return {
      success: false,

      error: handleError(error),
    };
  }
}

/* -------------------------------------------------------------------------- */
/*                                UPDATE STAFF                                */
/* -------------------------------------------------------------------------- */

export async function updateStaffAction(
  staffId: string,
  payload: UpdateStaffDto
): Promise<ActionResult<Staff>> {
  try {
    const result =
      await service.updateStaff(
        staffId,
        payload
      );

    return {
      success: true,

      data: result,

      message:
        'Staff member updated successfully.',
    };
  } catch (error) {
    return {
      success: false,

      error: handleError(error),
    };
  }
}

/* -------------------------------------------------------------------------- */
/*                              STAFF PROFILE                                 */
/* -------------------------------------------------------------------------- */

export async function getStaffProfileAction(
  staffId: string
): Promise<ActionResult<StaffProfile>> {
  try {
    const result =
      await service.getStaffProfile(
        staffId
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
/*                               STAFF LIST                                   */
/* -------------------------------------------------------------------------- */

export async function getStaffListAction(params?: {
  role?: StaffRole;

  search?: string;

  includeInactive?: boolean;
}): Promise<ActionResult<PaginatedStaffResult>> {
  try {
    const result =
      await service.getStaffList({
        role: params?.role,

        search: params?.search,

        includeInactive:
          params?.includeInactive,

        page: 1,

        pageSize: 100,
      });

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

export async function getAllStaffAction(
  role?: StaffRole
): Promise<ActionResult<Staff[]>> {
  try {
    const result =
      await service.getAllStaff(role);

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

export async function getStaffByIdAction(
  staffId: string
): Promise<ActionResult<Staff | null>> {
  try {
    const result =
      await service.getStaffById(staffId);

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
/*                            PAGINATED STAFF LIST                            */
/* -------------------------------------------------------------------------- */

export async function getPaginatedStaffAction(params?: {
  page?: number;

  pageSize?: number;

  role?: StaffRole;

  search?: string;

  includeInactive?: boolean;
}): Promise<
  ActionResult<PaginatedStaffResult>
> {
  try {
    const result =
      await service.getPaginatedStaff({
        page: params?.page ?? 1,

        pageSize:
          params?.pageSize ?? 20,

        role: params?.role,

        search: params?.search,

        includeInactive:
          params?.includeInactive,
      });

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

export const getStaffPaginatedAction =
  getPaginatedStaffAction;

/* -------------------------------------------------------------------------- */
/*                             DEACTIVATE STAFF                               */
/* -------------------------------------------------------------------------- */

export async function deactivateStaffAction(
  staffId: string
): Promise<ActionResult<null>> {
  try {
    await service.deactivateStaff(
      staffId
    );

    return {
      success: true,

      data: null,

      message:
        'Staff member deactivated successfully.',
    };
  } catch (error) {
    return {
      success: false,

      error: handleError(error),
    };
  }
}

/* -------------------------------------------------------------------------- */
/*                              ACTIVATE STAFF                                */
/* -------------------------------------------------------------------------- */

export async function activateStaffAction(
  staffId: string
): Promise<ActionResult<null>> {
  try {
    await service.activateStaff(
      staffId
    );

    return {
      success: true,

      data: null,

      message:
        'Staff member activated successfully.',
    };
  } catch (error) {
    return {
      success: false,

      error: handleError(error),
    };
  }
}
