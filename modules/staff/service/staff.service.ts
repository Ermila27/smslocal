// modules/staff/service/staff.service.ts
import { StaffRules } from '../rules/staff.rules';
import { staffValidation } from '../validation/staff.schema';
import type { CreateStaffDto, CreateStaffResponse, StaffRow } from '../types/staff.types';
import type { IStaffRepository, PaginatedResult } from '../repository/staff.repository.interface';
import { supabaseAdmin } from '@/infrastructure/supabase/admin';
import { handleError, AppError, createError } from '@/core/errors';

export class StaffService {
  constructor(private repository: IStaffRepository) {}

  async createStaff(dto: CreateStaffDto): Promise<CreateStaffResponse> {
    let authUserId: string | null = null;

    try {
      const validated = staffValidation.createStaff.parse(dto);

      StaffRules.ensureEthiopianNaming(validated.first_name, validated.middle_name);
      StaffRules.ensureValidRole(validated.role);
      
      if (validated.national_id) {
        StaffRules.validateNationalId(validated.national_id);
      }

      const username = await this.generateUniqueUsername(
        validated.first_name,
        validated.last_name
      );

      const tempPassword = this.generateTemporaryPassword();
      const email = `${username}@school.local`;

      const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
        email,
        password: tempPassword,
        email_confirm: true,
        user_metadata: {
          role: validated.role,
          must_change_password: true,
        },
      });

      if (authError || !authData?.user) {
        const errorMsg = authError?.message || 'Unknown auth error';
        
        if (errorMsg.toLowerCase().includes('already been registered') || 
            errorMsg.toLowerCase().includes('already exists')) {
          throw createError.conflict(
            `A user with email ${email} already exists. Please contact support.`
          );
        }
        
        throw createError.internal(`Auth creation failed: ${errorMsg}`);
      }

      authUserId = authData.user.id;

      try {
        const staffData = {
          user_id: authData.user.id,
          username: username,
          first_name: validated.first_name.trim(),
          middle_name: validated.middle_name.trim(),
          last_name: validated.last_name.trim(),
          role: validated.role,
          department: validated.department?.trim() || null,
          national_id: validated.national_id?.trim() || null,
          must_change_password: true,
          is_active: true,
        };

        const staff = await this.repository.create(staffData);

        return {
          success: true,
          staff,
          temporaryPassword: tempPassword,
          username: username,
          message: `Staff "${username}" created successfully. Provide the temporary password to the staff member.`,
        };

      } catch (dbError) {
        await supabaseAdmin.auth.admin.deleteUser(authUserId);
        throw dbError;
      }

    } catch (error: unknown) {
      const errorResult = handleError(error);
      return {
        success: false,
        error: errorResult,
        message: errorResult.message,
      };
    }
  }

  async getAllStaff(role?: 'admin' | 'registrar' | 'teacher'): Promise<StaffRow[]> {
    return this.repository.getAll(role);
  }

  async getStaffById(id: string): Promise<StaffRow | null> {
    return this.repository.findById(id);
  }

  async updateStaff(id: string, data: Partial<StaffRow>): Promise<StaffRow> {
    return this.repository.update(id, data);
  }

  async deactivateStaff(id: string): Promise<void> {
    return this.repository.softDelete(id);
  }

  async getPaginated(options: {
    page: number;
    pageSize: number;
    role?: 'admin' | 'registrar' | 'teacher';
    search?: string;
    includeInactive?: boolean;
  }): Promise<PaginatedResult<StaffRow>> {
    return this.repository.getPaginated(options);
  }

  private async generateUniqueUsername(firstName: string, lastName: string): Promise<string> {
    const base = `${firstName.toLowerCase()}.${lastName.toLowerCase()}`.replace(/[^a-z0-9.]/g, '');

    let username = base;
    let counter = 1;

    while (await this.repository.isUsernameTaken(username)) {
      username = `${base}${counter}`;
      counter++;
      if (counter > 100) {
        throw createError.internal('Unable to generate unique username after 100 attempts');
      }
    }

    return username;
  }

  private generateTemporaryPassword(): string {
    const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const lowercase = 'abcdefghijklmnopqrstuvwxyz';
    const numbers = '0123456789';
    const symbols = '!@#$%^&*';
    const allChars = uppercase + lowercase + numbers + symbols;

    let password = '';
    password += uppercase.charAt(Math.floor(Math.random() * uppercase.length));
    password += lowercase.charAt(Math.floor(Math.random() * lowercase.length));
    password += numbers.charAt(Math.floor(Math.random() * numbers.length));
    password += symbols.charAt(Math.floor(Math.random() * symbols.length));

    for (let i = 4; i < 14; i++) {
      password += allChars.charAt(Math.floor(Math.random() * allChars.length));
    }

    return password.split('').sort(() => Math.random() - 0.5).join('');
  }
}
