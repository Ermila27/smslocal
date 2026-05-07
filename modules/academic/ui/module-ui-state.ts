import type { EvaluatedSystem } from '@/modules/academic/rules/truth.engine';
import { resolveAccess } from '@/lib/access-resolver';
import type { Resource } from '@/modules/academic/config/academic.config';

export type ModuleState = {
  moduleId: Resource;
  state: 'available' | 'restricted' | 'locked';
  ctaDisabled: boolean;
};

export function getModuleState(
  system: EvaluatedSystem | null,
  resource: Resource
): ModuleState {
  // Return locked state if system is null
  if (!system) {
    return {
      moduleId: resource,
      state: 'locked',
      ctaDisabled: true,
    };
  }

  const permission = system.permissions[resource];

  const readAccess = resolveAccess(permission, 'read');

  if (readAccess === 'BLOCK') {
    return {
      moduleId: resource,
      state: 'locked',
      ctaDisabled: true,
    };
  }

  if (readAccess === 'WARN') {
    return {
      moduleId: resource,
      state: 'restricted',
      ctaDisabled: false,
    };
  }

  return {
    moduleId: resource,
    state: 'available',
    ctaDisabled: false,
  };
}

export function getAllModulesState(system: EvaluatedSystem) {
  const resources: Resource[] = [
    'grades',
    'subjects',
    'schemes',
    'staff',
    'terms',
    'mappings',
    'registration',
    'gradebook',
    'attendance',
    'reports',
    'assignments',
  ];

  return resources.map((res) => getModuleState(system, res));
}

// ==================== BUILD MODULE UI STATE ====================

export function buildModuleUIState(
  moduleId: Resource,
  engineState: EvaluatedSystem | null,
) {
  if (!engineState) {
    return {
      state: 'locked' as const,
      message: 'Initialising...',
      ctaDisabled: true,
    };
  }

  const permission = engineState.permissions[moduleId];
  const readAccess = resolveAccess(permission, 'read');
  const createAccess = resolveAccess(permission, 'create');

  if (!permission) {
    return {
      state: 'locked' as const,
      message: 'Unknown module',
      ctaDisabled: true,
    };
  }

  let state: 'available' | 'restricted' | 'locked';
  if (readAccess === 'BLOCK') {
    state = 'locked';
  } else if (readAccess === 'WARN') {
    state = 'restricted';
  } else {
    state = 'available';
  }

  if (state === 'locked') {
    return {
      state,
      badge: 'Locked',
      badgeColor: 'bg-slate-100 text-slate-500',
      message: 'Locked in this phase',
      ctaDisabled: true,
      isWarning: false,
    };
  }

  if (state === 'restricted' || createAccess === 'WARN') {
    return {
      state,
      badge: createAccess === 'WARN' ? 'Protocol Warning' : 'Limited',
      badgeColor: 'bg-amber-100 text-amber-700',
      message: 'Action requires institutional refinement',
      isWarning: createAccess === 'WARN',
      ctaDisabled: createAccess === 'BLOCK',
    };
  }

  return {
    state,
    badge: 'Ready',
    badgeColor: 'bg-emerald-100 text-emerald-700',
    message: 'Ready',
    ctaDisabled: createAccess === 'BLOCK',
  };
}
