// infrastructure/supabase/repositories/staff.repository.ts

import { createSupabaseServerClient } from '../server';

import type { Database } from '../autoDbTypes';

import type {
  IStaffRepository,
} from '@/modules/staff/repository/staff.repository.interface';

import type {
  StaffRow,
  StaffRole,
  PaginatedResult,
  CreateStaffRepositoryDto,
  UpdateStaffRepositoryDto,
} from '@/modules/staff/types';

/* -------------------------------------------------------------------------- */
/*                                   TYPES                                    */
/* -------------------------------------------------------------------------- */

type StaffInsert =
  Database['public']['Tables']['staff']['Insert'];

type StaffUpdate =
  Database['public']['Tables']['staff']['Update'];

/* -------------------------------------------------------------------------- */
/*                              STAFF REPOSITORY                              */
/* -------------------------------------------------------------------------- */

export class StaffRepository
  implements IStaffRepository
{
  private async getClient() {
    return createSupabaseServerClient();
  }
  /* ---------------------------------------------------------------------- */
  /*                                  CREATE                                */
  /* ---------------------------------------------------------------------- */

  async create(
    payload: CreateStaffRepositoryDto
  ): Promise<StaffRow> {
    const {
      data: generatedId,
      error: generateError,
    } = await (await this.getClient()).rpc(
      'generate_staff_id'
    );

    if (generateError || !generatedId) {
      throw new Error(
        `Failed to generate staff ID: ${
          generateError?.message ??
          'Unknown error'
        }`
      );
    }

    const insertData: StaffInsert = {
      user_id: payload.user_id,

      staff_id_string:
        generatedId as string,

      username: payload.username,

      first_name: payload.first_name,
      middle_name: payload.middle_name,
      last_name: payload.last_name,

      role: payload.role,

      email: payload.email ?? null,

      gender: payload.gender ?? null,

      photo_url:
        payload.photo_url ?? null,

      hire_date:
        payload.hire_date ?? null,

      department:
        payload.department ?? null,

      national_id:
        payload.national_id ?? null,

      must_change_password:
        payload.must_change_password,

      is_active:
        payload.is_active ?? true,
    };

    const {
      data,
      error,
    } = await (await this.getClient())
      .from('staff')
      .insert(insertData)
      .select('*')
      .single();

    if (error) {
      throw new Error(
        `Failed to create staff: ${error.message}`
      );
    }

    if (!data) {
      throw new Error(
        'Failed to create staff.'
      );
    }

    return data as StaffRow;
  }

  /* ---------------------------------------------------------------------- */
  /*                              FIND BY ID                                */
  /* ---------------------------------------------------------------------- */

  async findById(
    id: string
  ): Promise<StaffRow | null> {
    const {
      data,
      error,
    } = await (await this.getClient())
      .from('staff')
      .select('*')
      .eq('id', id)
      .is('deleted_at', null)
      .maybeSingle();

    if (error) {
      throw new Error(
        `Failed to find staff: ${error.message}`
      );
    }

    return (data ??
      null) as StaffRow | null;
  }

  /* ---------------------------------------------------------------------- */
  /*                           FIND BY USER ID                              */
  /* ---------------------------------------------------------------------- */

  async findByUserId(
    userId: string
  ): Promise<StaffRow | null> {
    const {
      data,
      error,
    } = await (await this.getClient())
      .from('staff')
      .select('*')
      .eq('user_id', userId)
      .is('deleted_at', null)
      .maybeSingle();

    if (error) {
      throw new Error(
        `Failed to find staff by user ID: ${error.message}`
      );
    }

    return (data ??
      null) as StaffRow | null;
  }

  /* ---------------------------------------------------------------------- */
  /*                          FIND BY USERNAME                              */
  /* ---------------------------------------------------------------------- */

  async findByUsername(
    username: string
  ): Promise<StaffRow | null> {
    const {
      data,
      error,
    } = await (await this.getClient())
      .from('staff')
      .select('*')
      .eq('username', username)
      .is('deleted_at', null)
      .maybeSingle();

    if (error) {
      throw new Error(
        `Failed to find staff by username: ${error.message}`
      );
    }

    return (data ??
      null) as StaffRow | null;
  }

  /* ---------------------------------------------------------------------- */
  /*                           USERNAME CHECK                               */
  /* ---------------------------------------------------------------------- */

  async isUsernameTaken(
    username: string
  ): Promise<boolean> {
    const {
      data,
      error,
    } = await (await this.getClient())
      .from('staff')
      .select('id')
      .eq('username', username)
      .is('deleted_at', null)
      .maybeSingle();

    if (error) {
      throw new Error(
        `Failed to check username: ${error.message}`
      );
    }

    return !!data;
  }

  /* ---------------------------------------------------------------------- */
  /*                               GET ALL                                  */
  /* ---------------------------------------------------------------------- */

  async getAll(
    role?: StaffRole
  ): Promise<StaffRow[]> {
    let query = (await this.getClient())
      .from('staff')
      .select('*')
      .is('deleted_at', null)
      .order('created_at', {
        ascending: false,
      });

    if (role) {
      query = query.eq(
        'role',
        role
      );
    }

    const {
      data,
      error,
    } = await query;

    if (error) {
      throw new Error(
        `Failed to fetch staff: ${error.message}`
      );
    }

    return (data ??
      []) as StaffRow[];
  }

  async getStaffByRole(
    role: StaffRole
  ): Promise<StaffRow[]> {
    return this.getAll(role);
  }

  /* ---------------------------------------------------------------------- */
  /*                               PAGINATED                                */
  /* ---------------------------------------------------------------------- */

  async getPaginated(options: {
    page?: number;

    pageSize?: number;

    role?: StaffRole;

    search?: string;

    includeInactive?: boolean;
  }): Promise<
    PaginatedResult<StaffRow>
  > {
    const {
      page = 1,
      pageSize = 20,
      role,
      search,
      includeInactive,
    } = options;

    const from =
      (page - 1) * pageSize;

    const to =
      from + pageSize - 1;

    let query = (await this.getClient())
      .from('staff')
      .select('*', {
        count: 'exact',
      })
      .is('deleted_at', null)
      .order('created_at', {
        ascending: false,
      })
      .range(from, to);

    if (role) {
      query = query.eq(
        'role',
        role
      );
    }

    if (!includeInactive) {
      query = query.eq(
        'is_active',
        true
      );
    }

    if (search?.trim()) {
      const sanitized =
        search.trim().replace(/[,%]/g, '');

      query = query.or(
        [
          `first_name.ilike.%${sanitized}%`,
          `middle_name.ilike.%${sanitized}%`,
          `last_name.ilike.%${sanitized}%`,
          `username.ilike.%${sanitized}%`,
          `staff_id_string.ilike.%${sanitized}%`,
        ].join(',')
      );
    }

    const {
      data,
      error,
      count,
    } = await query;

    if (error) {
      throw new Error(
        `Failed to fetch staff list: ${error.message}`
      );
    }

    const total = count ?? 0;

    return {
      data:
        (data ??
          []) as StaffRow[],

      total,

      page,

      pageSize,

      totalPages: Math.ceil(
        total / pageSize
      ),
    };
  }

  async getStaffList(options: {
    page?: number;

    pageSize?: number;

    role?: StaffRole;

    search?: string;

    includeInactive?: boolean;
  }): Promise<
    PaginatedResult<StaffRow>
  > {
    return this.getPaginated(options);
  }

  /* ---------------------------------------------------------------------- */
  /*                                 UPDATE                                 */
  /* ---------------------------------------------------------------------- */

  async update(
    id: string,
    payload: UpdateStaffRepositoryDto
  ): Promise<StaffRow> {
    const updateData: StaffUpdate = {
      ...payload,

      updated_at:
        new Date().toISOString(),
    };

    const {
      data,
      error,
    } = await (await this.getClient())
      .from('staff')
      .update(updateData)
      .eq('id', id)
      .is('deleted_at', null)
      .select('*')
      .single();

    if (error) {
      throw new Error(
        `Failed to update staff: ${error.message}`
      );
    }

    if (!data) {
      throw new Error(
        'Staff not found.'
      );
    }

    return data as StaffRow;
  }

  /* ---------------------------------------------------------------------- */
  /*                               SOFT DELETE                              */
  /* ---------------------------------------------------------------------- */

  async softDelete(
    id: string
  ): Promise<void> {
    const {
      error,
    } = await (await this.getClient())
      .from('staff')
      .update({
        is_active: false,

        deleted_at:
          new Date().toISOString(),

        updated_at:
          new Date().toISOString(),
      })
      .eq('id', id)
      .is('deleted_at', null);

    if (error) {
      throw new Error(
        `Failed to delete staff: ${error.message}`
      );
    }
  }

  async setActive(
    id: string,
    isActive: boolean
  ): Promise<StaffRow> {
    const timestamp =
      new Date().toISOString();

    const {
      data,
      error,
    } = await (await this.getClient())
      .from('staff')
      .update({
        is_active: isActive,
        deleted_at: isActive
          ? null
          : timestamp,
        updated_at: timestamp,
      })
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      throw new Error(
        `Failed to update staff status: ${error.message}`
      );
    }

    if (!data) {
      throw new Error('Staff not found.');
    }

    return data as StaffRow;
  }
}
