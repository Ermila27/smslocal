'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  getAssessmentSchemeWithComponentsAction,
  createSchemeComponentAction,
  updateSchemeComponentAction,
  deleteSchemeComponentAction,
} from '@/modules/academic/actions/assessment.actions';
import type { SchemeComponent } from '@/modules/academic/types/academic.types';
import { cn } from '@/lib/utils';
import { queryKeys } from '@/lib/query-keys';
import {
  RefreshCw, 
  Plus, 
  Trash2, 
  CheckCircle2, 
  AlertTriangle, 
  Activity,
  X, 
  Lock,
  AlertCircle,
  CheckCircle,
  ArrowLeft,
  Edit3,
  Percent,
  FileText,
  Database,
  Loader2,
} from 'lucide-react';

// ─── Business Constants ──────────────────────────────────────────────────────
const MIN_COMPONENTS = 3;
const MAX_SINGLE_WEIGHT = 60;
const MAX_RAW_MARK = 100;

// ─── Helper Components ──────────────────────────────────────────────────────

function StatusBadge({ isOperational }: { isOperational: boolean }) {
  return (
    <span className={cn(
      "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
      isOperational 
        ? "bg-emerald-50 text-emerald-700 border border-emerald-200" 
        : "bg-amber-50 text-amber-700 border border-amber-200"
    )}>
      <span className={cn("h-1.5 w-1.5 rounded-full", isOperational ? "bg-emerald-500 animate-pulse" : "bg-amber-500")} />
      {isOperational ? "Operational" : "Pending"}
    </span>
  );
}

// ─── Main Component ─────────────────────────────────────────────────────────

