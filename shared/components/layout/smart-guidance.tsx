'use client';

import React from 'react';
import { useAcademicSystem } from '@/modules/academic/hooks/use-academic-system';
import { type GuidanceStep } from '@/modules/academic/rules/truth.engine';
import { ArrowRight, AlertCircle, CheckCircle2, Zap, Info } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

interface SmartGuidanceProps {
  className?: string;
}

export function SmartGuidance({ className }: SmartGuidanceProps) {
  const { isHydrated, isLoading, system } = useAcademicSystem();

  if (!isHydrated || isLoading) {
    return <div className="h-12 bg-slate-50 border border-slate-200 rounded animate-pulse" />;
  }

  const guidance = system?.guidance;

  if (!guidance) return null;

  return (
    <GuidanceBanner guidance={guidance} className={className} />
  );
}

function GuidanceBanner({ guidance, className }: { guidance: GuidanceStep; className?: string }) {
  const isUrgent = guidance.priority <= 2;
  const isSuccess = guidance.priority >= 8 && guidance.priority <= 11;
  const isSetup = !isUrgent && !isSuccess;

  const styles = isUrgent 
    ? 'border-rose-900/20 bg-rose-50/50 text-rose-900' 
    : isSuccess 
    ? 'border-emerald-900/10 bg-emerald-50/50 text-emerald-900'
    : 'border-slate-900/10 bg-slate-100/50 text-slate-900';

  const Icon = isUrgent ? AlertCircle : isSuccess ? CheckCircle2 : Zap;

  return (
    <div className={cn("border rounded-md flex items-center overflow-hidden transition-all duration-300", styles, className)}>
      <div className="flex-1 px-4 py-2.5 flex items-center gap-4">
        <div className={cn(
          "w-8 h-8 rounded flex items-center justify-center border shrink-0",
          isUrgent ? "bg-rose-100 border-rose-200 text-rose-600" :
          isSuccess ? "bg-emerald-100 border-emerald-200 text-emerald-600" :
          "bg-white border-slate-200 text-slate-500"
        )}>
          <Icon className={cn("h-4 w-4", isUrgent && "animate-pulse")} />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-[0.2em] leading-none">System_Guidance</span>
            <span className="text-[9px] font-mono text-slate-400">PRIORITY_{guidance.priority.toString().padStart(2, '0')}</span>
          </div>
          <h4 className="text-[13px] font-bold tracking-tight mt-1 leading-none truncate">
            {guidance.title} — <span className="font-medium text-slate-500">{guidance.message}</span>
          </h4>
        </div>
      </div>
      <Link 
        href={guidance.action.href} 
        className={cn(
          "h-full self-stretch px-5 flex items-center gap-2 text-[10px] font-black uppercase tracking-widest transition-colors border-l",
          isUrgent ? "bg-rose-900 text-white border-rose-800 hover:bg-rose-800" :
          isSuccess ? "bg-emerald-900 text-white border-emerald-800 hover:bg-emerald-800" :
          "bg-slate-900 text-white border-slate-800 hover:bg-slate-800"
        )}
      >
        Execute Action <ArrowRight className="h-3 w-3" />
      </Link>
    </div>
  );
}