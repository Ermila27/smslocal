'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAcademicSystem } from '@/modules/academic/hooks/use-academic-system';
import { cn } from '@/lib/utils';
import { 
  LayoutDashboard, 
  BookOpen, 
  Settings, 
  ChevronLeft, 
  ChevronRight, 
  Lock,
  Users,
  UserCheck,
  ClipboardList,
} from 'lucide-react';

interface NavItem {
  name: string;
  href: string;
  icon: React.ElementType;
  exact?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { name: 'Dashboard', href: '/admin', icon: LayoutDashboard, exact: true },
  { name: 'Academic', href: '/admin/academic', icon: BookOpen },
  { name: 'Students', href: '/admin/students', icon: Users },
  { name: 'Staff', href: '/admin/staff', icon: UserCheck },
  { name: 'Assignments', href: '/admin/assignments', icon: ClipboardList },
  { name: 'Settings', href: '/admin/settings', icon: Settings },
];

export function StateDrivenSidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const pathname = usePathname();

  const { 
    system, 
    viewingYear,
    workingYear, 
    allYears, 
    isHydrated 
  } = useAcademicSystem();

  const systemPhase = system?.phase ?? 'PLANNING';

  const getItemAccess = (item: NavItem): { allowed: boolean; reason?: string } => {
    // Academic and Dashboard always allowed
    if (item.href === '/admin' || item.href === '/admin/academic') {
      return { allowed: true };
    }

    // Setup phase - block operational items
    if (systemPhase === 'PLANNING') {
      if (item.href === '/admin/students' || item.href === '/admin/staff') {
        return { allowed: false, reason: 'Complete academic setup first' };
      }
      if (item.href === '/admin/assignments') {
        return { allowed: false, reason: 'Requires active year' };
      }
    }

    // Intake phase - only students and basic staff (map REGISTRATION to similar behavior)
    if (systemPhase === 'REGISTRATION') {
      if (item.href === '/admin/assignments') {
        return { allowed: true };
      }
    }

    // Operations phase - all allowed (map ACTIVE to this)
    if (systemPhase === 'ACTIVE') {
      return { allowed: true };
    }

    // Academic and Dashboard always allowed
    if (item.href === '/admin' || item.href === '/admin/academic') {
      return { allowed: true };
    }

    return { allowed: true };
  };

  return (
    <aside className={cn(
      "flex flex-col h-screen bg-white border-r border-slate-200 transition-all duration-300",
      collapsed ? "w-16" : "w-60"
    )}>
      <div className="h-14 flex items-center px-5 border-b border-slate-200 shrink-0">
        <span className="font-bold text-slate-800 text-base">
          {collapsed ? 'W' : 'Werty Tech'}
        </span>
      </div>

      <nav className="flex-1 py-4 px-3 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = item.exact ? pathname === item.href : pathname.startsWith(item.href);
          const { allowed, reason } = getItemAccess(item);
          const isLocked = !allowed;

          // Compute count badge for nav items
          const countMap: Record<string, number | undefined> = {
            '/admin/students': undefined,
            '/admin/staff': undefined,
          };

          return (
            <Link
              key={item.href}
              href={isLocked ? '#' : item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all relative group",
                isActive
                  ? "bg-indigo-50 text-indigo-700 font-semibold"
                  : isLocked
                  ? "text-slate-400 cursor-not-allowed"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              )}
              onClick={(e) => {
                if (isLocked) {
                  e.preventDefault();
                }
              }}
            >
              <Icon className={cn("h-5 w-5 shrink-0", isActive && "text-indigo-600")} />
              {!collapsed && (
                <span className="flex-1 text-sm font-medium truncate">{item.name}</span>
              )}
              {isLocked && !collapsed && (
                <Lock className="h-3 w-3 text-slate-400 shrink-0" />
              )}
              {isLocked && collapsed && (
                <div className="absolute left-full ml-2 bg-slate-800 text-white px-2 py-1 rounded text-xs whitespace-nowrap z-50 hidden group-hover:block">
                  {item.name} — {reason}
                </div>
              )}
            </Link>
          );
        })}
      </nav>

      <PhaseIndicator collapsed={collapsed} />

      <div className="border-t border-slate-200 p-2 shrink-0">
        <button 
          onClick={onToggle}
          className="w-full flex items-center justify-center p-2 text-slate-500 hover:bg-slate-50 hover:text-slate-700 transition-colors rounded-lg"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>
    </aside>
  );
}

