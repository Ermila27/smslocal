import { PermissionLevel, PHASE_PERMISSIONS } from '../config/academic.config';

export type PermissionAction = 'read' | 'create' | 'update' | 'delete';

export function getPhasePermission(
  phase: string,
  resource: string,
  action: PermissionAction
): PermissionLevel {
  return PHASE_PERMISSIONS[phase as keyof typeof PHASE_PERMISSIONS]?.[resource as keyof typeof PHASE_PERMISSIONS['PLANNING']]?.[action] ?? 'NONE';
}

export function canCreate(phase: string, resource: string): boolean {
  const level = getPhasePermission(phase, resource, 'create');
  return level === 'FULL' || level === 'WARN';
}

export function canUpdate(phase: string, resource: string): boolean {
  const level = getPhasePermission(phase, resource, 'update');
  return level === 'FULL' || level === 'WARN';
}

export function canDelete(phase: string, resource: string): boolean {
  const level = getPhasePermission(phase, resource, 'delete');
  return level === 'FULL' || level === 'WARN';
}

export function isReadOnly(phase: string, resource: string): boolean {
  const createLevel = getPhasePermission(phase, resource, 'create');
  const updateLevel = getPhasePermission(phase, resource, 'update');
  return createLevel === 'BLOCKED' || createLevel === 'NONE' || updateLevel === 'BLOCKED' || updateLevel === 'NONE';
}

export function showWarning(phase: string, resource: string, action: PermissionAction = 'create'): boolean {
  const level = getPhasePermission(phase, resource, action);
  return level === 'WARN';
}

export function isBlocked(phase: string, resource: string, action: PermissionAction = 'create'): boolean {
  const level = getPhasePermission(phase, resource, action);
  return level === 'BLOCKED' || level === 'NONE';
}