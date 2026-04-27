// modules/academic/ui/module-ui-state.ts
// UI presentation layer - strict presentation mapping
// ⚠️ NO BUSINESS LOGIC HERE - strictly maps Truth Engine output to UI details

import type { Resource, Permission } from "../config/academic.config";
import type { ModuleAccessState, EvaluatedSystem, EvaluatedModule } from "../rules/truth.engine";

// ==================== TYPES ====================

export interface ModuleDisplayState {
  state: ModuleAccessState;
  badge?: string;
  badgeColor?: string;
  message?: string;
  ctaDisabled: boolean;
  isWarning?: boolean;
  route?: string;
}

// ==================== STATIC UI PROPERTIES ====================

export const MODULE_ROUTES: Record<Resource, string> = {
  grades: "/admin/academic/structure/grades",
  subjects: "/admin/academic/setup/subjects",
  schemes: "/admin/academic/assessments/schemes",
  staff: "/admin/staff",
  terms: "/admin/academic/setup/terms",
  mappings: "/admin/academic/curriculum/grade-subjects",
  sections: "/admin/academic/structure/sections",
  registration: "/admin/students/new",
  gradebook: "/admin/gradebook",
  attendance: "/admin/attendance",
  reports: "/admin/reports",
};

export const MODULE_BADGES: Partial<
  Record<Resource, { label: string; color: string }>
> = {
  grades: { label: "Global", color: "bg-blue-100 text-blue-700" },
  subjects: { label: "Global", color: "bg-blue-100 text-blue-700" },
  schemes: { label: "Global", color: "bg-blue-100 text-blue-700" },
  staff: { label: "Global", color: "bg-blue-100 text-blue-700" },
  gradebook: { label: "Core", color: "bg-emerald-100 text-emerald-700" },
  reports: { label: "Reports", color: "bg-purple-100 text-purple-700" },
};

// ==================== MAIN MAPPER ====================

export function buildModuleUIState(
  moduleId: Resource,
  engineState: EvaluatedSystem | null,
): ModuleDisplayState {
  // Extract truth from the evaluated engine
  if (!engineState) {
    return {
      state: "locked",
      message: "Initialising...",
      ctaDisabled: true,
    };
  }

  const evaluatedModule = (engineState.modules as any)[moduleId] as EvaluatedModule;
  const permissions = (engineState.permissions as any)[moduleId] as Permission;

  // Fallback if somehow missing
  if (!evaluatedModule || !permissions) {
    return {
      state: "locked",
      message: "Unknown module",
      ctaDisabled: true,
    };
  }

  const { state, reason } = evaluatedModule;
  const route = MODULE_ROUTES[moduleId];
  const badge = MODULE_BADGES[moduleId];

  // PRIMARY ACTION POLICY (We use 'create' as the signal for main CTA readiness)
  const policyLevel = permissions.create;

  if (state === "locked") {
    return {
      state: "locked",
      badge: "Locked",
      badgeColor: "bg-slate-100 text-slate-500",
      message: reason || "Locked in this phase",
      route,
      ctaDisabled: true,
    };
  }

  if (state === "restricted" || policyLevel === 'WARN') {
    return {
      state: "restricted",
      badge: policyLevel === 'WARN' ? "Protocol Warning" : "Limited",
      badgeColor: "bg-amber-100 text-amber-700",
      message: reason || "Action requires institutional refinement",
      isWarning: policyLevel === 'WARN',
      route,
      ctaDisabled: policyLevel === 'BLOCKED', 
    };
  }

  // available
  return {
    state: "available",
    badge: badge?.label || "Ready",
    badgeColor: badge?.color || "bg-emerald-100 text-emerald-700",
    message: "Ready",
    route,
    ctaDisabled: policyLevel === 'BLOCKED',
  };
}

// ================= EXPORTS =================

export function getAllModulesState(
  engineState: EvaluatedSystem | null,
): Array<{ moduleId: Resource; displayState: ModuleDisplayState }> {
  if (!engineState) return [];

  const modules = Object.keys(engineState.modules) as Resource[];

  return modules.map((moduleId) => ({
    moduleId,
    displayState: buildModuleUIState(moduleId, engineState),
  }));
}
