import { MODULE_RULES, PHASE_PERMISSIONS } from '../config/academic.config';
import type { Phase, Resource, Permission } from '../config/academic.config';
import type { AcademicYear } from '../types/academic.types';

// ==================== INPUT TYPES ====================

// Global (system-wide, not tied to year)
export interface GlobalStats {
  gradesCount: number;
  subjectsCount: number;
  schemesCount: number;
  // Derived booleans
  hasAnyGrades: boolean;
  hasAnySubjects: boolean;
  hasAnySchemes: boolean;
}

// System state (not tied to UI selection)
export interface SystemState {
  allYears: AcademicYear[];
  hasAnyYear: boolean;
  hasActiveYear: boolean;
}

// Year-specific setup flags
export interface YearSetupFlags {
  hasTerms: boolean;
  hasMappings: boolean;
  hasSections: boolean;
  termsCount: number;
  mappingsCount: number;
  sectionsCount: number;
}

// Final input to engine - includes SYSTEM state
export interface GuidanceInput {
  year: AcademicYear | null;        // UI selected year
  system: SystemState;              // System-level state
  global: GlobalStats;
  yearFlags?: YearSetupFlags;
}

// Output
export interface GuidanceStep {
  id: string;
  title: string;
  message: string;
  action: {
    label: string;
    href: string;
  };
  priority: number;
}

export type ModuleAccessState = 'available' | 'restricted' | 'locked';

export interface EvaluatedModule {
  state: ModuleAccessState;
  reason?: string;
}

export interface SystemMetadata {
  termsCount: number;
  gradesCount: number;
  subjectsCount: number;
  schemesCount: number;
  mappingsCount: number;
  sectionsCount: number;
  studentsCount: number;
  hasAnyGrades: boolean;
  hasAnySubjects: boolean;
  hasAnySchemes: boolean;
}

export interface EvaluatedSystem {
  phase: Phase;
  metadata: SystemMetadata;
  globalReady: boolean;
  yearReady: boolean;
  guidance: GuidanceStep | null;
  modules: Record<Resource, EvaluatedModule>;
  permissions: Record<Resource, Permission>;
}

// ==================== CORE HELPERS ====================

export function getYearPhase(year: AcademicYear | null): Phase {
  if (!year) return 'PLANNING' as Phase;
  const s = year.status;
  if (s === 'SETUP') return 'PLANNING' as Phase;
  if (s === 'INTAKE') return 'REGISTRATION' as Phase;
  if (s === 'OPERATIONS') return 'ACTIVE' as Phase;
  return s as Phase;
}

function withYear(path: string, yearId?: string) {
  if (!yearId) return path;
  return `${path}?yearId=${yearId}`;
}

export function deriveGlobalReady(global: GlobalStats | null): boolean {
  if (!global) return false;
  return global.hasAnyGrades && global.hasAnySubjects && global.hasAnySchemes;
}

export function deriveYearReady(yearFlags?: YearSetupFlags | null): boolean {
  if (!yearFlags) return false;
  return yearFlags.hasTerms && yearFlags.hasMappings;
}

// ==================== SINGLE TRUTH EVALUATOR ====================

