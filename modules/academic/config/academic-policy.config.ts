export type PolicyDomain =
  | 'curriculum'
  | 'enrollment'
  | 'teaching'
  | 'grading';

export interface PhasePolicy {
  /**
   * Can ANY mutation happen in this phase?
   */
  mutable: boolean;

  /**
   * Soft UI message only (not business logic)
   */
  warning?: string;

  /**
   * Require confirmation in UI
   */
  requiresConfirmation?: boolean;

  /**
   * UI-level restriction hints only
   * (NOT business enforcement)
   */
  uiHints?: string[];
}


export const ACADEMIC_POLICY = {
  curriculum: {
    PLANNING: { mutable: true },
    REGISTRATION: { mutable: true },
    ACTIVE: {
      mutable: true,
      requiresConfirmation: true,
      warning: "Curriculum changes may affect ongoing grading"
    },
    FINALIZED: { mutable: false },
    ARCHIVED: { mutable: false },
  },

  enrollment: {
    REGISTRATION: { mutable: true },
    ACTIVE: {
      mutable: true,
      requiresConfirmation: true
    },
    FINALIZED: { mutable: false },
    ARCHIVED: { mutable: false },
  },

  teaching: {
    REGISTRATION: { mutable: true },
    ACTIVE: {
      mutable: true,
      requiresConfirmation: true
    },
    FINALIZED: { mutable: false },
    ARCHIVED: { mutable: false },
  },

  grading: {
    ACTIVE: { mutable: true },
    FINALIZED: { mutable: false },
    ARCHIVED: { mutable: false },
  },
} as const;

export function getPhasePolicy(
  domain: keyof typeof ACADEMIC_POLICY,
  phase: string,
): PhasePolicy {
  return (ACADEMIC_POLICY[domain] as Record<string, PhasePolicy | undefined>)[phase] ?? { mutable: false };
}

export function isDomainMutable(
  domain: keyof typeof ACADEMIC_POLICY,
  phase: string,
): boolean {
  return getPhasePolicy(domain, phase).mutable;
}