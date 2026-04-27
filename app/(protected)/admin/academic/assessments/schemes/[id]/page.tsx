'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { toast } from 'sonner';
import {
  getAssessmentSchemeWithComponentsAction,
  updateAssessmentSchemeAction,
  createSchemeComponentAction,
  updateSchemeComponentAction,
  deleteSchemeComponentAction,
} from '@/modules/academic/actions/assessment.actions';
import type { AssessmentSchemeWithStats, SchemeComponent } from '@/modules/academic/types/academic.types';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Dialog } from '@/shared/components/ui/dialog';
import { cn } from '@/lib/utils';
import {
  LayoutGrid, 
  ChevronRight, 
  RefreshCw, 
  Plus, 
  Edit, 
  Trash2, 
  CheckCircle2, 
  AlertTriangle, 
  ShieldAlert, 
  ChevronLeft,
  ShieldCheck, 
  X, 
  Activity, 
  Lock
} from 'lucide-react';

// ─── Business Constants ──────────────────────────────────────────────────────
const MIN_COMPONENTS = 3;
const MAX_SINGLE_WEIGHT = 60; // No single component > 60%
const MAX_RAW_MARK = 100;    // No raw mark > 100

export default function SchemeDetailPage() {
  const params = useParams();
  const schemeId = params.id as string;

  const [scheme, setScheme] = useState<AssessmentSchemeWithStats | null>(null);
  const [components, setComponents] = useState<SchemeComponent[]>([]);
  const [loading, setLoading] = useState(true);
  const [isLocked, setIsLocked] = useState(false);

  // Form States
  const [showModal, setShowModal] = useState<'add' | 'edit' | null>(null);
  const [editingComponent, setEditingComponent] = useState<SchemeComponent | null>(null);
  const [formData, setFormData] = useState({ label: '', weight: '', maxMark: '100' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  // ─── System Calculations ───────────────────────────────────────────────────
  const currentTotalWeight = useMemo(() => components.reduce((sum, c) => sum + (c.weight_percentage || 0), 0), [components]);
  const isCountValid = components.length >= MIN_COMPONENTS;
  const isTotalWeightValid = currentTotalWeight === 100;
  const isSchemaOperational = isCountValid && isTotalWeightValid;

  // ─── Hard Business Logic Guards ────────────────────────────────────────────
  const validation = useMemo(() => {
    const w = parseInt(formData.weight) || 0;
    const m = parseInt(formData.maxMark) || 0;
    const errors: string[] = [];

    // Rule 1: Single Weight Ceiling
    if (w > MAX_SINGLE_WEIGHT) errors.push(`Critical: No single component can exceed ${MAX_SINGLE_WEIGHT}% weight.`);
    
    // Rule 2: Total Budget
    const otherWeight = showModal === 'edit' 
      ? components.filter(c => c.id !== editingComponent?.id).reduce((s, c) => s + c.weight_percentage, 0)
      : currentTotalWeight;
    if (otherWeight + w > 100) errors.push(`Budget Overload: Maximum remaining allowed is ${100 - otherWeight}%`);

    // Rule 3: Raw Mark Standard
    if (m > MAX_RAW_MARK) errors.push(`Standard Violation: Raw 'Max Mark' cannot exceed ${MAX_RAW_MARK}.`);
    if (m < 5 && m > 0) errors.push("Standard Violation: Minimum raw mark allowed is 5.");

    return { 
      errors, 
      isValid: errors.length === 0 && w > 0 && m > 0 && formData.label.length >= 3 
    };
  }, [formData, components, showModal, editingComponent, currentTotalWeight]);

  // ─── Actions ───────────────────────────────────────────────────────────────
  const loadData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    const res = await getAssessmentSchemeWithComponentsAction(schemeId);
    if (res.success && res.data) {
      const { scheme: s, components: c, isLocked: lockedStatus } = res.data as any;
      setScheme(s);
      setComponents(c || []);
      setIsLocked(!!lockedStatus);
    }
    setLoading(false);
  }, [schemeId]);

  useEffect(() => { loadData(); }, [loadData]);

  const handleAction = async () => {
    if (!validation.isValid) return;
    setIsSubmitting(true);
    const payload = { label: formData.label.trim(), weight_percentage: parseInt(formData.weight), max_mark: parseInt(formData.maxMark) };
    
    const res = showModal === 'add' 
      ? await createSchemeComponentAction({ ...payload, scheme_id: schemeId })
      : await updateSchemeComponentAction({ ...payload, component_id: editingComponent!.id });

    if (res.success) {
      toast.success('Registry Updated');
      setShowModal(null);
      loadData(true);
    } else {
      toast.error(res.error?.message);
    }
    setIsSubmitting(false);
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    const res = await deleteSchemeComponentAction(deleteId);
    if (res.success) { toast.success('Removed'); setDeleteId(null); loadData(true); }
  };

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="flex h-screen bg-[var(--color-background)] selection:bg-[var(--color-sidebar-active-bg)] overflow-hidden">
      
      {/* ── 1. POLICY REGISTRY CONTROLLER (Sidebar) ── */}
      <aside className="w-[380px] border-r border-[var(--color-border)] bg-white flex flex-col p-8 space-y-8 overflow-y-auto shrink-0 shadow-sm z-20">
        <header className="space-y-2">
          <div className="flex items-center gap-2 text-[var(--color-primary)] font-bold text-[10px] uppercase tracking-[0.2em] leading-none">
            <ShieldCheck className="h-4 w-4" /> Policy_Registry_Node
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--color-foreground)]">{scheme?.name || 'SYNCING...'}</h1>
        </header>

        {/* Operational Integrity Telemetry */}
        <div className={cn(
          "p-6 rounded border transition-all shadow-sm",
          isSchemaOperational ? "bg-emerald-50 border-emerald-100" : "bg-white border-[var(--color-border)]"
        )}>
          <div className="flex justify-between items-start mb-4">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">System_Integrity_Index</span>
            {isSchemaOperational ? <CheckCircle2 className="text-emerald-500 h-5 w-5" /> : <Activity className="text-amber-500 h-5 w-5 animate-pulse" />}
          </div>
          
          <div className="space-y-5">
            <div className="flex justify-between text-[11px] items-center">
              <span className="text-slate-500 font-bold uppercase tracking-tight">Weight_Budget</span>
              <span className={cn("font-bold font-mono tabular-nums leading-none", isTotalWeightValid ? "text-emerald-600" : "text-[var(--color-foreground)]")}>
                {currentTotalWeight.toString().padStart(3, '0')}/100.00%
              </span>
            </div>
            <div className="flex justify-between text-[11px] items-center">
              <span className="text-slate-500 font-bold uppercase tracking-tight">Node_Threshold</span>
              <span className={cn("font-bold font-mono tabular-nums leading-none", isCountValid ? "text-emerald-600" : "text-[var(--color-foreground)]")}>
                {components.length.toString().padStart(2, '0')}/{MIN_COMPONENTS.toString().padStart(2, '0')} REQ
              </span>
            </div>
            
            <div className="pt-2">
              <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200/50">
                <div 
                  className={cn(
                    "h-full transition-all duration-1000",
                    isSchemaOperational ? "bg-emerald-500" : "bg-[var(--color-primary)] opacity-60"
                  )} 
                  style={{ width: `${currentTotalWeight}%` }} 
                />
              </div>
            </div>

            <p className={cn("text-[11px] font-medium leading-relaxed pt-2", isSchemaOperational ? "text-emerald-700" : "text-slate-400 italic")}>
              {isSchemaOperational 
                ? "This logic node meets all institutional standards and is confirmed for subject mapping."
                : `Schema requires reaching 100% budget and at least ${MIN_COMPONENTS} distinct logic points.`
              }
            </p>
          </div>
        </div>

        {/* Lock State Protocol */}
        {isLocked && (
          <div className="p-5 rounded border-2 bg-rose-50 border-rose-100 space-y-3 shadow-md border-dashed">
            <div className="flex items-center gap-2 text-rose-600 font-black uppercase tracking-widest text-[10px]">
              <Lock className="h-4 w-4" /> LOCK_PROTOCOL_ENGAGED
            </div>
            <p className="text-[11px] text-rose-700 leading-relaxed font-bold">
              MODIFICATION_RESTRICTED: This scheme is currently linked to active subject registries. Edits are disabled to preserve evaluation integrity.
            </p>
          </div>
        )}

        {/* Logical Constraints Panel */}
        <div className="space-y-5 pt-4 flex-1">
          <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
            <ShieldAlert className="h-3.5 w-3.5" /> Registry_Constraints
          </h3>
          <div className="space-y-4">
            {[
              { label: 'Weight Ceiling', val: `${MAX_SINGLE_WEIGHT}%`, desc: 'Max weight per single logic point' },
              { label: 'Raw Mark Max', val: MAX_RAW_MARK.toString(), desc: 'Institutional max assessment points' },
              { label: 'Node Granularity', val: `${MIN_COMPONENTS} Items`, desc: 'Minimum required logical distribution' }
            ].map((rule, idx) => (
              <div key={idx} className="flex gap-4">
                <div className="h-1.5 w-1.5 rounded-full bg-[var(--color-primary)] mt-1.5 shrink-0 opacity-40 shadow-[0_0_8px_var(--color-primary)]" />
                <div className="space-y-1">
                   <p className="text-[10px] font-bold text-[var(--color-foreground)] uppercase tracking-tight">{rule.label} [{rule.val}]</p>
                   <p className="text-slate-400 text-[10px] font-medium leading-none">{rule.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-6 border-t border-slate-100">
           <Link href="/admin/academic/assessments/schemes">
             <button className="w-full flex items-center gap-2 text-slate-400 font-bold text-[11px] uppercase tracking-widest hover:text-[var(--color-primary)] transition-all h-10 rounded justify-start px-2 cursor-pointer">
               <ChevronLeft className="h-4 w-4" /> Back to Registry
             </button>
           </Link>
        </div>
      </aside>

      {/* ── 2. LOGIC WORKSPACE: Components Registry ── */}
      <main className="flex-1 flex flex-col bg-white overflow-hidden shadow-inner">
        <header className="h-14 bg-white border-b border-[var(--color-border)] flex items-center justify-between px-10 shrink-0 z-10 sticky top-0">
          <div className="flex items-center gap-4">
            <Link href="/admin/academic/assessments/schemes" className="p-2 rounded hover:bg-slate-50 text-slate-400 transition-colors">
              <ChevronLeft className="h-4 w-4" />
            </Link>
            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
              <div className="h-5 w-5 rounded bg-[var(--color-sidebar-active-bg)] flex items-center justify-center text-[var(--color-primary)]">
                <LayoutGrid className="h-3 w-3" />
              </div>
              <span>Admin</span>
              <ChevronRight className="h-3 w-3" />
              <span className="text-[var(--color-foreground)]">Assessment Logic Registry</span>
            </div>
          </div>
          <div className="flex items-center gap-6">
             <button 
                onClick={() => loadData()} 
                className="text-slate-400 hover:text-[var(--color-primary)] transition-colors cursor-pointer"
              >
                <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
              </button>
             <button 
              onClick={() => { setFormData({ label: '', weight: '', maxMark: '100' }); setShowModal('add'); }} 
              disabled={currentTotalWeight >= 100 || isLocked || loading}
              className="btn-enterprise flex items-center gap-2 h-9 px-4 disabled:opacity-50"
            >
              {isLocked ? <Lock className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />} 
              <span className="text-[12px] uppercase tracking-widest">Append Logic Node</span>
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-10">
          {loading ? (
             <div className="bg-white border border-[var(--color-border)] rounded-lg overflow-hidden shadow-sm animate-pulse">
                <div className="h-14 bg-slate-50/50 border-b border-[var(--color-border)]" />
                {[1, 2, 3, 4].map(i => <div key={i} className="h-16 border-b border-slate-50" />)}
             </div>
          ) : components.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center space-y-6 max-w-sm mx-auto">
               <div className="h-20 w-20 rounded bg-slate-50 flex items-center justify-center border border-slate-200 shadow-inner">
                  <Activity className="h-10 w-10 text-slate-300" />
               </div>
               <div className="space-y-2">
                  <h3 className="text-[14px] font-bold text-[var(--color-foreground)] uppercase tracking-widest">Logic Registry Empty</h3>
                  <p className="text-[12px] text-slate-400 leading-relaxed font-medium">
                    No assessment items have been defined for this scheme. Initialize the logic protocol by adding your first component.
                  </p>
               </div>
               <button 
                 onClick={() => { setFormData({ label: '', weight: '', maxMark: '100' }); setShowModal('add'); }} 
                 className="btn-enterprise px-8"
               >
                 Initialize_Protocol
               </button>
            </div>
          ) : (
            <div className="bg-white border border-[var(--color-border)] rounded-lg overflow-hidden shadow-sm">
              <table className="w-full text-left">
                <thead className="bg-slate-50/50 border-b border-[var(--color-border)]">
                  <tr>
                    <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Node_ID</th>
                    <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Logic_Identifier</th>
                    <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] text-center">Budget_Weight</th>
                    <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] text-center">Protocol_Max_Mark</th>
                    <th className="px-8 py-4 w-24"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {components.map((comp, idx) => (
                    <tr key={comp.id} className="group hover:bg-[var(--color-sidebar-active-bg)]/50 transition-all">
                      <td className="px-8 py-5 text-[11px] font-mono font-bold text-slate-400 group-hover:text-[var(--color-primary)]">
                        L_{ (idx + 1).toString().padStart(2, '0') }
                      </td>
                      <td className="px-8 py-5">
                         <div className="space-y-1">
                            <p className="text-[14px] font-bold text-[var(--color-foreground)] group-hover:text-[var(--color-primary)] transition-colors tracking-tight">
                              {comp.label}
                            </p>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tight">Institutional Evaluation Node</p>
                         </div>
                      </td>
                      <td className="px-8 py-5 text-center">
                        <div className="inline-flex items-center gap-3 bg-white border border-[var(--color-border)] px-3 py-1 rounded shadow-sm">
                           <span className="text-[13px] font-mono font-bold text-[var(--color-primary)] tabular-nums">{comp.weight_percentage}%</span>
                           <div className="w-8 h-1 bg-slate-100 rounded-full overflow-hidden shrink-0">
                              <div className="h-full bg-[var(--color-primary)]" style={{ width: `${comp.weight_percentage}%` }} />
                           </div>
                        </div>
                      </td>
                      <td className="px-8 py-5 text-center">
                        <span className="text-[13px] font-mono font-bold text-slate-600 bg-slate-50 border border-[var(--color-border)] px-3 py-1 rounded">
                          {comp.max_mark.toString().padStart(3, '0')} PTS
                        </span>
                      </td>
                      <td className="px-8 py-5">
                        {!isLocked && (
                          <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity justify-end">
                            <button 
                              onClick={() => { setEditingComponent(comp); setFormData({ label: comp.label, weight: String(comp.weight_percentage), maxMark: String(comp.max_mark) }); setShowModal('edit'); }} 
                              className="p-1.5 bg-white border border-[var(--color-border)] text-slate-400 hover:text-[var(--color-primary)] hover:border-[var(--color-primary)] rounded transition-all cursor-pointer shadow-sm"
                              title="Edit Logic"
                            >
                              <Edit className="h-3.5 w-3.5" />
                            </button>
                            <button 
                              onClick={() => setDeleteId(comp.id)} 
                              className="p-1.5 bg-white border border-rose-100 text-rose-300 hover:text-rose-600 hover:border-rose-200 rounded transition-all cursor-pointer shadow-sm"
                              title="Purge Component"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                   <tr className="bg-slate-50/50">
                      <td colSpan={2} className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] text-right">Aggregated_Logic_Budget</td>
                      <td className="px-8 py-4 text-center">
                         <span className={cn("text-[14px] font-mono font-bold tabular-nums leading-none", isTotalWeightValid ? "text-emerald-600" : "text-[var(--color-foreground)]")}>
                           {currentTotalWeight.toFixed(2)}% / 100%
                         </span>
                      </td>
                      <td colSpan={2} />
                   </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {/* ── 3. OPERATIONAL DIALOGS ── */}
      
      {/* Creation/Edit Protocol */}
      <Dialog 
        open={!!showModal} 
        onClose={() => setShowModal(null)} 
        title={showModal === 'add' ? 'Protocol_Initialization_Draft' : 'Registry_Update_Protocol'}
        className="max-w-3xl"
      >
        <div className="grid grid-cols-1 md:grid-cols-5 gap-10 pt-6">
          <div className="md:col-span-3 space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] px-1">Logic_Identifier (Label)</label>
              <Input 
                value={formData.label} 
                onChange={(e) => setFormData({...formData, label: e.target.value})} 
                placeholder="e.g. SEM_FINAL_EXAM" 
                className="h-11 border-[var(--color-border)] rounded shadow-sm font-bold tracking-tight px-4 focus:ring-[var(--color-primary)]" 
              />
            </div>
            
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] px-1">Budget_Weight (%)</label>
                <Input 
                  type="number" 
                  value={formData.weight} 
                  onChange={(e) => setFormData({...formData, weight: e.target.value})} 
                  className="h-11 font-mono font-bold border-[var(--color-border)] rounded px-4 text-[var(--color-primary)]" 
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] px-1">Standards_Max_Mark</label>
                <Input 
                  type="number" 
                  value={formData.maxMark} 
                  onChange={(e) => setFormData({...formData, maxMark: e.target.value})} 
                  className="h-11 font-mono font-bold border-[var(--color-border)] rounded px-4" 
                />
              </div>
            </div>

            <div className="flex gap-4 pt-8 border-t border-slate-100">
              <Button variant="ghost" className="flex-1 h-11 text-[11px] font-bold uppercase tracking-widest text-slate-400 cursor-pointer" onClick={() => setShowModal(null)}>Abort_Draft</Button>
              <Button 
                onClick={handleAction} 
                disabled={!validation.isValid || isSubmitting} 
                className="flex-1 h-11 btn-enterprise"
              >
                {isSubmitting ? <RefreshCw className="h-4 w-4 animate-spin" /> : 'Confirm_Registry_Point'}
              </Button>
            </div>
          </div>

          {/* Validation Guard Inspector */}
          <div className="md:col-span-2">
            <div className="p-5 rounded border border-[var(--color-border)] bg-[var(--color-background)] space-y-5">
              <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
                <Activity className="h-3.5 w-3.5 text-[var(--color-primary)]" /> Integrity_Validator
              </h4>
              
              <div className="space-y-4">
                {validation.errors.length > 0 ? validation.errors.map(err => (
                  <div key={err} className="flex gap-3 text-[10px] font-bold text-rose-600 bg-white p-3 rounded border border-rose-100 shadow-sm">
                    <ShieldAlert className="h-4 w-4 shrink-0" /> {err}
                  </div>
                )) : (
                  <div className="flex gap-3 text-[10px] font-bold text-emerald-600 bg-white p-3 rounded border border-emerald-100 shadow-sm">
                    <ShieldCheck className="h-4 w-4 shrink-0" /> Analytical logic secured.
                  </div>
                )}
                
                {validation.isValid && (
                  <div className="p-4 bg-[var(--color-primary)] text-white rounded space-y-2 shadow-md">
                     <p className="text-[10px] font-black uppercase tracking-tight opacity-75">Impact_Projection</p>
                    <p className="text-[11px] font-bold leading-relaxed">
                      Committing node will allocate <strong>{formData.weight}%</strong> of the aggregated evaluation credit to this point.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </Dialog>

      {/* Logic Purge Protocol */}
      <Dialog 
        open={!!deleteId} 
        onClose={() => setDeleteId(null)} 
        title="Logic_Purge_Protocol"
        className="max-w-md"
      >
        <div className="space-y-6 pt-4 text-center">
          <div className="h-16 w-16 bg-rose-50 text-rose-600 rounded border border-rose-100 flex items-center justify-center mx-auto mb-2 shadow-sm">
            <Trash2 className="h-8 w-8" />
          </div>
          <div className="space-y-2 px-4">
             <h3 className="font-bold text-[var(--color-foreground)] uppercase tracking-tight text-[15px]">Irreversible_Registry_Deletion</h3>
             <p className="text-[12px] text-slate-500 leading-relaxed font-medium italic">
               Purging this logic point will invalidate associated evaluation records and restore allocated budget to the global registry.
             </p>
          </div>
          <div className="flex gap-4 pt-4">
            <Button variant="ghost" className="flex-1 cursor-pointer h-11 text-[11px] font-bold uppercase tracking-widest text-slate-400" onClick={() => setDeleteId(null)}>Abort_Purge</Button>
            <Button className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-black h-11 uppercase tracking-widest text-[11px] shadow-lg shadow-rose-100" onClick={handleDelete}>Execute_Purge</Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}