export default function SchemeDetailPage() {
  const params = useParams();
  const schemeId = params.id as string;
  const queryClient = useQueryClient();

  const [showModal, setShowModal] = useState<'add' | 'edit' | null>(null);
  const [editingComponent, setEditingComponent] = useState<SchemeComponent | null>(null);
  const [formData, setFormData] = useState({ label: '', weight: '', maxMark: '100' });
  const [deleteId, setDeleteId] = useState<string | null>(null);

  // ─── Data Loading with React Query ─────────────────────────────────────────
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: queryKeys.academic.schemes.detail(schemeId),
    queryFn: async () => {
      const res = await getAssessmentSchemeWithComponentsAction(schemeId);
      if (!res.success) throw new Error(res.error?.message || 'Failed to load scheme');
      return res.data!;
    },
  });

  const scheme = data?.scheme ?? null;
  const components = data?.components ?? [];
  const isLocked = !!data?.isLocked;

  // ─── System Calculations ───────────────────────────────────────────────────
  const currentTotalWeight = useMemo(() => components.reduce((sum, c) => sum + (c.weight_percentage || 0), 0), [components]);
  const isCountValid = components.length >= MIN_COMPONENTS;
  const isTotalWeightValid = currentTotalWeight === 100;
  const isSchemaOperational = isCountValid && isTotalWeightValid;

  // ─── Validation ────────────────────────────────────────────────────────────
  const validation = useMemo(() => {
    const w = parseInt(formData.weight) || 0;
    const m = parseInt(formData.maxMark) || 0;
    const errors: string[] = [];

    if (w > MAX_SINGLE_WEIGHT) errors.push(`Maximum weight per component is ${MAX_SINGLE_WEIGHT}%`);
    
    const otherWeight = showModal === 'edit' 
      ? components.filter(c => c.id !== editingComponent?.id).reduce((s, c) => s + c.weight_percentage, 0)
      : currentTotalWeight;
    if (otherWeight + w > 100) errors.push(`Remaining budget: ${100 - otherWeight}%`);
    
    if (m > MAX_RAW_MARK) errors.push(`Maximum raw mark is ${MAX_RAW_MARK}`);
    if (m > 0 && m < 5) errors.push("Minimum raw mark is 5");
    if (formData.label.length < 3) errors.push("Label must be at least 3 characters");

    return { 
      errors, 
      isValid: errors.length === 0 && w > 0 && m > 0 && formData.label.length >= 3 
    };
  }, [formData, components, showModal, editingComponent, currentTotalWeight]);

  // ─── Mutations ─────────────────────────────────────────────────────────────
  const createMutation = useMutation({
    mutationFn: (payload: { label: string; weight_percentage: number; max_mark: number }) =>
      createSchemeComponentAction({ ...payload, scheme_id: schemeId }),
    onSuccess: () => {
      toast.success('Component added');
      setShowModal(null);
      setFormData({ label: '', weight: '', maxMark: '100' });
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.schemes.detail(schemeId) });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: (payload: { component_id: string; label: string; weight_percentage: number; max_mark: number }) =>
      updateSchemeComponentAction(payload),
    onSuccess: () => {
      toast.success('Component updated');
      setShowModal(null);
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.schemes.detail(schemeId) });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteSchemeComponentAction,
    onSuccess: () => {
      toast.success('Component deleted');
      setDeleteId(null);
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.schemes.detail(schemeId) });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const handleAction = () => {
    if (!validation.isValid) return;
    const payload = { 
      label: formData.label.trim(), 
      weight_percentage: parseInt(formData.weight), 
      max_mark: parseInt(formData.maxMark) 
    };

    if (showModal === 'add') {
      createMutation.mutate(payload);
    } else {
      updateMutation.mutate({ ...payload, component_id: editingComponent!.id });
    }
  };

  const getComponentBudgetStatus = () => {
    if (isTotalWeightValid) return { text: "100% Complete", color: "text-emerald-600", bg: "bg-emerald-50" };
    if (currentTotalWeight > 100) return { text: "Over Budget", color: "text-red-600", bg: "bg-red-50" };
    return { text: `${100 - currentTotalWeight}% Remaining`, color: "text-amber-600", bg: "bg-amber-50" };
  };

  const budgetStatus = getComponentBudgetStatus();

  // ─── Loading Skeleton ──────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="animate-pulse">
        <div className="flex items-center gap-3 mb-6">
          <div className="h-8 w-8 bg-slate-200 rounded-lg" />
          <div className="space-y-1.5">
            <div className="h-5 w-48 bg-slate-200 rounded" />
            <div className="h-3 w-36 bg-slate-200 rounded" />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="h-3 w-24 bg-slate-200 rounded mb-3" />
              <div className="h-8 w-16 bg-slate-200 rounded" />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-12 lg:col-span-4 space-y-5">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                <div className="h-3 w-28 bg-slate-200 rounded mb-4" />
                <div className="space-y-3">
                  <div className="h-4 w-32 bg-slate-200 rounded" />
                  <div className="h-4 w-24 bg-slate-200 rounded" />
                </div>
              </div>
            ))}
          </div>
          <div className="col-span-12 lg:col-span-8">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-16 bg-slate-100 rounded-lg" />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ─── Error State ───────────────────────────────────────────────────────────
  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <div className="h-12 w-12 rounded-full bg-red-50 border border-red-200 flex items-center justify-center mb-4">
          <AlertCircle className="h-6 w-6 text-red-500" />
        </div>
        <p className="text-sm font-semibold text-slate-900">Failed to load scheme</p>
        <p className="text-xs text-slate-500 mt-1 mb-4">An error occurred while fetching scheme data.</p>
        <button
          onClick={() => refetch()}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/academic/setup/schemes"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 bg-indigo-600 rounded-xl flex items-center justify-center shadow-sm">
              <FileText className="h-4 w-4 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 tracking-tight">
                {scheme?.name || 'Assessment Scheme'}
              </h1>
              <p className="text-[11px] text-slate-500 font-medium">
                Grading framework and component configuration
              </p>
            </div>
          </div>
        </div>
        
        <button
          onClick={() => refetch()}
          disabled={isLoading}
          className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>
          
          {/* Stats Overview */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Components</p>
                  <p className="text-3xl font-bold text-slate-900 mt-1">{components.length}</p>
                </div>
                <div className="h-12 w-12 rounded-xl bg-indigo-50 flex items-center justify-center">
                  <Database className="h-5 w-5 text-indigo-600" />
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Weight</p>
                  <p className={cn("text-3xl font-bold mt-1", isTotalWeightValid ? "text-emerald-600" : "text-amber-600")}>
                    {currentTotalWeight}%
                  </p>
                </div>
                <div className={cn("h-12 w-12 rounded-xl flex items-center justify-center", isTotalWeightValid ? "bg-emerald-50" : "bg-amber-50")}>
                  <Percent className={cn("h-5 w-5", isTotalWeightValid ? "text-emerald-600" : "text-amber-600")} />
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Status</p>
                  <div className="mt-1">
                    <StatusBadge isOperational={isSchemaOperational} />
                  </div>
                </div>
                <div className="h-12 w-12 rounded-xl bg-slate-50 flex items-center justify-center">
                  <Activity className="h-5 w-5 text-slate-500" />
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Min Components Required</p>
                  <p className="text-3xl font-bold text-slate-900 mt-1">{components.length}/{MIN_COMPONENTS}</p>
                </div>
                <div className="h-12 w-12 rounded-xl bg-slate-50 flex items-center justify-center">
                  <CheckCircle2 className={cn("h-5 w-5", isCountValid ? "text-emerald-500" : "text-slate-400")} />
                </div>
              </div>
            </div>
          </div>

          {/* Main Content Grid */}
          <div className="grid grid-cols-12 gap-6">
            
            {/* Left Panel - Scheme Info & Rules */}
            <div className="col-span-12 lg:col-span-4 space-y-5">
              {/* Scheme Info Card */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-white">
                  <h2 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Scheme Information
                  </h2>
                </div>
                <div className="p-5 space-y-4">
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Name</p>
                    <p className="text-base font-bold text-slate-900 mt-1">{scheme?.name || '—'}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Status</p>
                    <div className="mt-1">
                      <StatusBadge isOperational={isSchemaOperational} />
                    </div>
                  </div>
                  {!isSchemaOperational && (
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                        <p className="text-[11px] text-amber-700">
                          {!isCountValid && `Add ${MIN_COMPONENTS - components.length} more component(s). `}
                          {!isTotalWeightValid && `Adjust weight distribution to reach 100% (currently ${currentTotalWeight}%).`}
                        </p>
                      </div>
                    </div>
                  )}
                  {isLocked && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                      <div className="flex items-start gap-2">
                        <Lock className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                        <p className="text-[11px] text-red-700">
                          This scheme is locked and cannot be modified because it's currently in use.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Weight Budget Card */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-white">
                  <h2 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Weight Budget
                  </h2>
                </div>
                <div className="p-5 space-y-4">
                  <div>
                    <div className="flex justify-between text-xs text-slate-600 mb-1">
                      <span>Allocation</span>
                      <span className={cn("font-bold", budgetStatus.color)}>{budgetStatus.text}</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div 
                        className={cn("h-full rounded-full transition-all duration-500", isTotalWeightValid ? "bg-emerald-500" : "bg-indigo-600")}
                        style={{ width: `${Math.min(currentTotalWeight, 100)}%` }}
                      />
                    </div>
                  </div>
                  <div className="pt-2 space-y-2">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-500">Used</span>
                      <span className="font-mono font-bold">{currentTotalWeight}%</span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-500">Remaining</span>
                      <span className="font-mono font-bold">{Math.max(0, 100 - currentTotalWeight)}%</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Rules Card */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-white">
                  <h2 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    System Rules
                  </h2>
                </div>
                <div className="p-5 space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="h-5 w-5 rounded-full bg-indigo-100 flex items-center justify-center shrink-0 mt-0.5">
                      <span className="text-[9px] font-bold text-indigo-600">1</span>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-700">Maximum weight per component</p>
                      <p className="text-[11px] text-slate-500">{MAX_SINGLE_WEIGHT}% of total grade</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="h-5 w-5 rounded-full bg-indigo-100 flex items-center justify-center shrink-0 mt-0.5">
                      <span className="text-[9px] font-bold text-indigo-600">2</span>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-700">Minimum components required</p>
                      <p className="text-[11px] text-slate-500">At least {MIN_COMPONENTS} assessment components</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="h-5 w-5 rounded-full bg-indigo-100 flex items-center justify-center shrink-0 mt-0.5">
                      <span className="text-[9px] font-bold text-indigo-600">3</span>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-700">Total weight must equal 100%</p>
                      <p className="text-[11px] text-slate-500">Complete budget allocation required</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Panel - Components Table */}
            <div className="col-span-12 lg:col-span-8">
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                {/* Toolbar */}
                <div className="px-5 py-3 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between">
                  <h2 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Assessment Components
                  </h2>
                  {!isLocked && currentTotalWeight < 100 && (
                    <button
                      onClick={() => { 
                        setFormData({ label: '', weight: '', maxMark: '100' }); 
                        setShowModal('add'); 
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Component
                    </button>
                  )}
                </div>

                {/* Table Content */}
                <div>
                  {components.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 text-center">
                      <div className="h-16 w-16 rounded-full bg-slate-100 flex items-center justify-center mb-4">
                        <Database className="h-8 w-8 text-slate-300" />
                      </div>
                      <p className="text-sm font-medium text-slate-500">No components configured</p>
                      <p className="text-xs text-slate-400 mt-1">Add your first assessment component to begin</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {components.map((comp, idx) => (
                        <div key={comp.id} className="group hover:bg-slate-50/50 transition-colors">
                          <div className="px-5 py-4">
                            <div className="flex items-center justify-between">
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-3 flex-wrap">
                                  <span className="text-[10px] font-mono font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded">
                                    #{idx + 1}
                                  </span>
                                  <h3 className="text-sm font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                                    {comp.label}
                                  </h3>
                                </div>
                                <div className="flex items-center gap-4 mt-2 text-xs text-slate-500">
                                  <span className="flex items-center gap-1">
                                    <Percent className="h-3 w-3" />
                                    Weight: {comp.weight_percentage}%
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <FileText className="h-3 w-3" />
                                    Max Mark: {comp.max_mark}
                                  </span>
                                </div>
                              </div>
                              
                              {!isLocked && (
                                <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <button
                                    onClick={() => {
                                      setEditingComponent(comp);
                                      setFormData({ 
                                        label: comp.label, 
                                        weight: String(comp.weight_percentage), 
                                        maxMark: String(comp.max_mark) 
                                      });
                                      setShowModal('edit');
                                    }}
                                    className="p-2 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                                  >
                                    <Edit3 className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    onClick={() => setDeleteId(comp.id)}
                                    className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Footer Summary */}
                {components.length > 0 && (
                  <div className="px-5 py-3 border-t border-slate-200 bg-slate-50/50">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-500">Total Weight</span>
                      <span className={cn("font-bold", isTotalWeightValid ? "text-emerald-600" : "text-amber-600")}>
                        {currentTotalWeight}% / 100%
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

      {/* Add/Edit Component Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowModal(null)}>
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-indigo-50 flex items-center justify-center">
                    {showModal === 'add' ? (
                      <Plus className="h-5 w-5 text-indigo-600" />
                    ) : (
                      <Edit3 className="h-5 w-5 text-indigo-600" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900">
                      {showModal === 'add' ? 'Add Component' : 'Edit Component'}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {showModal === 'add' ? 'Define a new assessment component' : 'Update component configuration'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowModal(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-700">
                    Component Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.label}
                    onChange={(e) => setFormData({ ...formData, label: e.target.value })}
                    placeholder="e.g., Final Examination"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-500/20 transition-all"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-700">
                      Weight (%) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      value={formData.weight}
                      onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                      placeholder="e.g., 30"
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-500/20 transition-all"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-700">
                      Max Mark <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      value={formData.maxMark}
                      onChange={(e) => setFormData({ ...formData, maxMark: e.target.value })}
                      placeholder="e.g., 100"
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-500/20 transition-all"
                    />
                  </div>
                </div>

                {/* Validation Errors */}
                {validation.errors.length > 0 && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-3 space-y-1">
                    {validation.errors.map((err, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-xs text-red-700">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                        {err}
                      </div>
                    ))}
                  </div>
                )}

                {/* Preview Info */}
                {validation.isValid && parseInt(formData.weight) > 0 && (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3">
                    <div className="flex items-start gap-2 text-xs text-emerald-700">
                      <CheckCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                      <span>
                        Component will add {formData.weight}% to the total weight budget.
                        {showModal === 'add' && (
                          <> Remaining after addition: {Math.max(0, 100 - (currentTotalWeight + parseInt(formData.weight) || 0))}%</>
                        )}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setShowModal(null)}
                  className="flex-1 px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAction}
                  disabled={!validation.isValid || isSubmitting}
                  className="flex-1 px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin mx-auto" />
                  ) : showModal === 'add' ? (
                    'Add Component'
                  ) : (
                    'Save Changes'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteId && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setDeleteId(null)}>
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-red-50 flex items-center justify-center">
                  <AlertTriangle className="h-5 w-5 text-red-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">Delete Component</h3>
                  <p className="text-xs text-slate-500 mt-0.5">This action cannot be undone</p>
                </div>
              </div>

              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <p className="text-sm text-red-800">
                  This component will be permanently removed from the scheme.
                </p>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setDeleteId(null)}
                  className="flex-1 px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={() => deleteMutation.mutate(deleteId)}
                  disabled={deleteMutation.isPending}
                  className="flex-1 px-4 py-2 text-sm font-medium bg-red-600 hover:bg-red-700 disabled:bg-red-300 text-white rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  {deleteMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin mx-auto" />
                  ) : (
                    'Delete Component'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}