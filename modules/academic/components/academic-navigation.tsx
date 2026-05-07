'use client';

import Link from 'next/link';
import { cn } from '@/lib/utils';
import {
  BookOpen, Calendar, FileText, TrendingUp, Clock3,
  Layers, UserCheck, Activity, ClipboardList,
  Plus, ArrowRight, BarChart3, Database, LayoutGrid, LockKeyhole,
  Shield, Zap, Server, Cpu, Gauge, CheckCircle2,
  AlertCircle, Info, ChevronRight, Home, Settings,
} from 'lucide-react';

import { useAcademicSystem } from '@/modules/academic/hooks/use-academic-system';
import { buildModuleUIState } from '@/modules/academic/ui/module-ui-state';
import { getRouteByResource } from '@/modules/academic/config/route-meta';
import { YearContextSwitcher } from './year-context-switcher';
import type { Resource } from '@/modules/academic/config/academic.config';
import type { EvaluatedSystem } from '@/modules/academic/rules/truth.engine';

// ─── TYPES ─────────────────────────────────────────────────────────────────

type ModuleItemConfig = {
  moduleId: Resource;
  title: string;
  description: string;
  icon: React.ElementType;
  count?: number;
  yearId?: string;
};

// ─── ENTERPRISE STATUS INDICATOR ─────────────────────────────────────────

function SystemHealthIndicator({ phase }: { phase: string | null }) {
  const healthMap: Record<string, { color: string; bg: string; text: string; pulse: boolean }> = {
    PLANNING:     { color: 'text-blue-600', bg: 'bg-blue-100', text: 'Planning Mode', pulse: false },
    REGISTRATION: { color: 'text-amber-600', bg: 'bg-amber-100', text: 'Registration Open', pulse: true },
    ACTIVE:       { color: 'text-emerald-600', bg: 'bg-emerald-100', text: 'System Active', pulse: true },
    FINALIZED:    { color: 'text-purple-600', bg: 'bg-purple-100', text: 'Finalized', pulse: false },
    ARCHIVED:     { color: 'text-slate-500', bg: 'bg-slate-100', text: 'Archived', pulse: false },
  };
  
  const current = healthMap[phase ?? ''] ?? healthMap.PLANNING;
  
  return (
    <div className="flex items-center gap-2">
      <div className={cn("relative flex items-center gap-2 px-3 py-1.5 rounded-full", current.bg)}>
        {current.pulse && (
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-20" />
          </span>
        )}
        <div className={cn("h-2 w-2 rounded-full", current.color.replace('text-', 'bg-'))} />
        <span className={cn("text-[11px] font-bold uppercase tracking-wider", current.color)}>
          {current.text}
        </span>
      </div>
    </div>
  );
}

// ─── METRIC CARD ─────────────────────────────────────────────────────────

