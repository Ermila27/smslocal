// modules/academic/types/state.types.ts
// State types for launch-center store (pure state, NO business logic)
import type { Phase } from '../config/academic.config';
import { PHASES } from './academic.types';

// Re-export Phase from config
export type { Phase };
export { PHASES };

// ==================== State Types ====================

export interface AcademicYearState {
  id: string;
  label: string;
  status: Phase;
  is_current: boolean;
  created_at?: string;
  updated_at?: string;
}

// Re-export from academic.types
export type {
  AcademicYear,
  AcademicYearStatus,
  AcademicYearRow,
  TermRow,
  SectionRow,
  SubjectRow,
  TermStatus,
} from './academic.types';

// SetupStatusData
export interface SetupStatusData {
  workingYear: AcademicYearState | null;
  activeYear: { id: string; label: string } | null;
  allYears: AcademicYearState[];

  stats: {
    termsCount: number;
    gradesCount: number;
    subjectsCount: number;
    schemesCount: number;
    mappingsCount: number;
    sectionsCount: number;
    studentsCount: number;
  };

  flags: {
    hasTerms: boolean;
    hasGrades: boolean;
    hasSubjects: boolean;
    hasSchemes: boolean;
    hasMappings: boolean;
    hasSections: boolean;
  };

  missing: string[];
}

// Backward compatibility type aliases
export type AcademicYearPhase = Phase;
export type SetupPhase = Phase;

// Backward compatibility - missing types that were used elsewhere
export type SetupStep = { id: string; label: string; status: string };
export type SetupStepStatus = 'pending' | 'in_progress' | 'completed' | 'locked';
export type PermissionLevel = 'none' | 'warn' | 'edit' | 'create' | 'full';

export interface GranularPermissions {
  canCreateYears: PermissionLevel;
  canEditYears: PermissionLevel;
  canCreateGrades: PermissionLevel;
  canEditGrades: PermissionLevel;
  canDeleteGrades: PermissionLevel;
  canCreateSubjects: PermissionLevel;
  canEditSubjects: PermissionLevel;
  canDeleteSubjects: PermissionLevel;
  canCreateSchemes: PermissionLevel;
  canEditSchemes: PermissionLevel;
  canDeleteSchemes: PermissionLevel;
  canCreateTerms: PermissionLevel;
  canEditTerms: PermissionLevel;
  canDeleteTerms: PermissionLevel;
  canCreateMappings: PermissionLevel;
  canEditMappings: PermissionLevel;
  canDeleteMappings: PermissionLevel;
  canCreateSections: PermissionLevel;
  canEditSections: PermissionLevel;
  canDeleteSections: PermissionLevel;
  canRegisterStudents: PermissionLevel;
  canAccessGradebook: PermissionLevel;
  canAccessAttendance: PermissionLevel;
  canAccessReports: PermissionLevel;
  canCreateStaff: PermissionLevel;
  canEditStaff: PermissionLevel;
}