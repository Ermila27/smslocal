// modules/academic/rules/truth.engine.ts

import type { AcademicYear } from '../types/academic.types';
import type { Resource, Permission } from '../config/academic.config';
import type { Phase } from '../config/academic.config';
import { PHASE_PERMISSIONS } from '../config/academic.config';
// ================= TYPES =================
// modules/academic/rules/phase.engine.ts


const STATUS_TO_PHASE: Record<string, Phase> = {
  PLANNING: 'PLANNING',
  REGISTRATION: 'REGISTRATION',
  ACTIVE: 'ACTIVE',
  FINALIZED: 'FINALIZED',
  ARCHIVED: 'ARCHIVED',
};


interface GlobalCounts {
  gradesCount: number;
  subjectsCount: number;
  schemesCount: number;
}

interface YearCounts {
  termsCount: number;
  mappingsCount: number;
  sectionsCount: number;
}

interface EvaluateInput {
  year: AcademicYear | null;
  global: GlobalCounts;
  yearData: YearCounts;
}

export interface EvaluatedSystem {
  phase: string | null;
  globalReady: boolean;
  yearReady: boolean;

  permissions: Record<Resource, Permission>;

  blockers: {
    global: string[];
    year: string[];
  };
}

// ================= HELPERS =================

export function getPhasePermissions(
  phase: Phase
): Record<Resource, Permission> {
  return PHASE_PERMISSIONS[phase];
}

export function getYearPhase(year: AcademicYear | null): Phase | null {
  if (!year) return null;

  const phase = STATUS_TO_PHASE[year.status];

  // 🚫 unknown status → fail safe (not undefined chaos)
  if (!phase) return null;

  return phase;
}
function createEmptyPermissions(): Record<Resource, Permission> {
  const empty: Permission = {
    read: 'NONE',
    create: 'NONE',
    update: 'NONE',
    delete: 'NONE',
  };

  const full: Permission = {
    read: 'FULL',
    create: 'FULL',
    update: 'FULL',
    delete: 'FULL',
  };

  return {
    // Global resources get FULL access so user can start building foundation
    grades: { ...full },
    subjects: { ...full },
    schemes: { ...full },
    staff: { ...full },

    // Year-scoped resources are locked until a year is created
    terms: { ...empty },
    mappings: { ...empty },
    registration: { ...empty },
    gradebook: { ...empty },
    attendance: { ...empty },
    reports: { ...empty },
    assignments: { ...empty },
  };
}

function clonePermissions(
  base: Record<Resource, Permission>
): Record<Resource, Permission> {
  const copy = {} as Record<Resource, Permission>;

  for (const key in base) {
    copy[key as Resource] = { ...base[key as Resource] };
  }

  return copy;
}

// ================= ENGINE =================

export function evaluateSystem(input: EvaluateInput): EvaluatedSystem {
  const { year, global, yearData } = input;

  // ---------- PHASE ----------
  const phase = getYearPhase(year);

  // ---------- READINESS (defensive checks) ----------
  const globalReady =
    (global?.gradesCount ?? 0) > 0 &&
    (global?.subjectsCount ?? 0) > 0 &&
    (global?.schemesCount ?? 0) > 0;

  const yearReady =
    (yearData?.termsCount ?? 0) > 0 &&
    (yearData?.mappingsCount ?? 0) > 0;

  // ---------- BASE PERMISSIONS ----------
  const basePermissions = phase
    ? getPhasePermissions(phase)
    : createEmptyPermissions();

  const permissions = clonePermissions(basePermissions);

  // ---------- GLOBAL SAFETY ----------
  if (!globalReady) {
    const affected: Resource[] = ['terms', 'mappings'];

    affected.forEach((res) => {
      if (permissions[res]) {
        permissions[res] = {
          read: permissions[res].read, // keep visibility
          create: 'NONE',
          update: 'NONE',
          delete: 'NONE',
        };
      }
    });
  }

  // ---------- YEAR SAFETY ----------
  if (!yearReady) {
    const affected: Resource[] = ['gradebook', 'attendance', 'reports'];

    affected.forEach((res) => {
      permissions[res] = {
        read: permissions[res].read,
        create: 'NONE',
        update: 'NONE',
        delete: 'NONE',
      };
    });
  }

  // ---------- BLOCKERS ----------
  const blockers = {
    global: [] as string[],
    year: [] as string[],
  };

  if (global.gradesCount === 0) blockers.global.push('grades');
  if (global.subjectsCount === 0) blockers.global.push('subjects');
  if (global.schemesCount === 0) blockers.global.push('schemes');

  if (yearData.termsCount === 0) blockers.year.push('terms');
  if (yearData.mappingsCount === 0) blockers.year.push('mappings');
  if (yearData.sectionsCount === 0) blockers.year.push('sections');

  // ---------- FINAL ----------
  return {
    phase,
    globalReady,
    yearReady,
    permissions,
    blockers,
  };
}

// ================= HELPERS =================

export function withYear(path: string, yearId: string): string {
  if (!yearId) return path;
  const separator = path.includes('?') ? '&' : '?';
  return `${path}${separator}yearId=${yearId}`;
}