function MetricCard({ label, value, icon: Icon, trend }: { label: string; value: number; icon: React.ElementType; trend?: string }) {
  return (
    <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm hover:shadow-md transition-all duration-200">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">{label}</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{value}</p>
          {trend && <p className="text-[10px] text-emerald-600 mt-1">{trend}</p>}
        </div>
        <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600">
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}

// ─── NAVIGATION TILE (Enterprise Grid) ────────────────────────────────────

function NavigationTile({
  moduleId,
  title,
  description,
  icon: Icon,
  count,
  yearId,
  systemState,
  size = 'default',
}: ModuleItemConfig & { systemState: EvaluatedSystem | null; size?: 'small' | 'default' }) {
  const displayState = buildModuleUIState(moduleId, systemState);
  const isLocked = displayState.state === 'locked';
  const isRestricted = displayState.state === 'restricted';
  const isWarning = 'isWarning' in displayState ? !!displayState.isWarning : false;

  const routeMeta = getRouteByResource(moduleId);
  const basePath = routeMeta?.path ?? '#';
  const fullHref = yearId && routeMeta?.requiresYear ? `${basePath}?year=${yearId}` : basePath;

  const badge = 'badge' in displayState ? (displayState.badge as string) : null;
  const lockMsg = 'message' in displayState ? (displayState.message as string) : 'Locked in current phase';

  const content = (
    <div
      className={cn(
        "group relative overflow-hidden transition-all duration-200",
        size === 'small' ? "p-4" : "p-5",
        isLocked
          ? "bg-slate-50/60 opacity-60 cursor-not-allowed"
          : "bg-white hover:shadow-md cursor-pointer",
        "border border-slate-200 rounded-lg"
      )}
    >
      {/* Top indicator bar */}
      {(isRestricted || isWarning) && (
        <div className="absolute top-0 left-0 right-0 h-1 bg-amber-500" />
      )}
      {isLocked && (
        <div className="absolute top-0 left-0 right-0 h-1 bg-slate-300" />
      )}

      <div className="flex items-start gap-4">
        {/* Icon */}
        <div
          className={cn(
            'shrink-0 rounded-xl transition-all duration-200',
            size === 'small' ? 'p-2' : 'p-3',
            isLocked
              ? 'bg-slate-100 text-slate-400'
              : isRestricted || isWarning
              ? 'bg-amber-50 text-amber-600'
              : 'bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white'
          )}
        >
          <Icon className={size === 'small' ? "h-4 w-4" : "h-5 w-5"} />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className={cn(
              "font-bold text-slate-900 leading-tight",
              size === 'small' ? "text-sm" : "text-base"
            )}>
              {title}
            </h3>
            {(isRestricted || isWarning) && badge && (
              <span className="text-[9px] px-2 py-0.5 rounded-full font-bold uppercase bg-amber-100 text-amber-700">
                {badge}
              </span>
            )}
            {isLocked && (
              <span className="text-[9px] px-2 py-0.5 rounded-full font-bold uppercase bg-slate-100 text-slate-500">
                Locked
              </span>
            )}
          </div>
          <p className={cn(
            "text-slate-500 mt-1 leading-relaxed",
            size === 'small' ? "text-[11px]" : "text-xs"
          )}>
            {isLocked ? lockMsg : description}
          </p>
        </div>

        {/* Right side indicator */}
        <div className="flex items-center gap-3 shrink-0">
          {count !== undefined && count > 0 && (
            <div className="text-right">
              <span className="text-lg font-bold text-slate-700 tabular-nums">
                {count}
              </span>
            </div>
          )}
          {!isLocked && (
            <ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-indigo-600 transition-all group-hover:translate-x-0.5" />
          )}
          {isLocked && (
            <LockKeyhole className="h-4 w-4 text-slate-300" />
          )}
        </div>
      </div>
    </div>
  );

  if (isLocked) return <div className="block">{content}</div>;
  return <Link href={fullHref} className="block">{content}</Link>;
}

// ─── SECTION HEADER ───────────────────────────────────────────────────────

function SectionHeader({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-4">
      <div>
        <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
          {title}
        </h2>
        {description && (
          <p className="text-[11px] text-slate-400 mt-0.5">{description}</p>
        )}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}

// ─── MAIN DASHBOARD (ENTERPRISE CONTROL PANEL) ────────────────────────────

export function AcademicNavigation() {
  const {
    workingYear,
    allYears,
    system: systemState,
    global,
    yearData,
    isLoading,
    viewingYearId,
  } = useAcademicSystem();

  const phase = systemState?.phase ?? null;

  // Loading State
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <div className="relative">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600" />
          <div className="absolute inset-0 flex items-center justify-center">
            <Cpu className="h-5 w-5 text-indigo-400 animate-pulse" />
          </div>
        </div>
        <p className="text-sm text-slate-500 font-medium">Loading Control Panel...</p>
      </div>
    );
  }

  // No Years State
  if (allYears.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
        <div className="relative mb-8">
          <div className="h-24 w-24 bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-2xl flex items-center justify-center shadow-lg">
            <Calendar className="h-12 w-12 text-indigo-600" />
          </div>
          <div className="absolute -top-2 -right-2 h-8 w-8 bg-amber-500 rounded-full flex items-center justify-center shadow-lg">
            <span className="text-white text-xs font-bold">!</span>
          </div>
        </div>
        <h2 className="text-2xl font-bold text-slate-900 mb-3 tracking-tight">
          Initialize Academic System
        </h2>
        <p className="text-slate-500 max-w-md mb-8 text-sm">
          No academic years detected. Create your first year to unlock the complete
          academic management suite including terms, sections, enrollments, and gradebooks.
        </p>
        <Link
          href="/admin/academic/setup/years"
          className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg shadow-sm transition-all duration-200"
        >
          <Plus className="h-4 w-4" />
          Create First Academic Year
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  // No Year Selected
  if (!viewingYearId) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
        <div className="h-20 w-20 bg-slate-100 rounded-2xl flex items-center justify-center mb-6">
          <Layers className="h-10 w-10 text-slate-400" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 mb-2">No Year Selected</h2>
        <p className="text-slate-500 max-w-sm mb-8 text-sm">
          Please select an academic year from the context switcher to view its
          configuration and operational data.
        </p>
        <div className="bg-white px-6 py-3 rounded-lg border border-slate-200 shadow-sm flex items-center gap-3">
          <Shield className="h-4 w-4 text-indigo-600" />
          <YearContextSwitcher />
        </div>
      </div>
    );
  }

  // Full Dashboard
  const yearLabel = workingYear?.label ?? 'Unknown Year';
  const activeYearCount = allYears.filter(y => y.status === 'ACTIVE').length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50">
      {/* Enterprise Header Banner */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-20 shadow-sm">
        <div className="px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 bg-gradient-to-br from-indigo-600 to-indigo-700 rounded-xl flex items-center justify-center shadow-md">
                  <Server className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h1 className="text-lg font-bold text-slate-900 tracking-tight">
                    Academic Control Center
                  </h1>
                  <p className="text-[11px] text-slate-500 font-medium">
                    System Command Console
                  </p>
                </div>
              </div>
              <div className="h-6 w-px bg-slate-200" />
              <SystemHealthIndicator phase={phase} />
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 rounded-lg border border-slate-200">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Active Context
                </span>
                <YearContextSwitcher />
              </div>
            </div>
          </div>

          {/* Quick Stats Row */}
          {/* <div className="grid grid-cols-5 gap-3 mt-4 pt-4 border-t border-slate-100">
            <MetricCard label="Total Years" value={allYears.length} icon={Calendar} />
            <MetricCard label="Active Year" value={activeYearCount} icon={Zap} />
            <MetricCard label="Global Grades" value={global?.gradesCount ?? 0} icon={Layers} />
            <MetricCard label="Subjects" value={global?.subjectsCount ?? 0} icon={BookOpen} />
            <MetricCard label="Active Terms" value={yearData?.termsCount ?? 0} icon={Clock3} />
          </div> */}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="px-8 py-6">
        <div className="max-w-[1600px] mx-auto">
          
          {/* Context Bar */}
          <div className="bg-gradient-to-r from-indigo-50 via-white to-indigo-50 rounded-xl border border-indigo-100 p-4 mb-8">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 bg-white rounded-xl shadow-sm flex items-center justify-center border border-indigo-100">
                  <span className="text-xl font-bold text-indigo-600">
                    {yearLabel.split('/')[0]}
                  </span>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-black text-slate-900">{yearLabel}</h2>
                    {workingYear?.is_current && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" />
                        Current
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">
                    Viewing configuration for {yearLabel} academic year
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Info className="h-3.5 w-3.5" />
                <span>{allYears.length} total years in system</span>
              </div>
            </div>
          </div>

          {/* Two-Column Grid */}
          <div className="grid grid-cols-12 gap-6">
            
            {/* LEFT COLUMN - Foundation Systems */}
            <div className="col-span-12 lg:col-span-5 space-y-6">
              <SectionHeader 
                title="Foundation Systems" 
                description="Master data across all academic years"
              />
              
              <div className="space-y-3">
                <NavigationTile 
                  moduleId="grades" 
                  title="Grade Levels" 
                  description="School-wide grade structure defining the academic hierarchy"
                  icon={Layers} 
                  count={global?.gradesCount}
                  systemState={systemState}
                />
                <NavigationTile 
                  moduleId="subjects" 
                  title="Subject Warehouse" 
                  description="Master catalog of all subjects offered by the institution"
                  icon={BookOpen} 
                  count={global?.subjectsCount}
                  systemState={systemState}
                />
                <NavigationTile 
                  moduleId="schemes" 
                  title="Assessment Schemes" 
                  description="Grading frameworks, weighting rules, and evaluation criteria"
                  icon={FileText} 
                  count={global?.schemesCount}
                  systemState={systemState}
                />
                <NavigationTile 
                  moduleId="staff" 
                  title="Staff Registry" 
                  description="Teacher and personnel records with assignment tracking"
                  icon={UserCheck} 
                  systemState={systemState}
                />
              </div>

              {/* Years Management Card */}
              <Link
                href="/admin/academic/setup/years"
                className="block group"
              >
                <div className="bg-white border-2 border-dashed border-slate-200 rounded-lg p-5 hover:border-indigo-300 hover:bg-indigo-50/30 transition-all duration-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="h-11 w-11 rounded-xl bg-slate-100 text-slate-600 group-hover:bg-indigo-100 group-hover:text-indigo-600 flex items-center justify-center transition-all">
                        <Calendar className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900 group-hover:text-indigo-700">
                          Academic Years Registry
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Manage year cycles, statuses, and archival
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-lg font-bold text-indigo-600 tabular-nums">
                        {allYears.length}
                      </span>
                      <ArrowRight className="h-4 w-4 text-slate-300 group-hover:text-indigo-600 group-hover:translate-x-1 transition-all" />
                    </div>
                  </div>
                </div>
              </Link>
            </div>

            {/* RIGHT COLUMN - Year-Specific + Operations */}
            <div className="col-span-12 lg:col-span-7 space-y-6">
              
              {/* Year Configuration Grid */}
              <SectionHeader 
                title="Year Configuration" 
                description={`Specific to ${yearLabel}`}
              />
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <NavigationTile 
                  moduleId="terms" 
                  title="Terms & Semesters" 
                  description="Academic term structure and scheduling"
                  icon={Clock3} 
                  count={yearData?.termsCount}
                  yearId={viewingYearId}
                  systemState={systemState}
                  size="small"
                />
                <NavigationTile 
                  moduleId="mappings" 
                  title="Curriculum Mapping" 
                  description="Subject-to-grade assignments"
                  icon={TrendingUp} 
                  count={global?.mappingsCount}
                  yearId={viewingYearId}
                  systemState={systemState}
                  size="small"
                />
                <NavigationTile 
                  moduleId="grades" 
                  title="Class Sections" 
                  description="Grade-level sections and capacity"
                  icon={Layers} 
                  count={yearData?.sectionsCount}
                  yearId={viewingYearId}
                  systemState={systemState}
                  size="small"
                />
                <div className="bg-gradient-to-r from-indigo-50 to-white rounded-lg border border-indigo-100 p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">System Health</p>
                      <p className="text-xs text-slate-600 mt-1">All modules operational</p>
                    </div>
                    <Gauge className="h-8 w-8 text-indigo-400" />
                  </div>
                </div>
              </div>

              {/* Operational Pipelines */}
              <SectionHeader 
                title="Operational Pipelines" 
                description="Active workflows and processes"
              />
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <NavigationTile 
                  moduleId="registration" 
                  title="Admission Hub" 
                  description="Student enrollment and processing"
                  icon={ClipboardList}
                  yearId={viewingYearId}
                  systemState={systemState}
                  size="small"
                />
                <NavigationTile 
                  moduleId="gradebook" 
                  title="Gradebook Panel" 
                  description="Mark entry and results"
                  icon={FileText}
                  yearId={viewingYearId}
                  systemState={systemState}
                  size="small"
                />
                <NavigationTile 
                  moduleId="attendance" 
                  title="Attendance Log" 
                  description="Daily presence tracking"
                  icon={Activity}
                  yearId={viewingYearId}
                  systemState={systemState}
                  size="small"
                />
              </div>

              {/* Intelligence & Analytics */}
              <SectionHeader title="Intelligence & Analytics" />
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[
                  { label: 'Transcripts', sub: 'Final Results & Reports', icon: BarChart3, href: '/admin/reports' },
                  { label: 'Audit Trail', sub: 'System Activity Logs', icon: Database, href: '/admin/settings' },
                  { label: 'Analytics', sub: 'Growth & Performance', icon: LayoutGrid, href: '/admin/settings' },
                ].map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    className="group flex items-center gap-3 p-3 bg-white border border-slate-200 rounded-lg hover:border-indigo-200 hover:shadow-sm transition-all"
                  >
                    <div className="p-2 rounded-lg bg-slate-50 text-slate-500 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors">
                      <item.icon className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-700 group-hover:text-indigo-700">
                        {item.label}
                      </p>
                      <p className="text-[10px] text-slate-400">{item.sub}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Footer Status Bar */}
          <div className="mt-8 pt-4 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-400">
            <div className="flex items-center gap-4">
              <span>System Status: Operational</span>
              <span>•</span>
              <span>Last Sync: {new Date().toLocaleTimeString()}</span>
            </div>
            <div className="flex items-center gap-2">
              <Shield className="h-3 w-3" />
              <span>Enterprise Academic Suite</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}