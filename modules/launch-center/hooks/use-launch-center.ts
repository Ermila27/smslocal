// modules/launch-center/hooks/use-launch-center.ts
import { useAcademicSystem } from '@/modules/academic/hooks/use-academic-system';

export function useWorkingYear() {
  const { workingYear } = useAcademicSystem();
  return workingYear;
}

export function useViewingYear() {
  const { viewingYear } = useAcademicSystem();
  return viewingYear;
}

export function useAllYears() {
  const { allYears } = useAcademicSystem();
  return allYears;
}

export function useActiveYear() {
  const { activeYear } = useAcademicSystem();
  return activeYear;
}

export const useCurrentYear = useWorkingYear;

export function useYearPhase() {
  const { system } = useAcademicSystem();
  return system?.phase ?? 'PLANNING';
}

export function useWorkingPhase() {
  return useYearPhase();
}

export function useViewingPhase() {
  return useYearPhase();
}

export function usePermissions() {
  const { system } = useAcademicSystem();
  return system?.permissions;
}

export function useCan(resource: string, action: 'read' | 'create' | 'update' | 'delete') {
  const perms = usePermissions() as any;
  return perms?.[resource]?.[action] ?? false;
}

export function useIsLoading() {
  const { isLoading } = useAcademicSystem();
  return isLoading;
}

export function useIsHydrated() {
  const { isHydrated } = useAcademicSystem();
  return isHydrated;
}

export function useIsFoundationComplete() {
  const { system } = useAcademicSystem();
  return system?.globalReady ?? false;
}

export function useError() {
  const { error } = useAcademicSystem();
  return error instanceof Error ? error.message : null;
}