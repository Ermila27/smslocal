// modules/academic/config/rbac.config.ts

export type Role =
  | 'admin'
  | 'registrar'
  | 'teacher';

export type Resource =
  | 'staff'
  | 'students'
  | 'academic_years'
  | 'curriculum'
  | 'enrollment'
  | 'teaching'
  | 'grading'
  | 'reports';

/**
 * DOMAIN ACCESS ONLY
 *
 * This file answers:
 * "Which role can access which operational domain?"
 *
 * It DOES NOT control:
 * - CRUD permissions
 * - academic phase restrictions
 * - workflow mutability
 * - business validation
 *
 * Those belong to:
 * - academic-policy.config.ts
 * - academic.rules.ts
 * - service layer
 */

export const ROLE_ACCESS: Record<
  Role,
  Resource[]
> = {
  admin: [
    'staff',
    'students',
    'academic_years',

    'curriculum',
    'enrollment',
    'teaching',
    'grading',
    'reports',
  ],

  registrar: [
    'students',

    'enrollment',

    'reports',
  ],

  teacher: [
    'grading',
  ],
};

/* -------------------------------------------------------------------------- */
/*                                   HELPERS                                  */
/* -------------------------------------------------------------------------- */

export function canAccessResource(
  role: Role,
  resource: Resource
): boolean {
  return ROLE_ACCESS[role].includes(
    resource
  );
}