export function evaluateSystem(input: GuidanceInput): EvaluatedSystem {
  const { year, system, global, yearFlags } = input;
  const phase = getYearPhase(year);
  const globalReady = deriveGlobalReady(global);
  const yearReady = deriveYearReady(yearFlags);

  // 1. Navigation Guidance (Smart guidance engine)
  const guidance = getSmartGuidance(input, phase, globalReady, yearReady);

  // 2. Module Truth Logic (Phase + Readiness + Scope blocks)
  const modules = {} as Record<Resource, EvaluatedModule>;
  const permissions = {} as Record<Resource, Permission>;

  for (const [resKey, rule] of Object.entries(MODULE_RULES)) {
    const resource = resKey as Resource;
    const isAvailableInPhase = rule.availableIn.includes(phase);
    const isRestrictedInPhase = rule.restrictedIn?.includes(phase) ?? false;
    
    let accessState: ModuleAccessState = 'available';
    let reason: string | undefined = undefined;

    // A. Scope Rules
    if (rule.scope === 'YEAR' && !year) {
      accessState = 'locked';
      reason = 'Select an academic year to continue';
    } 
    // B. Phase Rules
    else if (!isAvailableInPhase) {
      accessState = 'locked';
      reason = `Available in: ${rule.availableIn.join(', ')}`;
    }
    // C. Phase Restrictions
    else if (isRestrictedInPhase) {
      accessState = 'restricted';
      reason = 'Limited access in this phase';
    }

    modules[resource] = { state: accessState, reason };

    // D. Permissions evaluation (The Policy Guidance)
    const basePermissions = PHASE_PERMISSIONS[phase][resource];
    
    if (accessState === 'locked') {
       permissions[resource] = { read: 'NONE', create: 'NONE', update: 'NONE', delete: 'NONE' };
    } else {
       // We inherit the base permissions from the phase policy
       permissions[resource] = { ...basePermissions };

       // Final refinement: if restricted but policy is FULL, we downgrade to WARN
       if (accessState === 'restricted') {
         if (permissions[resource].create === 'FULL') permissions[resource].create = 'WARN';
         if (permissions[resource].update === 'FULL') permissions[resource].update = 'WARN';
       }
    }
  }

  // E. Dynamic Overrides based on Readiness
  // If global not ready, block year setup
  if (!globalReady) {
    if (modules.terms) { modules.terms.state = 'locked'; modules.terms.reason = 'Complete Global Setup first (Grades, Subjects, Schemes)'; permissions.terms.create = 'BLOCKED'; }
    if (modules.mappings) { modules.mappings.state = 'locked'; modules.mappings.reason = 'Complete Global Setup first'; permissions.mappings.create = 'BLOCKED'; }
    if (modules.sections) { modules.sections.state = 'locked'; modules.sections.reason = 'Complete Global Setup first'; permissions.sections.create = 'BLOCKED'; }
  } else if (!yearReady && ruleScopeIsYear(modules)) {
    // If year setup not ready, warn/restrict registrations and ops
    if (modules.registration && modules.registration.state === 'available') {
      modules.registration.state = 'restricted';
      modules.registration.reason = 'Complete Terms and Mapping first';
    }
    if (modules.sections && modules.sections.state === 'available') {
      modules.sections.state = 'restricted';
      modules.sections.reason = 'Typically sections are created after terms and mappings';
    }
  }

  return {
    phase,
    metadata: {
      termsCount: yearFlags?.termsCount ?? 0,
      gradesCount: global.gradesCount,
      subjectsCount: global.subjectsCount,
      schemesCount: global.schemesCount,
      mappingsCount: yearFlags?.mappingsCount ?? 0,
      sectionsCount: yearFlags?.sectionsCount ?? 0,
      studentsCount: 0, // Injected by provider if needed
      hasAnyGrades: global.hasAnyGrades,
      hasAnySubjects: global.hasAnySubjects,
      hasAnySchemes: global.hasAnySchemes,
    },
    globalReady,
    yearReady,
    guidance,
    modules,
    permissions,
  };
}

function ruleScopeIsYear(modules: Record<string, any>) {
  return true; // Used above for block checking
}

