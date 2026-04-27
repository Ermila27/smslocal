'use client';

import { useMemo } from 'react';
import { useAcademicSystem } from '@/modules/academic/hooks/use-academic-system';
import { getYearPhase } from '@/modules/academic/rules/truth.engine';
import { PHASE_PERMISSIONS } from '@/modules/academic/config/academic.config';
import type { Resource, Phase, Permission, PermissionLevel } from '@/modules/academic/config/academic.config';

export interface YearContextResult {
  viewingYear: ReturnType<typeof useAcademicSystem>['viewingYear'];
  allYears: ReturnType<typeof useAcademicSystem>['allYears'];
  workingYear: ReturnType<typeof useAcademicSystem>['workingYear'];
  isLoading: boolean;
  isHydrated: boolean;
  
  phase: Phase;
  
  permissions: Record<Resource, Permission>;
  getResourcePermission: (resource: Resource) => Permission;
  canDo: (resource: Resource, action: 'read' | 'create' | 'update' | 'delete') => boolean;
  getLevel: (resource: Resource, action: 'read' | 'create' | 'update' | 'delete') => PermissionLevel;
}

export function useYearContext(): YearContextResult {
  const { viewingYear, allYears, workingYear, isLoading, isHydrated, system } = useAcademicSystem();

  const phase = useMemo(() => {
    return getYearPhase(viewingYear);
  }, [viewingYear]);

  const permissions = useMemo(() => {
    if (!isHydrated) {
      return PHASE_PERMISSIONS['PLANNING'];
    }
    return PHASE_PERMISSIONS[phase];
  }, [phase, isHydrated]);

  const getResourcePermission = (resource: Resource): Permission => {
    return permissions[resource] ?? { read: 'NONE', create: 'NONE', update: 'NONE', delete: 'NONE' };
  };

  const canDo = (resource: Resource, action: 'read' | 'create' | 'update' | 'delete'): boolean => {
    const level = permissions[resource]?.[action] ?? 'NONE';
    return level === 'FULL' || level === 'WARN';
  };

  const getLevel = (resource: Resource, action: 'read' | 'create' | 'update' | 'delete'): PermissionLevel => {
    return permissions[resource]?.[action] ?? 'NONE';
  };

  return {
    viewingYear,
    allYears,
    workingYear,
    isLoading,
    isHydrated,
    
    phase,
    
    permissions,
    getResourcePermission,
    canDo,
    getLevel,
  };
}