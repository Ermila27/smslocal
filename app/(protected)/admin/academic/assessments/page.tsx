'use client';

import Link from 'next/link';
import {
  ClipboardCheck, ClipboardList, Database, AlertCircle, BarChart3,
  ChevronRight, ChevronLeft, GraduationCap, RefreshCw, ShieldCheck,
  Zap, Loader2,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const CONFIG_NODES = [
  { 
    id: 'schemes',
    name: 'Assessment Schemes', 
    desc: 'Configure institutional grading models and logical weight distribution across academic cycles.', 
    href: '/admin/academic/assessments/schemes', 
    icon: ClipboardList,
    status: 'Operational'
  },
];

function ConfigPanel({ node }: { node: typeof CONFIG_NODES[0] }) {
  return (
    <Link href={node.href} className="group">
      <div className="bg-white border border-[var(--color-border)] rounded-lg p-6 hover:border-[var(--color-primary)] hover:shadow-md transition-all flex items-start gap-6">
        <div className="h-12 w-12 rounded-lg bg-[var(--color-sidebar-active-bg)] flex items-center justify-center text-[var(--color-primary)] border border-[var(--color-primary)]/10 group-hover:bg-[var(--color-primary)] group-hover:text-white transition-colors">
          <node.icon className="h-6 w-6" />
        </div>
        <div className="flex-1">
          <div className="flex items-center justify-between">
            <h3 className="text-[15px] font-bold text-[var(--color-foreground)] group-hover:text-[var(--color-primary)]">{node.name}</h3>
            <div className="flex items-center gap-1.5 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
               <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.4)]" />
               <span className="text-[9px] font-black text-emerald-700 uppercase tracking-widest">{node.status}</span>
            </div>
          </div>
          <p className="text-[12px] text-slate-500 font-medium mt-1.5 leading-relaxed">
            {node.desc}
          </p>
          <div className="mt-4 flex items-center gap-4 pt-4 border-t border-slate-50">
             <div className="flex items-center gap-1.5">
                <Database className="h-3 w-3 text-slate-300" />
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Master_Registry_Linked</span>
             </div>
             <div className="flex items-center gap-1.5 ml-auto text-[var(--color-primary)] opacity-0 group-hover:opacity-100 transition-all translate-x-2 group-hover:translate-x-0">
                <span className="text-[10px] font-black uppercase tracking-widest">Initialize Node</span>
                <ChevronRight className="h-3.5 w-3.5" />
             </div>
          </div>
        </div>
      </div>
    </Link>
  );
}

export default function AssessmentsIndexPage() {
  return (
    <div className="flex flex-col min-h-screen bg-[var(--color-background)]">
      {/* Technical Header */}
      <header className="h-14 bg-white border-b border-[var(--color-border)] flex items-center justify-between px-8 shrink-0 py-3">
        <div className="flex items-center gap-4">
           <Link href="/admin/academic" className="p-2 rounded-md hover:bg-slate-50 text-slate-400 transition-colors">
             <ChevronLeft className="h-4 w-4" />
           </Link>
           <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
             <GraduationCap className="h-4 w-4 text-[var(--color-primary)]" />
             <span>Academic</span>
             <ChevronRight className="h-3 w-3" />
             <span className="text-[var(--color-foreground)]">Assessments Hub</span>
           </div>
        </div>

        <div className="flex items-center gap-6">
           <div className="flex items-center gap-2">
              <RefreshCw className="h-3 w-3 text-emerald-500" />
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Logic_Kernel: ACTIVE</span>
           </div>
           <div className="w-px h-4 bg-slate-200" />
           <div className="flex items-center gap-1.5 bg-[var(--color-sidebar-active-bg)] px-3 py-1 rounded-md border border-[var(--color-primary)]/10">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--color-primary)]" />
              <span className="text-[10px] font-black text-[var(--color-primary)] uppercase tracking-[0.1em]">Protocol v4.2.1</span>
           </div>
        </div>
      </header>

      <main className="flex-1 p-8 space-y-8">
        <div className="max-w-[1200px] mx-auto">
          
          {/* Dashboard Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
             {[
               { label: 'Integrated Schemes', value: '1 Node', icon: ClipboardList, color: 'text-[var(--color-primary)]' },
               { label: 'Evaluation Points', value: 'Live Registry', icon: Zap, color: 'text-amber-500' },
               { label: 'System Accuracy', value: '99.98%', icon: BarChart3, color: 'text-emerald-500' }
             ].map(stat => (
               <div key={stat.label} className="bg-white border border-[var(--color-border)] rounded-lg p-5 flex items-center gap-4 shadow-sm">
                  <div className={cn("p-2.5 rounded bg-slate-50 border border-slate-100", stat.color)}>
                    <stat.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">{stat.label}</p>
                    <p className="text-lg font-bold text-[var(--color-foreground)] mt-1.5 font-mono leading-none tracking-tighter">{stat.value}</p>
                  </div>
               </div>
             ))}
          </div>

          <div className="space-y-4">
             <div className="flex items-center justify-between px-1">
                <div>
                   <h2 className="text-xl font-bold text-[var(--color-foreground)] tracking-tight">Logical Configuration Nodes</h2>
                   <p className="text-[12px] text-slate-500 font-medium mt-1">Configure foundational assessment frameworks for your institution.</p>
                </div>
                <button className="text-[11px] font-black text-slate-400 uppercase tracking-widest hover:text-[var(--color-primary)] transition-colors">
                   Audit_Registry_Logs
                </button>
             </div>

             <div className="grid grid-cols-1 gap-4 pt-2">
                {CONFIG_NODES.map(node => (
                  <ConfigPanel key={node.id} node={node} />
                ))}
             </div>
          </div>

        </div>
      </main>
    </div>
  );
}
