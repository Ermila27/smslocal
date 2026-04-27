// ==================== CORE TYPES ====================
export type Phase =
  | 'PLANNING'
  | 'REGISTRATION'
  | 'ACTIVE'
  | 'FINALIZED'
  | 'ARCHIVED';

export type Resource =
  | 'grades'
  | 'subjects'
  | 'schemes'
  | 'staff'
  | 'terms'
  | 'mappings'
  | 'sections'
  | 'registration'
  | 'gradebook'
  | 'attendance'
  | 'reports';

export type PermissionLevel = 'FULL' | 'WARN' | 'BLOCKED' | 'NONE';

export type Permission = {
  read: PermissionLevel;
  create: PermissionLevel;
  update: PermissionLevel;
  delete: PermissionLevel;
};

// ==================== CORE TYPES ====================

export type Scope = 'GLOBAL' | 'YEAR';

export type ModuleRule = {
  scope: Scope;

  // Phases where module is accessible (can open page)
  availableIn: Phase[];

  // Subset of availableIn → show warning (soft restriction)
  restrictedIn?: Phase[];
};

// ==================== MODULE RULES (SINGLE SOURCE OF TRUTH) ====================

export const MODULE_RULES: Record<Resource, ModuleRule> = {
  // ---------------- GLOBAL (always available) ----------------
  grades: {
    scope: 'GLOBAL',
    availableIn: ['PLANNING', 'REGISTRATION', 'ACTIVE', 'FINALIZED', 'ARCHIVED'],
  }, 
  subjects: {
    scope: 'GLOBAL',
    availableIn: ['PLANNING', 'REGISTRATION', 'ACTIVE', 'FINALIZED', 'ARCHIVED'],
  },
  schemes: {
    scope: 'GLOBAL',
    availableIn: ['PLANNING', 'REGISTRATION', 'ACTIVE', 'FINALIZED', 'ARCHIVED'],
  },
  staff: {
    scope: 'GLOBAL',
    availableIn: ['PLANNING', 'REGISTRATION', 'ACTIVE', 'FINALIZED', 'ARCHIVED'],
  },

  // ---------------- FOUNDATION ----------------
  terms: {
    scope: 'YEAR',
    availableIn: ['PLANNING', 'REGISTRATION', 'ACTIVE', 'FINALIZED'],
    restrictedIn: ['REGISTRATION', 'ACTIVE'], 
    // planning = clean create
    // registration = warn
    // active = read-only-ish
  },

  mappings: {
    scope: 'YEAR',
    availableIn: ['PLANNING', 'REGISTRATION', 'ACTIVE', 'FINALIZED'],
    restrictedIn: ['REGISTRATION', 'ACTIVE'],
  },

  // ---------------- STRUCTURE ----------------
  sections: {
    scope: 'GLOBAL',
    availableIn: ['PLANNING', 'REGISTRATION', 'ACTIVE', 'FINALIZED'],
    restrictedIn: [ 'ACTIVE'],
    // planning = early setup (warn)
    // registration = main phase (no restriction)
    // active = limited edits (warn)
  },

  registration: {
    scope: 'YEAR',
    availableIn: ['REGISTRATION', 'ACTIVE'],
    restrictedIn: ['ACTIVE'], 
    // registration = full
    // active = limited edits
  },

  // ---------------- OPERATIONS ----------------
  gradebook: {
    scope: 'YEAR',
    availableIn: ['ACTIVE', 'FINALIZED'],
    // no restriction → fully active during operation
  },

  attendance: {
    scope: 'YEAR',
    availableIn: ['ACTIVE', 'FINALIZED'],
  },

  reports: {
    scope: 'YEAR',
    availableIn: ['ACTIVE', 'FINALIZED', 'ARCHIVED'],
    restrictedIn: ['ARCHIVED'], // read-only context
  },
};

// ==================== PHASE PERMISSIONS (Institutional Protocols) ====================

export const PHASE_PERMISSIONS: Record<
  Phase,
  Record<Resource, Permission>
