// modules/academic/config/academic-policy.config.ts
/*academic-policy.config.ts

Answers:

Given a phase,
what workflow behavior is allowed?

Example:

mutable?
warning?
requires confirmation?

That is policy resolution.

STATE ENGINE

Produces:

phase = ACTIVE
POLICY CONFIG

Consumes:

ACTIVE

and returns:

{
  mutable: true,
  warning: ...
}

That separation is clean.

THIS IS NOW A CLEAN ARCHITECTURE

You now have:

Concern	Owner
System state	academic-state.engine
Workflow policy	academic-policy.config
Authorization	rbac.config
Business integrity	academic.rules
Database integrity	constraints + FK + unique indexes
*/

import { AcademicPhase } from "@/modules/academic/types/academic.types";

export type PolicyDomain =
  | 'curriculum'
  | 'enrollment'
  | 'teaching'
  | 'grading'; 

export interface PhasePolicy {
  /**
   * Can data be modified?
   */
  mutable: boolean;

  /**
   * UI warning message.
   * Used for banners, alerts, confirmation dialogs.
   */
  warning?: string;

  /**
   * Requires explicit user confirmation
   * before mutation.
   */
  requiresConfirmation?: boolean;
}

/**
 * ACADEMIC WORKFLOW POLICY
 *
 * This file controls:
 * - workflow mutability
 * - lifecycle restrictions
 * - UI warnings
 * - operational safety
 *
 * This file DOES NOT control:
 * - RBAC access
 * - detailed CRUD permissions
 * - business integrity rules
 *
 * Hard business enforcement belongs in:
 * academic.rules.ts + service layer.
 */

export const ACADEMIC_POLICY: Record<
  PolicyDomain,
  Partial<
    Record<AcademicPhase, PhasePolicy>
  >
> = {
  /* ---------------------------------------------------------------------- */
  /*                              CURRICULUM                                */
  /* ---------------------------------------------------------------------- */
  /**
   * Includes:
   * - grade subject mappings
   * - curriculum planning
   * - assessment linkage
   *
   * Does NOT include:
   * - global grades
   * - global subjects
   * - staff
   */

  curriculum: {
    PLANNING: {
      mutable: true,
    },

    REGISTRATION: {
      mutable: true,

      warning:
        'Curriculum changes during registration may affect enrollment and section planning.',
    },

    ACTIVE: {
      mutable: true,

      requiresConfirmation: true,

      warning:
        'Curriculum changes during active teaching may affect grading and reports.',
    },

    FINALIZED: {
      mutable: false,
    },

    ARCHIVED: {
      mutable: false,
    },
  },

  /* ---------------------------------------------------------------------- */
  /*                              ENROLLMENT                                */
  /* ---------------------------------------------------------------------- */
  /**
   * Includes:
   * - sections
   * - enrollments
   * - guardians
   * - student placement
   */

  enrollment: {
    REGISTRATION: {
      mutable: true,
    },

   
    
    ACTIVE: {
      mutable: true,

      requiresConfirmation: true,

      warning:
        'Late enrollment changes may affect attendance and grading consistency.',
    },

    FINALIZED: {
      mutable: false,
    },

    ARCHIVED: {
      mutable: false,
    },
  },

  /* ---------------------------------------------------------------------- */
  /*                               TEACHING                                 */
  /* ---------------------------------------------------------------------- */
  /**
   * Includes:
   * - teacher assignments
   * - teaching workload allocation
   */

  teaching: {
    REGISTRATION: {
      mutable: true,
    },

    ACTIVE: {
      mutable: true,

      requiresConfirmation: true,

      warning:
        'Changing teachers during an active term may affect marks and reporting.',
    },

    FINALIZED: {
      mutable: false,
    },

    ARCHIVED: {
      mutable: false,
    },
  },

  /* ---------------------------------------------------------------------- */
  /*                                GRADING                                 */
  /* ---------------------------------------------------------------------- */
  /**
   * Includes:
   * - marks
   * - assessments
   * - report calculations
   */

  grading: {
    ACTIVE: {
      mutable: true,
    },

    FINALIZED: {
      mutable: false,

      warning:
        'Finalized grading periods are locked from modification.',
    },

    ARCHIVED: {
      mutable: false,
    },
  },
};

/* -------------------------------------------------------------------------- */
/*                                   HELPERS                                  */
/* -------------------------------------------------------------------------- */

export function getPhasePolicy(
  domain: PolicyDomain,
  phase: AcademicPhase
): PhasePolicy {
  /**
   * SAFE DEFAULT:
   * If phase policy missing,
   * system becomes readonly.
   */

  return (
    ACADEMIC_POLICY[domain][phase] ?? {
      mutable: false,
    }
  );
}

export function isDomainMutable(
  domain: PolicyDomain,
  phase: AcademicPhase
): boolean {
  return getPhasePolicy(domain, phase)
    .mutable;
}