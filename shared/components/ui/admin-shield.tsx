'use client';

import { Button } from '@/shared/components/ui/button';
import { useCurrentYear, useIsFoundationComplete } from '@/modules/launch-center/hooks/use-launch-center';

interface ShieldProps {
  children: React.ReactNode;
  requires?: 'foundation' | 'registration' | 'active';
  fallback?: React.ReactNode;
  showMessage?: boolean;
  message?: string;
}

export function AdminShield({ 
  children, 
  requires = 'foundation', 
  fallback,
  showMessage = true,
  message = 'Complete system setup before accessing this feature.'
}: ShieldProps) {
  const year = useCurrentYear();
  const isFoundationComplete = useIsFoundationComplete();

  let hasAccess = false;
  let disabledReason = 'No academic year selected.';

  switch (requires) {
    case 'foundation':
      hasAccess = isFoundationComplete;
      disabledReason = 'Complete the launch checklist first.';
      break;
    case 'registration':
      hasAccess = year?.status === 'REGISTRATION';
      disabledReason = 'Registration is not open.';
      break;
    case 'active':
      hasAccess = year?.status === 'ACTIVE';
      disabledReason = 'Academic year is not active.';
      break;
  }

  if (hasAccess) {
    return <>{children}</>;
  }

  if (fallback) {
    return <>{fallback}</>;
  }

  if (!showMessage) {
    return null;
  }

  return (
    <div className="flex flex-col items-center justify-center p-8 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
        <svg className="h-6 w-6 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m0 0v2m0-2h2m-2 0H10m5-6a4 4 0 100 8 4 4 0 000-8z" />
        </svg>
      </div>
      <p className="text-sm text-muted-foreground">{message}</p>
    </div>
  );
}

interface GateProps {
  to: string;
  requires?: 'foundation' | 'registration' | 'active';
  message?: string;
}

export function RequireYearGate({ to, requires, message }: GateProps) {
  return (
    <AdminShield requires={requires} showMessage={false}>
      <Button asChild>
        <a href={to}>{message || 'Continue'}</a>
      </Button>
    </AdminShield>
  );
}

export function useIsAccessible(requires: 'foundation' | 'registration' | 'active') {
  const year = useCurrentYear();
  const isFoundationComplete = useIsFoundationComplete();

  switch (requires) {
    case 'foundation':
      return isFoundationComplete;
    case 'registration':
      return year?.status === 'REGISTRATION';
    case 'active':
      return year?.status === 'ACTIVE';
    default:
      return false;
  }
}