> = {
  PLANNING: {
    grades:       { read: 'FULL', create: 'FULL',    update: 'FULL',    delete: 'FULL' },
    subjects:     { read: 'FULL', create: 'FULL',    update: 'FULL',    delete: 'FULL' },
    schemes:      { read: 'FULL', create: 'FULL',    update: 'FULL',    delete: 'FULL' },
    staff:        { read: 'FULL', create: 'FULL',    update: 'FULL',    delete: 'FULL' },
    terms:        { read: 'FULL', create: 'FULL',    update: 'FULL',    delete: 'BLOCKED' },
    mappings:     { read: 'FULL', create: 'FULL',    update: 'FULL',    delete: 'BLOCKED' },
    sections:     { read: 'NONE', create: 'NONE',    update: 'NONE',    delete: 'NONE' },
    registration: { read: 'NONE', create: 'NONE',    update: 'NONE',    delete: 'NONE' },
    gradebook:    { read: 'NONE', create: 'NONE',    update: 'NONE',    delete: 'NONE' },
    attendance:   { read: 'NONE', create: 'NONE',    update: 'NONE',    delete: 'NONE' },
    reports:      { read: 'NONE', create: 'NONE',    update: 'NONE',    delete: 'NONE' },
  },

  REGISTRATION: {
    grades:       { read: 'FULL', create: 'WARN',    update: 'WARN',    delete: 'BLOCKED' },
    subjects:     { read: 'FULL', create: 'WARN',    update: 'WARN',    delete: 'BLOCKED' },
    schemes:      { read: 'FULL', create: 'WARN',    update: 'WARN',    delete: 'BLOCKED' },
    staff:        { read: 'FULL', create: 'FULL',    update: 'FULL',    delete: 'BLOCKED' },
    terms:        { read: 'FULL', create: 'WARN',    update: 'WARN',    delete: 'BLOCKED' },
    mappings:     { read: 'FULL', create: 'WARN',    update: 'WARN',    delete: 'BLOCKED' },
    sections:     { read: 'FULL', create: 'FULL',    update: 'FULL',    delete: 'BLOCKED' },
    registration: { read: 'FULL', create: 'FULL',    update: 'FULL',    delete: 'BLOCKED' },
    gradebook:    { read: 'NONE', create: 'NONE',    update: 'NONE',    delete: 'NONE' },
    attendance:   { read: 'NONE', create: 'NONE',    update: 'NONE',    delete: 'NONE' },
    reports:      { read: 'NONE', create: 'NONE',    update: 'NONE',    delete: 'NONE' },
  },

  ACTIVE: {
    grades:       { read: 'FULL', create: 'BLOCKED', update: 'WARN',    delete: 'BLOCKED' },
    subjects:     { read: 'FULL', create: 'BLOCKED', update: 'WARN',    delete: 'BLOCKED' },
    schemes:      { read: 'FULL', create: 'BLOCKED', update: 'WARN',    delete: 'BLOCKED' },
    staff:        { read: 'FULL', create: 'FULL',    update: 'FULL',    delete: 'BLOCKED' },
    terms:        { read: 'FULL', create: 'BLOCKED', update: 'BLOCKED', delete: 'BLOCKED' },
    mappings:     { read: 'FULL', create: 'BLOCKED', update: 'BLOCKED', delete: 'BLOCKED' },
    sections:     { read: 'FULL', create: 'WARN',    update: 'FULL',    delete: 'BLOCKED' },
    registration: { read: 'FULL', create: 'WARN',    update: 'WARN',    delete: 'BLOCKED' },
    gradebook:    { read: 'FULL', create: 'FULL',    update: 'FULL',    delete: 'BLOCKED' },
    attendance:   { read: 'FULL', create: 'FULL',    update: 'FULL',    delete: 'BLOCKED' },
    reports:      { read: 'FULL', create: 'FULL',    update: 'FULL',    delete: 'BLOCKED' },
  },

  FINALIZED: {
    grades:       { read: 'FULL', create: 'BLOCKED', update: 'BLOCKED', delete: 'BLOCKED' },
    subjects:     { read: 'FULL', create: 'BLOCKED', update: 'BLOCKED', delete: 'BLOCKED' },
    schemes:      { read: 'FULL', create: 'BLOCKED', update: 'BLOCKED', delete: 'BLOCKED' },
    staff:        { read: 'FULL', create: 'FULL',    update: 'FULL',    delete: 'BLOCKED' },
    terms:        { read: 'FULL', create: 'BLOCKED', update: 'BLOCKED', delete: 'BLOCKED' },
    mappings:     { read: 'FULL', create: 'BLOCKED', update: 'BLOCKED', delete: 'BLOCKED' },
    sections:     { read: 'FULL', create: 'BLOCKED', update: 'BLOCKED', delete: 'BLOCKED' },
    registration: { read: 'FULL', create: 'BLOCKED', update: 'BLOCKED', delete: 'BLOCKED' },
    gradebook:    { read: 'FULL', create: 'BLOCKED', update: 'BLOCKED', delete: 'BLOCKED' },
    attendance:   { read: 'FULL', create: 'BLOCKED', update: 'BLOCKED', delete: 'BLOCKED' },
    reports:      { read: 'FULL', create: 'FULL',    update: 'FULL',    delete: 'BLOCKED' },
  },

  ARCHIVED: {
    grades:       { read: 'FULL', create: 'NONE',    update: 'NONE',    delete: 'NONE' },
    subjects:     { read: 'FULL', create: 'NONE',    update: 'NONE',    delete: 'NONE' },
    schemes:      { read: 'FULL', create: 'NONE',    update: 'NONE',    delete: 'NONE' },
    staff:        { read: 'FULL', create: 'NONE',    update: 'NONE',    delete: 'NONE' },
    terms:        { read: 'FULL', create: 'NONE',    update: 'NONE',    delete: 'NONE' },
    mappings:     { read: 'FULL', create: 'NONE',    update: 'NONE',    delete: 'NONE' },
    sections:     { read: 'FULL', create: 'NONE',    update: 'NONE',    delete: 'NONE' },
    registration: { read: 'FULL', create: 'NONE',    update: 'NONE',    delete: 'NONE' },
    gradebook:    { read: 'FULL', create: 'NONE',    update: 'NONE',    delete: 'NONE' },
    attendance:   { read: 'FULL', create: 'NONE',    update: 'NONE',    delete: 'NONE' },
    reports:      { read: 'FULL', create: 'NONE',    update: 'NONE',    delete: 'NONE' },
  },
};
