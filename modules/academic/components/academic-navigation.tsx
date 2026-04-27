'use client';

import { useAcademicSystem } from '@/modules/academic/hooks/use-academic-system';
import { buildModuleUIState } from '@/modules/academic/ui/module-ui-state';
import { cn } from '@/lib/utils';
import { 
  GraduationCap, ChevronLeft, BookOpen, Calendar, Users, FileText, 
  TrendingUp, Clock3, Layers, UserCheck, Activity, ClipboardList,
  Plus, ArrowRight, Settings2, ShieldCheck, Database, LayoutGrid,
  ChevronRight, RefreshCw, BarChart3, LockKeyhole
} from 'lucide-react';
import { YearContextSwitcher } from './year-context-switcher';
import { SmartGuidance } from '@/shared/components/layout/smart-guidance';
import Link from 'next/link';

// ==================== REUSABLE CONSOLE COMPONENTS ====================

function ConsoleSection({ title, subtitle, children, className }: { title: string; subtitle?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("bg-white border border-[var(--color-border)] rounded-lg overflow-hidden shadow-sm", className)}>
      <div className="px-5 py-4 border-b border-[var(--color-border)] bg-white flex items-center justify-between">
        <div>
          <h2 className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500 leading-none">
            {title}
          </h2>
          {subtitle && (
            <p className="text-[11px] text-slate-400 font-medium mt-1.5 leading-none">{subtitle}</p>
          )}
        </div>
      </div>
      <div className="p-0">
        {children}
      </div>
    </section>
  );
}

function ConsoleItem({ 
  moduleId, 
  title, 
  href, 
  count, 
  icon: Icon, 
  description,
  yearId
}: { 
  moduleId?: string;
  title: string; 
  href: string; 
  count?: number; 
  icon: any; 
  description?: string;
  yearId?: string;
}) {
  const { system: systemState } = useAcademicSystem();
  const displayState = moduleId ? buildModuleUIState(moduleId as any, systemState) : { state: 'available' as const, badge: '', message: '' };
  const isLocked = (displayState as any).state === 'locked';
  const isRestricted = (displayState as any).state === 'restricted';
  const isWarning = (displayState as any).isWarning;
  const fullHref = yearId ? `${href}?yearId=${yearId}` : href;

  const content = (
    <div className={cn(
      "group flex items-center gap-5 px-5 py-4 transition-all text-left",
      isLocked ? "bg-slate-50/50 opacity-60 cursor-not-allowed" : "hover:bg-[var(--color-sidebar-active-bg)] active:bg-slate-100/80 cursor-pointer"
    )}>
      <div className={cn(
        "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition-colors",
        isLocked ? "bg-slate-100 border-slate-200 text-slate-400" : 
        (isRestricted || isWarning) ? "bg-amber-50 border-amber-100 text-amber-600 shadow-sm shadow-amber-50" :
        "bg-white border-[var(--color-border)] text-slate-500 group-hover:border-[var(--color-primary)] group-hover:text-[var(--color-primary)]"
      )}>
        <Icon className="h-5 w-5" />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-[14px] font-semibold text-[var(--color-foreground)] tracking-tight leading-none group-hover:text-[var(--color-primary)] truncate">
            {title}
          </span>
          {(isRestricted || isWarning) && (
            <span className={cn(
              "text-[9px] px-2 py-0.5 rounded font-bold uppercase tracking-wide shrink-0",
              isWarning ? "bg-amber-500 text-white" : "bg-amber-100 text-amber-700"
            )}>
              {(displayState as any).badge || (isWarning ? 'Soft Guard' : 'Restricted')}
            </span>
          )}
        </div>
        <p className="text-[12px] text-slate-500 font-medium truncate mt-1.5 leading-none group-hover:text-slate-600">
          {isLocked ? (displayState as any).message || 'Locked in current phase' : description}
        </p>
      </div>

      <div className="flex items-center gap-5 text-right shrink-0">
        {count !== undefined && (
          <div className="flex flex-col items-end">
            <span className="text-[15px] font-bold text-[var(--color-foreground)] tabular-nums leading-none">
              {count}
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mt-1 leading-none">Record{count !== 1 ? 's' : ''}</span>
          </div>
        )}
        {!isLocked && <Plus className="h-4 w-4 text-slate-300 group-hover:text-[var(--color-primary)] transition-transform group-hover:rotate-90" />}
        {isLocked && <LockKeyhole className="h-4 w-4 text-slate-300" />}
      </div>
    </div>
  );

  return isLocked ? content : <Link href={fullHref} className="block border-b border-[var(--color-border)] last:border-0">{content}</Link>;
}

