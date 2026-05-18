import { redirect } from 'next/navigation';
import { createError } from '@/core/errors';

export const AuthRules = {
  /**
   * Defines the entry point for each role.
   */
  getHomeRoute(role: string): string {
    switch (role) {
      case 'admin':
        return '/admin';
      case 'teacher':
        return '/teacher/grading';
      case 'registrar':
        return '/registrar';
      default:
        return '/login';
    }
  },

  /**
   * Determines the final redirect path after login or during middleware checks.
   * Priority: mustChangePassword > Role-based Home Route
   */
  getRedirectPath(role: string, mustChangePassword: boolean): string {
    if (mustChangePassword) {
      return '/change-password';
    }
    return this.getHomeRoute(role);
  },

  /**
   * Enforcement rule for layouts/pages.
   */
  ensureRole(userRole: string, allowedRoles: string[]): void {
    if (!allowedRoles.includes(userRole)) {
      // In Server Components, we can use redirect()
      // In Actions/Services, we throw forbidden error
      throw createError.forbidden(`Access denied for role: ${userRole}`);
    }
  },

  /**
   * Server Component helper to enforce role access.
   */
  protectRoute(userRole: string, allowedRoles: string[]): void {
    if (!allowedRoles.includes(userRole)) {
      redirect('/login');
    }
  }
};