function PhaseIndicator({ collapsed }: { collapsed: boolean }) {
  const { system, viewingYear, workingYear } = useAcademicSystem();
  const phase = system?.phase ?? 'PLANNING';

  const phaseConfig: Record<string, { color: string; label: string; text: string; bg: string; pulse: string }> = {
    PLANNING: { color: 'bg-amber-500', label: 'Setup Mode', text: 'text-amber-700', bg: 'bg-amber-50', pulse: 'animate-pulse' },
    REGISTRATION: { color: 'bg-blue-500', label: 'Registration Phase', text: 'text-blue-700', bg: 'bg-blue-50', pulse: '' },
    ACTIVE: { color: 'bg-emerald-500', label: 'Operational', text: 'text-emerald-700', bg: 'bg-emerald-50', pulse: '' },
    FINALIZED: { color: 'bg-purple-500', label: 'Finalized', text: 'text-purple-700', bg: 'bg-purple-50', pulse: '' },
    ARCHIVED: { color: 'bg-slate-500', label: 'Archived', text: 'text-slate-700', bg: 'bg-slate-50', pulse: '' },
  };

  const config = phaseConfig[phase] ?? phaseConfig.PLANNING;
  const targetYear = viewingYear || workingYear;
  const yearLabel = targetYear?.label ?? 'No year';

  // Compute setup progress
  const totalSetupSteps = 5;
  const counts = (system?.metadata ?? {}) as any;
  const completedSetupSteps = [
    (counts?.termsCount ?? 0) > 0,
    (counts?.gradesCount ?? 0) > 0,
    (counts?.subjectsCount ?? 0) > 0,
    (counts?.schemesCount ?? 0) > 0,
    (counts?.mappingsCount ?? 0) > 0,
  ].filter(Boolean).length;
  const progressPct = totalSetupSteps > 0 ? Math.round((completedSetupSteps / totalSetupSteps) * 100) : 0;

  if (collapsed) {
    return (
      <div className="px-2 py-3 border-t border-slate-100">
        <div
          className={cn("w-3 h-3 rounded-full mx-auto", config.color, phase === 'PLANNING' && config.pulse)}
          title={`${config.label} — ${yearLabel}`}
        />
      </div>
    );
  }

  const currentYear = workingYear;

  return (
    <div className={cn("px-3 py-3 border-t border-slate-100", config.bg)}>
      <div className="flex items-center gap-2 mb-1">
        <div className={cn("w-2 h-2 rounded-full shrink-0", config.color, phase === 'PLANNING' && config.pulse)} />
        <div className="flex-1 min-w-0">
          <p className={cn("text-xs font-semibold", config.text)}>{config.label}</p>
          <p className="text-xs text-slate-500 truncate">{yearLabel}</p>
        </div>
      </div>
      {phase === 'PLANNING' && (
        <div className="mt-1.5">
          <div className="flex justify-between mb-0.5">
            <span className="text-[10px] text-slate-400">Setup progress</span>
            <span className="text-[10px] font-medium text-amber-600">{completedSetupSteps}/{totalSetupSteps}</span>
          </div>
          <div className="h-1 bg-amber-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-amber-500 rounded-full transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export function PhaseStatusIndicator() {
  const { system, viewingYear, workingYear, isHydrated, isLoading } = useAcademicSystem();
  const phase = system?.phase ?? 'PLANNING';
  const metadata = system?.metadata;
  const targetYear = viewingYear || workingYear;

  const phaseConfig: Record<string, { color: string; label: string; text: string; bg: string; border: string }> = {
    PLANNING: { color: 'bg-amber-500', label: 'System Setup', text: 'text-amber-800', bg: 'bg-amber-50', border: 'border-amber-200' },
    REGISTRATION: { color: 'bg-blue-500', label: 'Registration Phase', text: 'text-blue-800', bg: 'bg-blue-50', border: 'border-blue-200' },
    ACTIVE: { color: 'bg-emerald-500', label: 'Operational', text: 'text-emerald-800', bg: 'bg-emerald-50', border: 'border-emerald-200' },
    FINALIZED: { color: 'bg-purple-500', label: 'Finalized', text: 'text-purple-800', bg: 'bg-purple-50', border: 'border-purple-200' },
    ARCHIVED: { color: 'bg-slate-500', label: 'Archived', text: 'text-slate-800', bg: 'bg-slate-50', border: 'border-slate-200' },
  };

  if (!isHydrated || isLoading) {
    return <div className="h-7 w-48 bg-slate-100 rounded-full animate-pulse" />;
  }

  const config = phaseConfig[phase] ?? phaseConfig.PLANNING;
  const yearLabel = targetYear?.label;

  // Compute progress for SETUP phase
  const steps = [
    (metadata?.termsCount ?? 0) > 0,
    (metadata?.gradesCount ?? 0) > 0,
    (metadata?.subjectsCount ?? 0) > 0,
    (metadata?.schemesCount ?? 0) > 0,
    (metadata?.mappingsCount ?? 0) > 0,
  ];
  const done = steps.filter(Boolean).length;
  const total = steps.length;

  return (
    <div className={cn(
      "inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full text-xs font-semibold border",
      config.bg, config.text, config.border
    )}>
      <div className={cn("w-2 h-2 rounded-full shrink-0", config.color)} />
      <span>{config.label}</span>
      {yearLabel && <span className="opacity-60 font-normal">· {yearLabel}</span>}
      {phase === 'PLANNING' && total > 0 && (
        <span className={cn(
          "ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold",
          done === total ? 'bg-emerald-200 text-emerald-800' : 'bg-amber-200 text-amber-800'
        )}>
          {done}/{total}
        </span>
      )}
    </div>
  );
}