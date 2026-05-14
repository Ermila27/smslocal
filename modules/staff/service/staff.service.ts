// modules/staff/service/staff.service.ts

import { supabaseAdmin } from '@/infrastructure/supabase/admin';

import { createError } from '@/core/errors';

import { StaffRules } from '../rules/staff.rules';

import { staffValidation } from '../validation/staff.schema';

import { isValidStaffRole } from '../types';

import type {
  Staff,
  StaffProfile,
  StaffSummary,
  StaffRole,
  CreateStaffDto,
  UpdateStaffDto,
  CreateStaffResult,
  StaffListQueryParams,
  PaginatedResult,
} from '../types';

import type { IStaffRepository } from '../repository/staff.repository.interface';

export class StaffService {
  constructor(
    private readonly repository: IStaffRepository
  ) {}

  /* -------------------------------------------------------------------------- */
  /*                               CREATE STAFF                                 */
  /* -------------------------------------------------------------------------- */

  async createStaff(
    payload: CreateStaffDto
  ): Promise<CreateStaffResult> {
    const validated =
      staffValidation.createStaff.parse(payload);

    StaffRules.ensureEthiopianNaming(
      validated.first_name,
      validated.middle_name
    );

    StaffRules.ensureValidRole(
      validated.role
    );

    if (validated.national_id) {
      StaffRules.validateNationalId(
        validated.national_id
      );
    }

    const username =
      await this.generateUniqueUsername(
        validated.first_name,
        validated.last_name
      );

    const temporaryPassword =
      this.generateTemporaryPassword();

    const authEmail =
      validated.email ??
      `${username}@school.local`;

    /* ---------------------------------------------------------------------- */
    /*                           CREATE AUTH USER                             */
    /* ---------------------------------------------------------------------- */

    const {
      data: authData,
      error: authError,
    } =
      await supabaseAdmin.auth.admin.createUser({
        email: authEmail,

        password: temporaryPassword,

        email_confirm: true,

        user_metadata: {
          role: validated.role,

          must_change_password: true,
        },
      });

    if (authError || !authData?.user) {
      throw createError.internal(
        authError?.message ??
          'Failed to create auth user.'
      );
    }

    try {
      const staff =
        await this.repository.create({
          user_id: authData.user.id,

          username,

          first_name:
            validated.first_name.trim(),

          middle_name:
            validated.middle_name.trim(),

          last_name:
            validated.last_name.trim(),

          role: validated.role,

          email:
            validated.email?.trim() ?? null,

          gender:
            validated.gender?.trim() ?? null,

          photo_url:
            validated.photo_url?.trim() ??
            null,

          hire_date:
            validated.hire_date ?? null,

          department:
            validated.department?.trim() ??
            null,

          national_id:
            validated.national_id?.trim() ??
            null,

          must_change_password: true,

          is_active: true,
        });

      return {
        staff,

        username,

        temporaryPassword,

        temporary_password:
          temporaryPassword,
      };
    } catch (dbError) {
      await supabaseAdmin.auth.admin.deleteUser(
        authData.user.id
      );

      throw dbError;
    }
  }

  /* -------------------------------------------------------------------------- */
  /*                               STAFF PROFILE                                */
  /* -------------------------------------------------------------------------- */

  async getStaffProfile(
    staffId: string
  ): Promise<StaffProfile> {
    const staff =
      await this.repository.findById(staffId);

    if (!staff) {
      throw createError.notFound(
        'Staff member not found.'
      );
    }

    return this.toStaffProfile(staff);
  }

  /* -------------------------------------------------------------------------- */
  /*                                STAFF LIST                                  */
  /* -------------------------------------------------------------------------- */

  async getStaffList(
    params: StaffListQueryParams
  ): Promise<
    PaginatedResult<StaffSummary>
  > {
    const result =
      await this.repository.getPaginated(
        params
      );

    return {
      ...result,
      data: result.data.map((staff) =>
        this.toStaffSummary(staff)
      ),
    };
  }

  async getPaginatedStaff(
    params: StaffListQueryParams
  ): Promise<
    PaginatedResult<StaffSummary>
  > {
    return this.getStaffList(params);
  }

  async getAllStaff(
    role?: StaffRole
  ): Promise<Staff[]> {
    return this.repository.getAll(role);
  }

  async getStaffById(
    staffId: string
  ): Promise<Staff | null> {
    return this.repository.findById(
      staffId
    );
  }