function getSmartGuidance(input: GuidanceInput, phase: Phase, globalReady: boolean, yearReady: boolean): GuidanceStep | null {
  const { year, system, global, yearFlags } = input;
  const { hasAnyYear } = system;

  if (!hasAnyYear) {
    return { id: 'create_year', title: 'Initialize System', message: 'Create your first academic year to begin.', action: { label: 'CREATE_YEAR', href: '/admin/academic/setup/years' }, priority: 1 };
  }
  if (!global.hasAnyGrades) {
    return { id: 'setup_grades', title: 'Setup Grades Required', message: 'Define grade levels (KG–12).', action: { label: 'SETUP_GRADES', href: '/admin/academic/structure/grades' }, priority: 2 };
  }
  if (!global.hasAnySubjects) {
    return { id: 'setup_subjects', title: 'Setup Subjects Required', message: 'Create your subject catalog.', action: { label: 'ADD_SUBJECTS', href: '/admin/academic/setup/subjects' }, priority: 3 };
  }
  if (!global.hasAnySchemes) {
    return { id: 'setup_schemes', title: 'Setup Assessment Schemes Required', message: 'Define grading policies.', action: { label: 'CREATE_SCHEMES', href: '/admin/academic/assessments/schemes' }, priority: 4 };
  }

  const activeYear = system.allYears.find(y => y.status === 'ACTIVE');
  const contextYear = year || activeYear;
  
  if (!contextYear) {
    return { id: 'select_year', title: 'Context Missing', message: 'Select or create an academic year to continue setup workflows.', action: { label: 'MANAGE_YEARS', href: '/admin/academic/setup/years' }, priority: 5 };
  }

  const yearId = contextYear.id;

  if (!yearFlags?.hasTerms && phase !== 'ACTIVE') {
    return { id: 'setup_terms', title: `${contextYear.label}: Define Terms`, message: 'Set academic term structure before curriculum mapping.', action: { label: 'SETUP_TERMS', href: withYear('/admin/academic/setup/terms', yearId) }, priority: 5 };
  }
  if (!yearFlags?.hasMappings && phase !== 'ACTIVE') {
    return { id: 'setup_mappings', title: `${contextYear.label}: Curriculum Mapping`, message: 'Link grades to subjects with schemes.', action: { label: 'MAP_CURRICULUM', href: withYear('/admin/academic/curriculum/grade-subjects', yearId) }, priority: 6 };
  }
  if (!yearFlags?.hasSections && (phase === 'PLANNING' || phase === 'REGISTRATION')) {
    return { id: 'setup_sections', title: `${contextYear.label}: Create Sections`, message: 'Organize students into class sections.', action: { label: 'CREATE_SECTIONS', href: withYear('/admin/academic/structure/sections', yearId) }, priority: 7 };
  }

  if (phase === 'PLANNING' && !yearReady) {
    return { id: 'complete_setup', title: `${contextYear.label}: Complete Setup`, message: 'Finish year setup before opening registration.', action: { label: 'COMPLETE_SETUP', href: withYear('/admin/academic/setup/terms', yearId) }, priority: 8 };
  }
  if (phase === 'PLANNING' && yearReady) {
    return { id: 'open_registration', title: `${contextYear.label}: Ready for Registration`, message: 'Foundation complete. You can now open student registration.', action: { label: 'OPEN_REGISTRATION', href: '/admin/academic/setup/years' }, priority: 8 };
  }
  if (phase === 'REGISTRATION') {
    return { id: 'registration_open', title: `${contextYear.label}: Registration Open`, message: 'Enroll students and create sections.', action: { label: 'REGISTER_STUDENTS', href: withYear('/admin/students/new', yearId) }, priority: 9 };
  }
  if (phase === 'ACTIVE') {
    return { id: 'run_operations', title: `${contextYear.label}: Operations Active`, message: 'Manage daily operations: attendance, grading.', action: { label: 'GO_TO_OPERATIONS', href: '/admin/gradebook' }, priority: 10 };
  }
  if (phase === 'FINALIZED') {
    return { id: 'review_reports', title: `${contextYear.label}: Year Finalized`, message: 'Review reports and academic results.', action: { label: 'VIEW_REPORTS', href: '/admin/reports' }, priority: 11 };
  }
  if (phase === 'ARCHIVED') {
    return { id: 'archived_view', title: `${contextYear.label}: Archived (Read-Only)`, message: 'This academic year is archived.', action: { label: 'VIEW_REPORTS', href: '/admin/reports' }, priority: 12 };
  }

  return null;
}

// ==================== LEGACY EXPORT COMPATIBILITY ====================
// These are heavily exported to launch-center.store.ts, so we maintain them wrapping evaluateSystem loosely or locally.

export function getPermissions(year: AcademicYear | null): Record<Resource, Permission> {
  const dummyEvaluated = evaluateSystem({
    year, 
    system: { allYears: year ? [year] : [], hasAnyYear: !!year, hasActiveYear: year?.status === 'ACTIVE' },
    global: { gradesCount: 1, subjectsCount: 1, schemesCount: 1, hasAnyGrades: true, hasAnySubjects: true, hasAnySchemes: true },
    yearFlags: { hasTerms: true, hasMappings: true, hasSections: true, termsCount: 1, mappingsCount: 1, sectionsCount: 1 }
  });
  return dummyEvaluated.permissions;
}

export function can(year: AcademicYear | null, resource: Resource, action: 'read' | 'create' | 'update' | 'delete'): boolean {
  const perms = getPermissions(year);
  const level = perms[resource]?.[action] ?? 'NONE';
  return level === 'FULL' || level === 'WARN';
}