export function AcademicNavigation() {
  const { viewingYear, allYears, system: systemState, isHydrated } = useAcademicSystem();
  const activeYear = viewingYear;
  const phase = systemState?.phase ?? 'PLANNING';
  const metadata = (systemState?.metadata ?? {}) as any;

  const systemStatusColor = phase === "ACTIVE" ? "text-emerald-600 bg-emerald-50 border-emerald-100" : phase === "REGISTRATION" ? "text-amber-600 bg-amber-50 border-amber-100" : "text-[var(--color-primary)] bg-[var(--color-sidebar-active-bg)] border-[var(--color-sidebar-active-bg)]";

  return (
    <div className="flex flex-col min-h-screen bg-[var(--color-background)]">
      {/* 1. Technical Page Header - Compact & Brand Aligned */}
     
      <main className="flex-1 p-6 space-y-6">
        <div className="max-w-[1600px] mx-auto">
          
          {/* 2. REFINED CONTEXT BAR - Lower Space, High Density */}
          <div className="bg-white border border-[var(--color-border)] rounded-lg p-5 mb-6 flex flex-col lg:flex-row items-center justify-between gap-6 shadow-sm">
            <div className="flex items-center gap-4">
              <div className={cn("px-3 py-1 rounded text-[10px] font-black uppercase tracking-widest border", systemStatusColor)}>
                {phase}
              </div>
              <div>
                <h2 className="text-[var(--color-foreground)] text-base font-bold tracking-tight">Academic Control Center</h2>
                <p className="text-slate-400 text-[11px] font-medium mt-1">Foundational registry & year-specific configurations</p>
              </div>
            </div>

            <div className="flex items-center gap-6 pr-2">
              <div className="flex items-center gap-4 bg-[var(--color-background)] px-3 py-2 rounded-md border border-[var(--color-border)]">
                 <span className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">Selected Year</span>
                 <YearContextSwitcher />
              </div>
              
<div className="hidden xl:flex items-center gap-6 border-l border-[var(--color-border)] pl-6">
                  <div className="text-right">
                     <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">Entities</p>
                     <p className="text-lg font-bold text-[var(--color-foreground)] leading-none tabular-nums">{(metadata.gradesCount || 0) + (metadata.subjectsCount || 0)}</p>
                  </div>
                  <div className="text-right">
                     <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">Students</p>
                     <p className="text-lg font-bold text-[var(--color-foreground)] leading-none tabular-nums">{(metadata.studentsCount || 0)}</p>
                  </div>
               </div>
            </div>
          </div>

          <SmartGuidance className="mb-6" />

          {/* 3. CORE GRID */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            <div className="lg:col-span-4 space-y-6">
              <ConsoleSection 
                title="Foundational Registry" 
                subtitle="Master data across all academic years"
              >
                <div className="flex flex-col">
                  <ConsoleItem moduleId="grades" title="Grade Levels" description="Manage school-wide grade levels" href="/admin/academic/structure/grades" count={metadata.gradesCount} icon={Layers} />
                  <ConsoleItem moduleId="subjects" title="Subject Warehouse" description="Master catalog of all subjects" href="/admin/academic/setup/subjects" count={metadata.subjectsCount} icon={BookOpen} />
                  <ConsoleItem moduleId="schemes" title="Assessment Schemes" description="Grading and weighting frameworks" href="/admin/academic/assessments/schemes" count={metadata.schemesCount} icon={FileText} />
                  <ConsoleItem moduleId="staff" title="Staff Registry" description="Active teacher and personnel node" href="/admin/staff" count={0} icon={UserCheck} />
                </div>
              </ConsoleSection>

              <Link href="/admin/academic/setup/years" className="card-premium group flex items-center justify-between p-4 px-5 hover:border-[var(--color-primary)] transition-all">
                <div className="flex items-center gap-4">
                  <div className="h-10 w-10 rounded-lg bg-[var(--color-sidebar-active-bg)] flex items-center justify-center text-[var(--color-primary)]">
                    <Calendar className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[14px] font-bold text-[var(--color-foreground)] leading-none">Academic Years</p>
                    <p className="text-[11px] text-slate-400 font-medium mt-1.5 leading-none">Switch between operational years</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-bold text-[var(--color-primary)] uppercase tabular-nums">{allYears.length} Total</span>
                  <Plus className="h-4 w-4 text-slate-300" />
                </div>
              </Link>
            </div>

            <div className="lg:col-span-8 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                <ConsoleSection 
                  title={`Context Configuration`} 
                  subtitle={activeYear ? `Active View: ${activeYear.label}` : "Pending year selection"}
                  className="md:col-span-1"
                >
                  <div className="flex flex-col">
                    <ConsoleItem moduleId="terms" title="Terms & Semesters" description="Define academic terms for this year" href="/admin/academic/setup/terms" count={metadata.termsCount} icon={Clock3} yearId={activeYear?.id} />
                    <ConsoleItem moduleId="mappings" title="Curriculum Mapping" description="Assign subjects to grade levels" href="/admin/academic/curriculum/grade-subjects" count={metadata.mappingsCount} icon={TrendingUp} yearId={activeYear?.id} />
                    <ConsoleItem moduleId="sections" title="Class Sections" description="Manage sections and infrastructure" href="/admin/academic/structure/sections" count={metadata.sectionsCount} icon={Users} yearId={activeYear?.id} />
                  </div>
                </ConsoleSection>

                <ConsoleSection 
                  title="Daily Operations" 
                  subtitle="Active pipelines and registrations"
                  className="md:col-span-1"
                >
                  <div className="flex flex-col">
                    <ConsoleItem moduleId="registration" title="Admission Hub" description="Student enrollment and processing" href="/admin/students/new" count={metadata.studentsCount} icon={ClipboardList} yearId={activeYear?.id} />
                    <ConsoleItem moduleId="gradebook" title="Gradebook Panel" description="Mark entry and results processing" href="/admin/gradebook" icon={ShieldCheck} yearId={activeYear?.id} />
                    <ConsoleItem moduleId="attendance" title="Attendance Log" description="Daily presence tracking node" href="/admin/attendance" icon={Activity} yearId={activeYear?.id} />
                  </div>
                </ConsoleSection>

              </div>

              <ConsoleSection title="Intelligence Terminal">
                <div className="grid grid-cols-1 md:grid-cols-3 divide-x divide-[var(--color-border)]">
                   {[
                     { label: 'Transcripts', sub: 'Final Results', icon: BarChart3, href: '/admin/reports' },
                     { label: 'System Logs', sub: 'Audit Trail', icon: Database, href: '/admin/settings' },
                     { label: 'Analytics', sub: 'Growth Data', icon: LayoutGrid, href: '/admin/settings' }
                   ].map((item) => (
                     <Link key={item.label} href={item.href} className="flex items-center gap-4 p-5 hover:bg-[var(--color-sidebar-active-bg)] transition-colors group">
                        <div className="h-10 w-10 rounded border border-[var(--color-border)] bg-white flex items-center justify-center text-slate-400 group-hover:text-[var(--color-primary)] group-hover:border-[var(--color-primary)] transition-colors">
                          <item.icon className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="text-[13px] font-bold text-[var(--color-foreground)] leading-none">{item.label}</p>
                          <p className="text-[11px] text-slate-400 font-medium mt-1 leading-none">{item.sub}</p>
                        </div>
                     </Link>
                   ))}
                </div>
              </ConsoleSection>
            </div>

          </div>
        </div>
      </main>
    </div>
  );
}