  /* -------------------------------------------------------------------------- */
  /*                               UPDATE STAFF                                 */
  /* -------------------------------------------------------------------------- */

  async updateStaff(
    staffId: string,

    payload: UpdateStaffDto
  ): Promise<Staff> {
    const validated =
      staffValidation.updateStaff.parse(
        payload
      );

    const existing =
      await this.repository.findById(
        staffId
      );

    if (!existing) {
      throw createError.notFound(
        'Staff member not found.'
      );
    }

    if (validated.role) {
      StaffRules.ensureValidRole(
        validated.role
      );
    }

    if (validated.national_id) {
      StaffRules.validateNationalId(
        validated.national_id
      );
    }

    return this.repository.update(
      staffId,
      validated
    );
  }

  /* -------------------------------------------------------------------------- */
  /*                             DEACTIVATE STAFF                               */
  /* -------------------------------------------------------------------------- */

  async deactivateStaff(
    staffId: string
  ): Promise<void> {
    const existing =
      await this.repository.findById(
        staffId
      );

    if (!existing) {
      throw createError.notFound(
        'Staff member not found.'
      );
    }

    if (!existing.is_active) {
      throw createError.businessRule(
        'Staff member is already inactive.'
      );
    }

    if (existing.role === 'admin') {
      const admins =
        await this.repository.getStaffByRole(
          'admin'
        );

      const activeAdmins = admins.filter(
        (a) => a.is_active
      );

      if (
        activeAdmins.length <= 1
      ) {
        throw createError.businessRule(
          'Cannot deactivate the only active admin. Promote another staff member to admin first.'
        );
      }
    }

    await this.repository.softDelete(
      staffId
    );
  }

  async activateStaff(
    staffId: string
  ): Promise<Staff> {
    return this.repository.setActive(
      staffId,
      true
    );
  }

  /* -------------------------------------------------------------------------- */
  /*                           USERNAME GENERATION                              */
  /* -------------------------------------------------------------------------- */

  private async generateUniqueUsername(
    firstName: string,

    lastName: string
  ): Promise<string> {
    const base =
      `${firstName}.${lastName}`
        .toLowerCase()
        .replace(/[^a-z0-9.]/g, '');

    let username = base;

    let counter = 1;

    while (
      await this.repository.isUsernameTaken(
        username
      )
    ) {
      username = `${base}${counter}`;

      counter++;

      if (counter > 100) {
        throw createError.internal(
          'Unable to generate unique username.'
        );
      }
    }

    return username;
  }

  /* -------------------------------------------------------------------------- */
  /*                          TEMP PASSWORD GENERATION                          */
  /* -------------------------------------------------------------------------- */

  private generateTemporaryPassword(): string {
    const chars =
      'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%';

    let password = '';

    for (let i = 0; i < 12; i++) {
      password += chars.charAt(
        Math.floor(
          Math.random() * chars.length
        )
      );
    }

    return password;
  }

  private toStaffSummary(
    staff: Staff
  ): StaffSummary {
    return {
      id: staff.id,
      staff_id_string: staff.staff_id_string,
      username: staff.username,
      first_name: staff.first_name,
      middle_name: staff.middle_name,
      last_name: staff.last_name,
      role: this.toStaffRole(staff.role),
      department: staff.department,
      is_active: staff.is_active ?? false,
      created_at: staff.created_at,
    };
  }

  private toStaffProfile(
    staff: Staff
  ): StaffProfile {
    return {
      id: staff.id,
      staff_id_string: staff.staff_id_string,
      username: staff.username,
      first_name: staff.first_name,
      middle_name: staff.middle_name,
      last_name: staff.last_name,
      full_name: [
        staff.first_name,
        staff.middle_name,
        staff.last_name,
      ]
        .filter(Boolean)
        .join(' '),
      role: this.toStaffRole(staff.role),
      email: staff.email,
      gender: staff.gender,
      photo_url: staff.photo_url,
      hire_date: staff.hire_date,
      department: staff.department,
      national_id: staff.national_id,
      must_change_password:
        staff.must_change_password ?? false,
      is_active: staff.is_active ?? false,
      created_at: staff.created_at,
      assignments: [],
    };
  }

  private toStaffRole(
    role: string
  ): StaffRole {
    return isValidStaffRole(role)
      ? role
      : 'teacher';
  }
}
