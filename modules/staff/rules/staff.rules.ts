// modules/staff/rules/staff.rules.ts
import { createError } from '@/core/errors';

export const StaffRules = {
  ensureCanCreateAdmin(currentUserRole: string, targetRole: string): void {
    if (targetRole === 'admin' && currentUserRole !== 'admin') {
      throw createError.forbidden('Only administrators can create other admin accounts.');
    }
  },

  ensureValidRole(role: string): void {
    const validRoles = ['admin', 'registrar', 'teacher'] as const;
    if (!validRoles.includes(role as typeof validRoles[number])) {
      throw createError.validation('Invalid role. Role must be admin, registrar, or teacher.');
    }
  },

  ensureEthiopianNaming(firstName: string, middleName: string): void {
    if (!firstName || firstName.trim().length < 2) {
      throw createError.validation('First name is required and must be at least 2 characters.');
    }
    if (!middleName || middleName.trim().length < 2) {
      throw createError.validation('Middle name (father\'s name) is required.');
    }
  },

  validateNationalId(nationalId: string | null | undefined): void {
    if (nationalId && nationalId.length !== 16) {
      throw createError.validation('Ethiopian National ID must be exactly 16 digits.');
    }
    if (nationalId && !/^\d{16}$/.test(nationalId)) {
      throw createError.validation('National ID must contain only digits (0-9).');
    }
  },

  warnIfDeactivatingActiveStaff(isActive: boolean, hasAssignments: boolean): void {
    if (!isActive && hasAssignments) {
      console.warn('Warning: Deactivating a staff member who has active teaching assignments.');
    }
  },

  ensureAcademicYearExists(hasCurrentYear: boolean): void {
    if (!hasCurrentYear) {
      throw createError.businessRule('Cannot create staff until at least one academic year is set.');
    }
  },
};
