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
  Zap,
  X,
  ArrowRight,
  BarChart3,
  PieChart,
  TrendingUp,
} from 'lucide-react';

// ─── ENTERPRISE COMPONENTS ──────────────────────────────────────────────────

function StatusBadge({ isActive }: { isActive: boolean }) {
  return (
    <span className={cn(
      "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
      isActive 
        ? "bg-emerald-50 text-emerald-700 border border-emerald-200" 
        : "bg-slate-100 text-slate-500 border border-slate-200"
    )}>
      <span className={cn("h-1.5 w-1.5 rounded-full", isActive ? "bg-emerald-500 animate-pulse" : "bg-slate-400")} />
      {isActive ? "Active" : "Inactive"}
    </span>
  );
}

function StatCard({ label, value, icon: Icon, color = "indigo" }: { 
  label: string; 
  value: number | string; 
  icon: React.ElementType;
  color?: "indigo" | "emerald" | "amber" | "purple";
}) {
  const colorClasses = {
    indigo: "bg-indigo-50 text-indigo-600 border-indigo-100",
    emerald: "bg-emerald-50 text-emerald-600 border-emerald-100",
    amber: "bg-amber-50 text-amber-600 border-amber-100",
    purple: "bg-purple-50 text-purple-600 border-purple-100",
  };
  
  return (
    <div className={cn("rounded-xl border p-4", colorClasses[color])}>
      <div className="flex items-center justify-between mb-2">
        <Icon className="h-4 w-4 opacity-70" />
        <span className="text-2xl font-bold">{value}</span>
      </div>
      <p className="text-[10px] font-bold uppercase tracking-wider opacity-70">{label}</p>
    </div>
  );
}

// ─── MAIN PAGE ──────────────────────────────────────────────────────────────

