'use client';

import React, { useState } from 'react';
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
import { queryKeys } from '@/shared/lib/query-keys';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Dialog } from '@/shared/components/ui/dialog';
import {
  ClipboardList,
  CheckCircle,
  AlertCircle,
  Loader2,
  Plus,
  X,
  ToggleLeft,
  ToggleRight,
  ChevronRight,
  LayoutGrid,
  RefreshCw,
  Trash2,
  AlertTriangle,
  Edit,
} from 'lucide-react';

export default function AssessmentSchemesPage() {
  const queryClient = useQueryClient();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newSchemeName, setNewSchemeName] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState<{ open: boolean; scheme: AssessmentSchemeWithStats | null; confirmText: string }>({ open: false, scheme: null, confirmText: '' });

  const { data: schemes = [], isLoading, refetch } = useQuery({
    queryKey: ['academic', 'assessmentSchemes'] as const,
    queryFn: getAllAssessmentSchemesAction,
    select: (result) => {
      if (result.success && result.data) return result.data as AssessmentSchemeWithStats[];
      return [];
    },
  });

  const createMutation = useMutation({
    mutationFn: createAssessmentSchemeAction,
    onSuccess: (result) => {
      if (result.success) {
        toast.success(result.message || 'Scheme created');
        setShowCreateModal(false);
        setNewSchemeName('');
        queryClient.invalidateQueries({ queryKey: ['academic', 'assessmentSchemes'] });
      } else {
        toast.error(result.error?.message || 'Failed to create scheme');
      }
    },
    onError: () => toast.error('An unexpected error occurred'),
  });

  const toggleMutation = useMutation({
    mutationFn: toggleAssessmentSchemeStatusAction,
    onSuccess: (result) => {
      if (result.success) {
        toast.success(result.message || 'Status updated');
        queryClient.invalidateQueries({ queryKey: ['academic', 'assessmentSchemes'] });
      } else {
        toast.error(result.error?.message || 'Failed to update status');
      }
    },
    onError: () => toast.error('An unexpected error occurred'),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteAssessmentSchemeAction,
    onSuccess: (result) => {
      if (result.success) {
        toast.success(result.message || 'Scheme deleted');
        setDeleteConfirm({ open: false, scheme: null, confirmText: '' });
        queryClient.invalidateQueries({ queryKey: ['academic', 'assessmentSchemes'] });
      } else {
        toast.error(result.error?.message || 'Failed to delete scheme');
      }
    },
    onError: () => toast.error('An unexpected error occurred'),
  });

  return (
    <div className="flex flex-col h-full bg-slate-50 min-h-screen font-sans text-slate-900">
      <div className="bg-white border-b px-6 py-3 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-slate-500 text-sm">
            <LayoutGrid className="h-4 w-4" />
            <span>Academic</span>
            <ChevronRight className="h-3 w-3" />
            <Link href="/admin/academic/assessments" className="hover:text-slate-700">Assessments</Link>
            <ChevronRight className="h-3 w-3" />
            <span className="text-slate-900 font-semibold">Schemes</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isLoading} className="h-8 text-xs">
            <RefreshCw className={`mr-2 h-3 w-3 ${isLoading ? 'animate-spin' : ''}`} />
            Sync
          </Button>
          <Button size="sm" onClick={() => setShowCreateModal(true)} className="h-8 text-xs gap-1 bg-indigo-600 hover:bg-indigo-700">
            <Plus className="h-3 w-3" />
            New Scheme
          </Button>
        </div>
      </div>

      <div className="flex-1 p-6">
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => <div key={i} className="h-48 bg-white border rounded-lg animate-pulse" />)}
          </div>
        ) : schemes.length === 0 ? (
          <div className="max-w-md mx-auto mt-20 text-center">
            <div className="p-8 bg-white border rounded-lg">
              <ClipboardList className="h-12 w-12 mx-auto text-slate-300 mb-4" />
              <h3 className="text-lg font-semibold text-slate-700 mb-2">No Assessment Schemes</h3>
              <p className="text-sm text-slate-500 mb-4">Create assessment schemes to define how student performance is evaluated.</p>
              <Button onClick={() => setShowCreateModal(true)} className="gap-2 bg-indigo-600 hover:bg-indigo-700">
                <Plus className="h-4 w-4" />
                Create First Scheme
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {schemes.map((scheme) => (
              <div key={scheme.id} className="bg-white border rounded-lg overflow-hidden hover:shadow-md transition-shadow">
                <div className="p-5">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-slate-800 truncate">{scheme.name}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-slate-500">{scheme.components_count} component{scheme.components_count !== 1 ? 's' : ''}</span>
                        {scheme.total_weight > 0 && <span className="text-xs text-slate-400">• {scheme.total_weight}%</span>}
                      </div>
                    </div>
                    <button onClick={() => toggleMutation.mutate(scheme.id)} className="p-1.5 rounded hover:bg-slate-100 cursor-pointer disabled:opacity-50" title={scheme.is_active ? 'Deactivate' : 'Activate'} disabled={toggleMutation.isPending}>
                      {scheme.is_active ? <ToggleRight className="h-5 w-5 text-emerald-500" /> : <ToggleLeft className="h-5 w-5 text-slate-400" />}
                    </button>
                  </div>

                  <div className="mb-4">
                    {scheme.components_count === 0 ? (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium bg-slate-100 text-slate-600"><AlertCircle className="h-3 w-3" />No Components</span>
                    ) : scheme.is_complete ? (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium bg-emerald-100 text-emerald-700"><CheckCircle className="h-3 w-3" />Complete (100%)</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium bg-amber-100 text-amber-700"><AlertTriangle className="h-3 w-3" />Incomplete ({scheme.total_weight}%)</span>
                    )}
                  </div>

                  <div className="mb-4">
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className={`h-full transition-all ${scheme.is_complete ? 'bg-emerald-500' : 'bg-amber-500'}`} style={{ width: `${Math.min(scheme.total_weight, 100)}%` }} />
                    </div>
                    <p className="text-xs text-slate-500 mt-1">{scheme.total_weight}% weight allocated</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Link href={`/admin/academic/assessments/schemes/${scheme.id}`} className="flex-1">
                      <Button variant="outline" size="sm" className="w-full gap-1">
                        <Edit className="h-3 w-3" />
                        Manage
                      </Button>
                    </Link>
                    <button onClick={() => setDeleteConfirm({ open: true, scheme, confirmText: '' })} className="p-2 rounded hover:bg-red-50 text-red-500 cursor-pointer" title="Delete">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Dialog open={showCreateModal} onClose={() => setShowCreateModal(false)} title="" className="max-w-md">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-lg flex items-center gap-2">
              <ClipboardList className="h-5 w-5 text-indigo-600" />
              Create Assessment Scheme
            </h3>
            <button onClick={() => setShowCreateModal(false)} className="p-1 rounded hover:bg-slate-100 cursor-pointer">
              <X className="h-5 w-5" />
            </button>
          </div>
          <p className="text-sm text-slate-500">Create a new assessment scheme. You can add components after creating.</p>
          <div>
            <label className="text-sm font-medium">Scheme Name</label>
            <Input value={newSchemeName} onChange={(e) => setNewSchemeName(e.target.value)} placeholder="e.g., Primary Model" className="mt-1" autoFocus />
          </div>
          <div className="flex gap-3 pt-2">
            <Button variant="outline" onClick={() => setShowCreateModal(false)} className="flex-1">Cancel</Button>
            <Button onClick={() => createMutation.mutate({ name: newSchemeName.trim() })} disabled={!newSchemeName.trim() || createMutation.isPending} className="flex-1 bg-indigo-600 hover:bg-indigo-700">
              {createMutation.isPending ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Creating...</> : 'Create Scheme'}
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog open={deleteConfirm.open} onClose={() => setDeleteConfirm({ open: false, scheme: null, confirmText: '' })} title="" className="max-w-md">
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
            <AlertTriangle className="h-6 w-6 text-red-600" />
            <div>
              <h3 className="font-semibold text-red-900">Delete Scheme?</h3>
              <p className="text-sm text-red-700">This action cannot be undone.</p>
            </div>
          </div>
          <div className="p-4 bg-slate-50 rounded-lg">
            <p className="font-medium">{deleteConfirm.scheme?.name}</p>
            <p className="text-sm text-slate-500">{deleteConfirm.scheme?.components_count} components</p>
          </div>
          <p className="text-sm text-slate-600">Type <span className="font-mono font-bold bg-slate-100 px-1 rounded">{deleteConfirm.scheme?.name}</span> to confirm:</p>
          <Input value={deleteConfirm.confirmText} onChange={(e) => setDeleteConfirm((prev) => ({ ...prev, confirmText: e.target.value }))} placeholder="Type scheme name to confirm" className="font-mono" autoFocus />
          <div className="flex gap-3 pt-2">
            <Button variant="outline" onClick={() => setDeleteConfirm({ open: false, scheme: null, confirmText: '' })} className="flex-1">Cancel</Button>
            <Button onClick={() => deleteConfirm.scheme && deleteMutation.mutate(deleteConfirm.scheme.id)} disabled={deleteConfirm.confirmText !== deleteConfirm.scheme?.name || deleteMutation.isPending} className="flex-1 bg-red-600 hover:bg-red-700">
              Delete Scheme
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
