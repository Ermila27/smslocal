'use client';

import { useRouter } from 'next/navigation';
import { useAcademicSystem } from '@/modules/academic/hooks/use-academic-system';
import { toast } from 'sonner';
import type { Resource, Phase } from '@/modules/academic/config/academic.config';

const ROUTE_MODULE_MAP: Array<{ pattern: RegExp; resource: Resource }> = [
  { pattern: /^\/admin\/students\/new/, resource: 'registration' },
  { pattern: /^\/admin\/gradebook/, resource: 'gradebook' },
  { pattern: /^\/admin\/attendance/, resource: 'attendance' },
  { pattern: /^\/admin\/academic\/setup\/grades/, resource: 'grades' },
  { pattern: /^\/admin\/academic\/setup\/subjects/, resource: 'subjects' },
  { pattern: /^\/admin\/academic\/setup\/terms/, resource: 'terms' },
  { pattern: /^\/admin\/academic\/assessments/, resource: 'schemes' },
  { pattern: /^\/admin\/academic\/structure\/sections/, resource: 'sections' },
  { pattern: /^\/admin\/academic\/curriculum/, resource: 'mappings' },
];

export function useRouteGuard() {
  const router = useRouter();
  const { isLoading, system: systemState } = useAcademicSystem();

  const checkRoute = (route: string): { allowed: boolean; reason?: string; isWarning?: boolean } => {
    // 1. If system is still loading, allow initial render
    if (isLoading || !systemState) return { allowed: true };

    // 2. Map route to abstract Module Resource
    // e.g. /admin/gradebook -> 'gradebook'
    const match = ROUTE_MODULE_MAP.find(m => m.pattern.test(route));
    
    if (match) {
      const moduleEval = systemState.modules[match.resource];
      
      if (!moduleEval) return { allowed: true }; // Unmanaged route

      if (moduleEval.state === 'locked') {
        return { allowed: false, reason: moduleEval.reason || `Route locked in ${systemState.phase} phase` };
      }

      if (moduleEval.state === 'restricted') {
        return { allowed: true, reason: moduleEval.reason || 'Limited access', isWarning: true };
      }
    }

    return { allowed: true };
  };

  const navigateIfAllowed = (route: string) => {
    const { allowed, reason, isWarning } = checkRoute(route);
    
    if (!allowed) {
      toast.error(reason);
      return false;
    }
    
    if (isWarning) {
      toast.warning(reason);
    }
    
    router.push(route);
    return true;
  };

  const canNavigate = (route: string): boolean => {
    const { allowed } = checkRoute(route);
    return allowed;
  };

  return { checkRoute, navigateIfAllowed, canNavigate };
}

// ==================== UI GATES ====================

export function PhaseGate({ 
  children, 
  requiredPhase 
}: { 
  children: React.ReactNode; 
  requiredPhase: string;
}) {
  const { system: systemState } = useAcademicSystem();

  if (!systemState || (systemState.phase !== requiredPhase && systemState.phase !== requiredPhase.toUpperCase())) {
    return null;
  }

  return <>{children}</>;
}

interface PermissionGateProps {
  children: React.ReactNode;
  resource: Resource;
  action: 'read' | 'create' | 'update' | 'delete';
  fallback?: React.ReactNode;
  showWarning?: boolean;
}

export function PermissionGate({
  children,
  resource,
  action,
  fallback,
  showWarning = false,
}: PermissionGateProps) {
  const { system: systemState } = useAcademicSystem();
  const hasPerm = systemState?.permissions[resource]?.[action];
  
  if (!hasPerm) {
    if (fallback) return <>{fallback}</>;
    return null;
  }

  // Check if it's restricted (soft warning)
  const isRestricted = systemState.modules[resource]?.state === 'restricted';
  
  if (isRestricted && showWarning) {
    return (
      <>
        {children}
        <WarningTooltip message={`Action available but module is currently restricted: ${systemState.modules[resource]?.reason || ''}`} />
      </>
    );
  }

  return <>{children}</>;
}

function WarningTooltip({ message }: { message: string }) {
  return (
    <span 
      className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-amber-100 text-amber-800 border border-amber-200 cursor-help"
      title={message}
    >
      ⚠️ Warning
    </span>
  );
}