export default function AssessmentSchemesPage() {
  const queryClient = useQueryClient();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newSchemeName, setNewSchemeName] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState<{ open: boolean; scheme: AssessmentSchemeWithStats | null; confirmText: string }>({ 
    open: false, 
    scheme: null, 
    confirmText: '' 
  });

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

  const completionRate = stats.total > 0 ? Math.round((stats.complete / stats.total) * 100) : 0;

  const createMutation = useMutation({
    mutationFn: createAssessmentSchemeAction,
    onSuccess: (result) => {
      if (result.success) {
        toast.success('Assessment scheme created successfully');
        setShowCreateModal(false);
        setNewSchemeName('');
        queryClient.invalidateQueries({ queryKey: ['academic', 'assessmentSchemes'] });
      } else {
        toast.error(result.error?.message || 'Failed to create scheme');
      }
    },
  });

  const toggleMutation = useMutation({
    mutationFn: toggleAssessmentSchemeStatusAction,
    onSuccess: (result) => {
      if (result.success) {
        toast.success('Scheme status updated');
        queryClient.invalidateQueries({ queryKey: ['academic', 'assessmentSchemes'] });
      } else {
        toast.error('Failed to update status');
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteAssessmentSchemeAction,
    onSuccess: (result) => {
      if (result.success) {
        toast.success('Scheme deleted successfully');
        setDeleteConfirm({ open: false, scheme: null, confirmText: '' });
        queryClient.invalidateQueries({ queryKey: ['academic', 'assessmentSchemes'] });
      } else {
        toast.error('Failed to delete scheme');
      }
    },
  });

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header Bar */}
      <header className="sticky top-0 z-20 bg-white border-b border-slate-200 shadow-sm">
        <div className="px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 bg-indigo-600 rounded-xl flex items-center justify-center shadow-sm">
                <ClipboardList className="h-4.5 w-4.5 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-slate-900 tracking-tight">Assessment Schemes</h1>
                <p className="text-[11px] text-slate-500 font-medium">
                  Grading frameworks and evaluation criteria
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <button
                onClick={() => refetch()}
                disabled={isLoading}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="px-8 py-6">
        <div className="max-w-[1400px] mx-auto">
          
          {/* Stats Row */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Schemes</p>
                  <p className="text-3xl font-bold text-slate-900 mt-1">{stats.total}</p>
                </div>
                <div className="h-12 w-12 rounded-xl bg-indigo-50 flex items-center justify-center">
                  <Database className="h-5 w-5 text-indigo-600" />
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Active Schemes</p>
                  <p className="text-3xl font-bold text-emerald-600 mt-1">{stats.active}</p>
                </div>
                <div className="h-12 w-12 rounded-xl bg-emerald-50 flex items-center justify-center">
                  <CheckCircle className="h-5 w-5 text-emerald-600" />
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Completion Rate</p>
                  <p className="text-3xl font-bold text-amber-600 mt-1">{completionRate}%</p>
                </div>
                <div className="h-12 w-12 rounded-xl bg-amber-50 flex items-center justify-center">
                  <PieChart className="h-5 w-5 text-amber-600" />
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Complete Schemes</p>
                  <p className="text-3xl font-bold text-purple-600 mt-1">{stats.complete}</p>
                </div>
                <div className="h-12 w-12 rounded-xl bg-purple-50 flex items-center justify-center">
                  <TrendingUp className="h-5 w-5 text-purple-600" />
                </div>
              </div>
            </div>
          </div>

          {/* Main Content Grid */}
          <div className="grid grid-cols-12 gap-6">
            
            {/* Left Panel - Create Form */}
            <div className="col-span-12 lg:col-span-4">
              <div className="sticky top-24 space-y-5">
                {/* Create Card */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-white">
                    <div className="flex items-center gap-2">
                      <Plus className="h-4 w-4 text-indigo-600" />
                      <h2 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                        Create Assessment Scheme
                      </h2>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">
                      Add a new grading framework to the catalog
                    </p>
                  </div>
                  
                  <div className="p-5">
                    <div className="space-y-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                          Scheme Name <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={newSchemeName}
                          onChange={(e) => setNewSchemeName(e.target.value)}
                          placeholder="e.g., Standard Grading Scale"
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-500/20 transition-all"
                        />
                      </div>
                      
                      <button
                        onClick={() => setShowCreateModal(true)}
                        disabled={!newSchemeName.trim()}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white text-sm font-semibold rounded-lg shadow-sm transition-all cursor-pointer disabled:cursor-not-allowed"
                      >
                        <Plus className="h-4 w-4" />
                        Initialize Scheme
                      </button>
                    </div>
                  </div>
                </div>

                {/* Info Card */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                  <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3">
                    System Information
                  </h3>
                  <ul className="space-y-2 text-[11px] text-slate-500">
                    <li className="flex items-start gap-2">
                      <div className="h-1 w-1 rounded-full bg-indigo-400 mt-1.5 shrink-0" />
                      <span>Assessment schemes define grading rules and weight distributions</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="h-1 w-1 rounded-full bg-indigo-400 mt-1.5 shrink-0" />
                      <span>Schemes must reach 100% total weight before they can be activated</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="h-1 w-1 rounded-full bg-indigo-400 mt-1.5 shrink-0" />
                      <span>Activated schemes can be assigned to subjects for grading</span>
                    </li>
                  </ul>
                  
                  {/* Progress Bar */}
                  <div className="mt-4 pt-4 border-t border-slate-100">
                    <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                      <span>System Completion</span>
                      <span>{completionRate}%</span>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-indigo-600 rounded-full transition-all duration-500"
                        style={{ width: `${completionRate}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Panel - Schemes Table */}
            <div className="col-span-12 lg:col-span-8">
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                {/* Search Bar */}
                <div className="px-5 py-3 border-b border-slate-200 bg-slate-50/50">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search schemes by name..."
                      className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-500/20 transition-all"
                    />
                  </div>
                </div>

                {/* Table Content */}
                <div className="max-h-[calc(100vh-280px)] overflow-y-auto">
                  {isLoading ? (
                    <div className="p-6 space-y-3">
                      {[1, 2, 3, 4, 5].map((i) => (
                        <div key={i} className="h-16 bg-slate-100 rounded-lg animate-pulse" />
                      ))}
                    </div>
                  ) : filteredSchemes.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 text-center">
                      <div className="h-16 w-16 rounded-full bg-slate-100 flex items-center justify-center mb-4">
                        <Database className="h-8 w-8 text-slate-300" />
                      </div>
                      <p className="text-sm font-medium text-slate-500">No schemes found</p>
                      <p className="text-xs text-slate-400 mt-1">Create your first assessment scheme to get started</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {filteredSchemes.map((scheme) => (
                        <div key={scheme.id} className="group hover:bg-slate-50/50 transition-colors">
                          <div className="px-5 py-4">
                            <div className="flex items-center justify-between">
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-3 flex-wrap">
                                  <h3 className="text-sm font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                                    {scheme.name}
                                  </h3>
                                  <StatusBadge isActive={scheme.is_active} />
                                  {scheme.is_complete && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                      <CheckCircle className="h-2.5 w-2.5" />
                                      Complete
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-4 mt-2 text-xs text-slate-500">
                                  <span className="flex items-center gap-1">
                                    <Files className="h-3 w-3" />
                                    {scheme.components_count} component{scheme.components_count !== 1 ? 's' : ''}
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <BarChart3 className="h-3 w-3" />
                                    Total weight: {scheme.total_weight}%
                                  </span>
                                </div>
                              </div>
                              
                              <div className="flex items-center gap-2 shrink-0">
                                {/* Weight Progress */}
                                <div className="hidden sm:block w-24">
                                  <div className="flex justify-between text-[9px] text-slate-400 mb-0.5">
                                    <span>Weight</span>
                                    <span>{scheme.total_weight}%</span>
                                  </div>
                                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                    <div 
                                      className={cn(
                                        "h-full rounded-full transition-all",
                                        scheme.is_complete ? "bg-emerald-500" : "bg-amber-500"
                                      )}
                                      style={{ width: `${Math.min(scheme.total_weight, 100)}%` }}
                                    />
                                  </div>
                                </div>
                                
                                {/* Actions */}
                                <Link
                                  href={`/admin/academic/assessments/schemes/${scheme.id}`}
                                  className="p-2 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                                >
                                  <Zap className="h-4 w-4" />
                                </Link>
                                
                                <button
                                  onClick={() => toggleMutation.mutate(scheme.id)}
                                  className={cn(
                                    "p-2 rounded-lg transition-colors",
                                    scheme.is_active 
                                      ? "text-slate-400 hover:text-amber-600 hover:bg-amber-50" 
                                      : "text-slate-400 hover:text-emerald-600 hover:bg-emerald-50"
                                  )}
                                >
                                  <Power className="h-4 w-4" />
                                </button>
                                
                                <button
                                  onClick={() => setDeleteConfirm({ open: true, scheme, confirmText: '' })}
                                  className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Create Scheme Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowCreateModal(false)}>
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-indigo-50 flex items-center justify-center">
                    <ClipboardList className="h-5 w-5 text-indigo-600" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900">Create Assessment Scheme</h3>
                    <p className="text-xs text-slate-500 mt-0.5">Define a new grading framework</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-slate-700">Scheme Name</label>
                <input
                  type="text"
                  value={newSchemeName}
                  onChange={(e) => setNewSchemeName(e.target.value)}
                  placeholder="e.g., Standard Grading Scale"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-500/20 transition-all"
                  autoFocus
                />
              </div>

              <div className="bg-slate-50 rounded-lg p-3 text-xs text-slate-500">
                <p>You will be able to add grading components and set weight distributions after creation.</p>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={() => createMutation.mutate({ name: newSchemeName.trim() })}
                  disabled={!newSchemeName.trim() || createMutation.isPending}
                  className="flex-1 px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  {createMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin mx-auto" />
                  ) : (
                    'Create Scheme'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm.open && deleteConfirm.scheme && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setDeleteConfirm({ open: false, scheme: null, confirmText: '' })}>
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-red-50 flex items-center justify-center">
                  <AlertTriangle className="h-5 w-5 text-red-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">Delete Assessment Scheme</h3>
                  <p className="text-xs text-slate-500 mt-0.5">This action cannot be undone</p>
                </div>
              </div>

              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <p className="text-sm font-medium text-red-800">
                  You are about to delete "{deleteConfirm.scheme.name}"
                </p>
                <p className="text-xs text-red-600 mt-1">
                  This scheme has {deleteConfirm.scheme.components_count} component(s) that will also be removed.
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-slate-700">
                  Type <span className="font-mono bg-slate-100 px-1 rounded">{deleteConfirm.scheme.name}</span> to confirm
                </label>
                <input
                  type="text"
                  value={deleteConfirm.confirmText}
                  onChange={(e) => setDeleteConfirm((prev) => ({ ...prev, confirmText: e.target.value }))}
                  placeholder={deleteConfirm.scheme.name}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-red-300 focus:ring-2 focus:ring-red-500/20 transition-all"
                  autoFocus
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setDeleteConfirm({ open: false, scheme: null, confirmText: '' })}
                  className="flex-1 px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={() => deleteMutation.mutate(deleteConfirm.scheme!.id)}
                  disabled={deleteConfirm.confirmText !== deleteConfirm.scheme.name || deleteMutation.isPending}
                  className="flex-1 px-4 py-2 text-sm font-medium bg-red-600 hover:bg-red-700 disabled:bg-red-300 text-white rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  {deleteMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin mx-auto" />
                  ) : (
                    'Permanently Delete'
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