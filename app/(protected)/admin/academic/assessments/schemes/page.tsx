'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  getAllAssessmentSchemesAction,
  createAssessmentSchemeAction,
  toggleAssessmentSchemeStatusAction,
  deleteAssessmentSchemeAction,
} from '@/modules/academic/actions/assessment.actions';
import type { AssessmentSchemeWithStats } from '@/modules/academic/types/academic.types';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Dialog } from '@/shared/components/ui/dialog';
import { cn } from '@/lib/utils';
import {
  ClipboardList,
  CheckCircle,
  AlertCircle,
  Loader2,
  Plus,
  ChevronRight,
  LayoutGrid,
  RefreshCw,
  Trash2,
  AlertTriangle,
  Edit,
  ShieldCheck,
  Activity,
  Files,
  Search,
  ChevronLeft,
  GraduationCap,
  Database,
  ShieldAlert,
  Power,
  Zap
} from 'lucide-react';

export default function AssessmentSchemesPage() {
  const queryClient = useQueryClient();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newSchemeName, setNewSchemeName] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState<{ open: boolean; scheme: AssessmentSchemeWithStats | null; confirmText: string }>({ open: false, scheme: null, confirmText: '' });

  const { data: schemes = [], isLoading, refetch } = useQuery({
    queryKey: ['academic', 'assessmentSchemes'] as const,
    queryFn: getAllAssessmentSchemesAction,
    select: (result) => {
      if (result.success && result.data) return result.data as AssessmentSchemeWithStats[];
      return [];
    },
  });

  const stats = useMemo(() => {
    return {
      total: schemes.length,
      active: schemes.filter(s => s.is_active).length,
      complete: schemes.filter(s => s.is_complete).length,
    };
  }, [schemes]);

  const filteredSchemes = useMemo(() => {
    if (!searchQuery.trim()) return schemes;
    const query = searchQuery.toLowerCase();
    return schemes.filter(s => s.name.toLowerCase().includes(query));
  }, [schemes, searchQuery]);

  const createMutation = useMutation({
    mutationFn: createAssessmentSchemeAction,
    onSuccess: (result) => {
      if (result.success) {
        toast.success('Scheme Initialized');
        setShowCreateModal(false);
        setNewSchemeName('');
        queryClient.invalidateQueries({ queryKey: ['academic', 'assessmentSchemes'] });
      } else {
        toast.error(result.error?.message || 'Initialization Failed');
      }
    },
  });

  const toggleMutation = useMutation({
    mutationFn: toggleAssessmentSchemeStatusAction,
    onSuccess: (result) => {
      if (result.success) {
        toast.success('Registry State Switched');
        queryClient.invalidateQueries({ queryKey: ['academic', 'assessmentSchemes'] });
      } else {
        toast.error('State Update Failed');
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteAssessmentSchemeAction,
    onSuccess: (result) => {
      if (result.success) {
        toast.success('Scheme Purged');
        setDeleteConfirm({ open: false, scheme: null, confirmText: '' });
        queryClient.invalidateQueries({ queryKey: ['academic', 'assessmentSchemes'] });
      } else {
        toast.error('Purge Failed');
      }
    },
  });

  return (
    <div className="flex h-screen bg-[var(--color-background)] selection:bg-[var(--color-sidebar-active-bg)] overflow-hidden">
      
      {/* ── 1. INFRASTRUCTURE REGISTRY ENGINE (Sidebar) ── */}
      <aside className="w-80 border-r border-[var(--color-border)] bg-white flex flex-col p-6 space-y-8 overflow-y-auto shrink-0 shadow-sm z-20">
        <header className="space-y-2">
          <div className="flex items-center gap-2 text-[var(--color-primary)] font-bold text-[10px] uppercase tracking-[0.2em] leading-none">
            <ShieldCheck className="h-4 w-4" /> Academic_Infrastructure
          </div>
          <h1 className="text-xl font-bold tracking-tight text-[var(--color-foreground)] leading-tight">Assessment Registry</h1>
        </header>

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Registry_Telemetry</h2>
            <span className="text-[9px] font-mono text-[var(--color-primary)]">LIVE_FEED</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
             <div className="p-3 bg-white border border-[var(--color-border)] rounded shadow-sm text-center">
                <p className="text-lg font-bold font-mono tracking-tighter text-[var(--color-primary)]">{stats.total.toString().padStart(2, '0')}</p>
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-1">Total_Nodes</p>
             </div>
             <div className="p-3 bg-white border border-[var(--color-border)] rounded shadow-sm text-center">
                <p className="text-lg font-bold font-mono tracking-tighter text-emerald-600">{stats.active.toString().padStart(2, '0')}</p>
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-1">Operational</p>
             </div>
          </div>
        </section>

        <section className="space-y-4 pt-4 border-t border-slate-50">
          <div className="flex justify-between items-center">
             <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
               <Activity className="h-3 w-3" /> System_Optimization
             </h3>
             <span className="text-[10px] font-mono font-bold text-slate-500">
               {stats.total > 0 ? Math.round((stats.complete / stats.total) * 100) : 0}%
             </span>
          </div>
          
          <div className="space-y-4">
             <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200/50">
               <div 
                 className="h-full bg-[var(--color-primary)] transition-all duration-1000 shadow-[0_0_8px_var(--color-primary)]" 
                 style={{ width: `${stats.total > 0 ? (stats.complete / stats.total) * 100 : 0}%` }} 
               />
             </div>
             <p className="text-[10px] text-slate-400 italic font-medium leading-relaxed bg-[var(--color-background)] p-3 rounded border border-slate-100">
                Incomplete nodes (budget &lt; 100.00%) are structurally locked from subject mapping to prevent logical corruption.
             </p>
          </div>
        </section>

        <div className="mt-auto pt-6 flex flex-col gap-3">
          <button 
            className="btn-enterprise flex items-center justify-center gap-2 w-full h-11"
            onClick={() => setShowCreateModal(true)}
          >
            <Plus className="h-4 w-4" /> Initialize_Schema
          </button>
          <button className="w-full flex items-center gap-2 text-slate-400 font-bold text-[10px] uppercase tracking-widest hover:text-[var(--color-primary)] transition-all h-10 px-2 cursor-pointer">
             <ChevronLeft className="h-3.5 w-3.5" /> Back to Workspace
          </button>
        </div>
      </aside>

      {/* ── 2. LOGIC REGISTRY HUB (Main) ── */}
      <main className="flex-1 flex flex-col overflow-hidden bg-white shadow-inner relative">
        <header className="h-14 bg-white border-b border-[var(--color-border)] flex items-center justify-between px-10 shrink-0 z-10 sticky top-0">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 leading-none">
              <GraduationCap className="h-4 w-4 text-[var(--color-primary)]" />
              <span>Academic</span>
              <ChevronRight className="h-3 w-3" />
              <span className="text-[var(--color-foreground)]">Assessment_Registry</span>
            </div>
            <div className="w-px h-4 bg-slate-200 mx-2" />
            <div className="relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-300" />
              <input 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Query Registry..." 
                className="pl-9 h-8 w-[240px] bg-slate-50 border border-slate-200 text-[11px] rounded focus:bg-white focus:ring-1 focus:ring-[var(--color-primary)] focus:border-[var(--color-primary)] transition-all outline-none" 
              />
            </div>
          </div>
          
          <div className="flex items-center gap-5">
            <div className="flex items-center gap-2">
               <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.4)]" />
               <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Logic_Kernel_Verified</span>
            </div>
            <button 
               onClick={() => refetch()} 
               className="text-slate-400 hover:text-[var(--color-primary)] transition-colors cursor-pointer"
            >
              <RefreshCw className={cn("h-4 w-4", isLoading && "animate-spin")} />
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-10 bg-[var(--color-background)]">
          {isLoading ? (
            <div className="bg-white border border-[var(--color-border)] rounded-lg overflow-hidden animate-pulse">
               <div className="h-14 bg-slate-50 border-b border-slate-200" />
               {[1, 2, 3, 4, 5].map(i => <div key={i} className="h-16 border-b border-slate-50" />)}
            </div>
          ) : filteredSchemes.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center space-y-4 max-w-sm mx-auto">
               <div className="h-20 w-20 rounded bg-slate-50 flex items-center justify-center border border-slate-200 text-slate-200">
                 <Database className="h-10 w-10" />
               </div>
               <h3 className="text-[14px] font-bold text-slate-800 uppercase tracking-widest">Registry Point Not Found</h3>
               <p className="text-[12px] text-slate-400 leading-relaxed font-medium italic">
                 The requested logic node does not exist in the current academic lifecycle.
               </p>
               <button onClick={() => setShowCreateModal(true)} className="btn-enterprise px-8">Initialize_First_Schema</button>
            </div>
          ) : (
            <div className="bg-white border border-[var(--color-border)] rounded-lg overflow-hidden shadow-sm">
               <table className="w-full text-left">
                  <thead className="bg-slate-50/50 border-b border-[var(--color-border)]">
                     <tr>
                        <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] w-[40%]">Schema_Logic_Label</th>
                        <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] text-center">Nodes</th>
                        <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] text-center">Utilization</th>
                        <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] text-center">Status</th>
                        <th className="px-8 py-4 w-32"></th>
                     </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border)]">
                     {filteredSchemes.map((scheme) => (
                        <tr key={scheme.id} className="group hover:bg-[var(--color-sidebar-active-bg)]/50 transition-all">
                           <td className="px-8 py-5">
                              <div className="space-y-1">
                                 <p className="text-[15px] font-bold text-[var(--color-foreground)] group-hover:text-[var(--color-primary)] transition-colors tracking-tight">
                                    {scheme.name}
                                 </p>
                                 <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tight">Academic Framework Node</p>
                              </div>
                           </td>
                           <td className="px-8 py-5 text-center">
                              <span className="text-[13px] font-mono font-bold text-slate-600">
                                 {scheme.components_count.toString().padStart(2, '0')}
                              </span>
                           </td>
                           <td className="px-8 py-5">
                              <div className="flex flex-col items-center gap-1.5">
                                 <div className="flex items-center gap-2">
                                    <span className={cn("text-[12px] font-mono font-bold leading-none", scheme.is_complete ? "text-emerald-600" : "text-amber-600")}>
                                       {scheme.total_weight.toString().padStart(3, '0')}%
                                    </span>
                                    <div className="w-12 h-1 bg-slate-100 rounded-full overflow-hidden border border-slate-200/50">
                                       <div className={cn("h-full", scheme.is_complete ? "bg-emerald-500" : "bg-amber-500")} style={{ width: `${Math.min(scheme.total_weight, 100)}%` }} />
                                    </div>
                                 </div>
                                 <p className="text-[9px] font-black text-slate-300 uppercase tracking-[0.1em]">Logical_Budget_Util</p>
                              </div>
                           </td>
                           <td className="px-8 py-5">
                              <div className="flex justify-center">
                                 {scheme.is_active ? (
                                    <div className="flex items-center gap-2 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
                                       <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                       <span className="text-[10px] font-black text-emerald-700 uppercase tracking-widest">Active</span>
                                    </div>
                                 ) : (
                                    <div className="flex items-center gap-2 bg-slate-50 px-2 py-0.5 rounded border border-slate-200 shadow-inner">
                                       <div className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                                       <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Offline</span>
                                    </div>
                                 )}
                              </div>
                           </td>
                           <td className="px-8 py-5">
                              <div className="flex items-center justify-end gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                                 <Link href={`/admin/academic/assessments/schemes/${scheme.id}`} className="p-1.5 rounded border border-[var(--color-border)] bg-white text-slate-400 hover:text-[var(--color-primary)] hover:border-[var(--color-primary)] transition-all cursor-pointer">
                                    <Zap className="h-3.5 w-3.5" />
                                 </Link>
                                 <button 
                                    onClick={() => toggleMutation.mutate(scheme.id)} 
                                    className={cn(
                                       "p-1.5 rounded border transition-all cursor-pointer",
                                       scheme.is_active ? "border-rose-100 text-rose-300 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50" : "border-emerald-100 text-emerald-300 hover:text-emerald-600 hover:border-emerald-200 hover:bg-emerald-50"
                                    )}
                                    title={scheme.is_active ? 'Suspend Node' : 'Activate Node'}
                                 >
                                    <Power className="h-3.5 w-3.5" />
                                 </button>
                                 <button 
                                    onClick={() => setDeleteConfirm({ open: true, scheme, confirmText: '' })} 
                                    className="p-1.5 rounded border border-slate-200 bg-white text-slate-300 hover:text-rose-600 hover:border-rose-200 transition-all cursor-pointer"
                                    title="Purge Schema"
                                 >
                                    <Trash2 className="h-3.5 w-3.5" />
                                 </button>
                              </div>
                           </td>
                        </tr>
                     ))}
                  </tbody>
               </table>
            </div>
          )}
        </div>
      </main>

      {/* ── 3. OPERATIONAL DIALOGS ── */}
      
      {/* Schema Initialization Dialog */}
      <Dialog 
        open={showCreateModal} 
        onClose={() => { setShowCreateModal(false); setNewSchemeName(''); }} 
        title="Schema_Initialization_Request" 
        className="max-w-md"
      >
        <div className="space-y-6 pt-4">
           <div className="p-5 rounded border border-[var(--color-border)] bg-[var(--color-background)] space-y-4 shadow-inner">
              <div className="flex items-center gap-3">
                 <div className="h-10 w-10 bg-white border border-[var(--color-border)] rounded-lg flex items-center justify-center text-[var(--color-primary)] shadow-sm">
                    <ClipboardList className="h-5 w-5" />
                 </div>
                 <div className="space-y-0.5">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">PROTOCOL_DRAFT</p>
                    <p className="text-[13px] font-bold text-[var(--color-foreground)] leading-none italic">Institutional Framework Definition</p>
                 </div>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed italic border-t border-slate-200 pt-3">
                 Verify schema label matches institutional documentation before committing to the registry.
              </p>
           </div>
          
           <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] px-1">Logic_Identifier (Name)</label>
              <Input 
                 value={newSchemeName} 
                 onChange={(e) => setNewSchemeName(e.target.value)} 
                 placeholder="e.g. GRADE_4_7_STANDARD" 
                 className="h-11 border-[var(--color-border)] font-bold tracking-tight px-4 rounded focus:ring-[var(--color-primary)] transition-all" 
                 autoFocus 
              />
           </div>

           <div className="flex gap-4 pt-4">
              <Button variant="ghost" onClick={() => setShowCreateModal(false)} className="flex-1 h-11 text-[11px] font-bold uppercase tracking-widest text-slate-400 cursor-pointer">Abort_Request</Button>
              <Button 
                onClick={() => createMutation.mutate({ name: newSchemeName.trim() })} 
                disabled={!newSchemeName.trim() || createMutation.isPending} 
                className="flex-1 h-11 btn-enterprise"
              >
                {createMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Execute_Commit'}
              </Button>
           </div>
        </div>
      </Dialog>

      {/* Authority Purge Dialog */}
      <Dialog 
        open={deleteConfirm.open} 
        onClose={() => setDeleteConfirm({ open: false, scheme: null, confirmText: '' })} 
        title="Protocol_Purge_Authorization" 
        className="max-w-md"
      >
        <div className="space-y-6 pt-4">
          <div className="flex items-center gap-4 p-5 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 shadow-sm">
            <ShieldAlert className="h-8 w-8 shrink-0 text-rose-500 animate-pulse" />
            <div className="space-y-1">
              <h3 className="font-black text-[12px] uppercase tracking-widest leading-none">High-Risk_Action</h3>
              <p className="text-[11px] leading-tight font-medium opacity-80">Irreversible removal of assessment logic from the academic kernel.</p>
            </div>
          </div>
          
          <div className="p-4 bg-[var(--color-background)] border border-[var(--color-border)] rounded shadow-inner space-y-3">
             <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest text-slate-400 leading-none">
                <span>Target_Node</span>
                <span className="text-slate-300">{deleteConfirm.scheme?.components_count} sub_nodes detected</span>
             </div>
             <p className="font-mono font-bold text-[var(--color-foreground)] italic leading-tight">{deleteConfirm.scheme?.name}</p>
          </div>

          <div className="space-y-2.5">
            <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] px-1 text-center">Authorization_Verification_Token</p>
            <Input 
              value={deleteConfirm.confirmText} 
              onChange={(e) => setDeleteConfirm((prev) => ({ ...prev, confirmText: e.target.value }))} 
              placeholder={`Type: ${deleteConfirm.scheme?.name}`} 
              className="h-11 font-mono font-bold border-rose-200 bg-rose-50/20 text-center text-rose-900 rounded focus:ring-rose-500" 
              autoFocus 
            />
          </div>

          <div className="flex gap-4 pt-2">
            <Button variant="ghost" onClick={() => setDeleteConfirm({ open: false, scheme: null, confirmText: '' })} className="flex-1 h-11 text-[11px] font-bold uppercase tracking-widest text-slate-400 cursor-pointer">Abort_Purge</Button>
            <Button 
              onClick={() => deleteConfirm.scheme && deleteMutation.mutate(deleteConfirm.scheme.id)} 
              disabled={deleteConfirm.confirmText !== deleteConfirm.scheme?.name || deleteMutation.isPending} 
              className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-black h-11 uppercase shadow-lg shadow-rose-100 transition-all active:scale-[0.98] cursor-pointer"
            >
              Execute_Purge
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
