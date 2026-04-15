'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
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
  const [schemes, setSchemes] = useState<AssessmentSchemeWithStats[]>([]);
  const [loading, setLoading] = useState(true);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newSchemeName, setNewSchemeName] = useState('');
  const [creating, setCreating] = useState(false);

  const [deleteConfirm, setDeleteConfirm] = useState<{
    open: boolean;
    scheme: AssessmentSchemeWithStats | null;
    confirmText: string;
  }>({ open: false, scheme: null, confirmText: '' });

  const loadSchemes = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getAllAssessmentSchemesAction();
      if (result.success && result.data) {
        setSchemes(result.data as AssessmentSchemeWithStats[]);
      } else {
        const errorMsg = typeof result.error === 'string' ? result.error : result.error?.message;
        toast.error(errorMsg || 'Failed to load schemes');
      }
    } catch {
      toast.error('Failed to load schemes');
    }
    setLoading(false);
  }, []);

  useEffect(() => { loadSchemes(); }, [loadSchemes]);

  const handleCreate = async () => {
    if (!newSchemeName.trim()) return;

    setCreating(true);
    try {
      const result = await createAssessmentSchemeAction({ name: newSchemeName.trim() });
      if (result.success) {
        toast.success(result.message || 'Scheme created');
        setShowCreateModal(false);
        setNewSchemeName('');
        loadSchemes();
      } else {
        const errorMsg = typeof result.error === 'string' ? result.error : result.error?.message;
        toast.error(errorMsg || 'Failed to create scheme');
      }
    } catch {
      toast.error('An unexpected error occurred');
    }
    setCreating(false);
  };

  const handleToggle = async (scheme: AssessmentSchemeWithStats) => {
    try {
      const result = await toggleAssessmentSchemeStatusAction(scheme.id);
      if (result.success) {
        toast.success(result.message || 'Status updated');
        loadSchemes();
      } else {
        const errorMsg = typeof result.error === 'string' ? result.error : result.error?.message;
        toast.error(errorMsg || 'Failed to update status');
      }
    } catch {
      toast.error('An unexpected error occurred');
    }
  };

  const handleDeleteClick = (scheme: AssessmentSchemeWithStats) => {
    setDeleteConfirm({ open: true, scheme, confirmText: '' });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteConfirm.scheme || deleteConfirm.confirmText !== deleteConfirm.scheme.name) return;

    try {
      const result = await deleteAssessmentSchemeAction(deleteConfirm.scheme.id);
      if (result.success) {
        toast.success(result.message || 'Scheme deleted');
        setDeleteConfirm({ open: false, scheme: null, confirmText: '' });
        loadSchemes();
      } else {
        const errorMsg = typeof result.error === 'string' ? result.error : result.error?.message;
        toast.error(errorMsg || 'Failed to delete scheme');
      }
    } catch {
      toast.error('An unexpected error occurred');
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 min-h-screen font-sans text-slate-900">
      {/* Top Bar */}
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
          <Button variant="outline" size="sm" onClick={loadSchemes} disabled={loading} className="h-8 text-xs">
            <RefreshCw className={`mr-2 h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
            Sync
          </Button>
          <Button size="sm" onClick={() => setShowCreateModal(true)} className="h-8 text-xs gap-1">
            <Plus className="h-3 w-3" />
            New Scheme
          </Button>
        </div>
      </div>

      <div className="flex-1 p-6">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-48 bg-white border rounded-lg animate-pulse" />
            ))}
          </div>
        ) : schemes.length === 0 ? (
          <div className="max-w-md mx-auto mt-20 text-center">
            <div className="p-8 bg-white border rounded-lg">
              <ClipboardList className="h-12 w-12 mx-auto text-slate-300 mb-4" />
              <h3 className="text-lg font-semibold text-slate-700 mb-2">No Assessment Schemes</h3>
              <p className="text-sm text-slate-500 mb-4">
                Create assessment schemes to define how student performance is evaluated.
              </p>
              <Button onClick={() => setShowCreateModal(true)} className="gap-2">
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
                        <span className="text-xs text-slate-500">
                          {scheme.components_count} component{scheme.components_count !== 1 ? 's' : ''}
                        </span>
                        {scheme.total_weight > 0 && (
                          <span className="text-xs text-slate-400">• {scheme.total_weight}%</span>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => handleToggle(scheme)}
                      className="p-1.5 rounded hover:bg-slate-100 transition-colors"
                      title={scheme.is_active ? 'Deactivate' : 'Activate'}
                    >
                      {scheme.is_active ? (
                        <ToggleRight className="h-5 w-5 text-emerald-500" />
                      ) : (
                        <ToggleLeft className="h-5 w-5 text-slate-400" />
                      )}
                    </button>
                  </div>

                  {/* Status Badge */}
                  <div className="mb-4">
                    {scheme.components_count === 0 ? (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium bg-slate-100 text-slate-600">
                        <AlertCircle className="h-3 w-3" />
                        No Components
                      </span>
                    ) : scheme.is_complete ? (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium bg-emerald-100 text-emerald-700">
                        <CheckCircle className="h-3 w-3" />
                        Complete (100%)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium bg-amber-100 text-amber-700">
                        <AlertTriangle className="h-3 w-3" />
                        Incomplete ({scheme.total_weight}%)
                      </span>
                    )}
                  </div>

                  {/* Progress Bar */}
                  <div className="mb-4">
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all ${scheme.is_complete ? 'bg-emerald-500' : 'bg-amber-500'}`}
                        style={{ width: `${Math.min(scheme.total_weight, 100)}%` }}
                      />
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      {scheme.total_weight}% weight allocated
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    <Link href={`/admin/academic/assessments/schemes/${scheme.id}`} className="flex-1">
                      <Button variant="outline" size="sm" className="w-full gap-1">
                        <Edit className="h-3 w-3" />
                        Manage
                      </Button>
                    </Link>
                    <button
                      onClick={() => handleDeleteClick(scheme)}
                      className="p-2 rounded hover:bg-red-50 text-red-500 transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Modal */}
      <Dialog open={showCreateModal} onClose={() => setShowCreateModal(false)} title="" className="max-w-md">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-lg flex items-center gap-2">
              <ClipboardList className="h-5 w-5 text-indigo-600" />
              Create Assessment Scheme
            </h3>
            <button onClick={() => setShowCreateModal(false)} className="p-1 rounded hover:bg-slate-100">
              <X className="h-5 w-5" />
            </button>
          </div>

          <p className="text-sm text-slate-500">
            Create a new assessment scheme. You can add components (exams, assignments, etc.) after creating.
          </p>

          <div>
            <label className="text-sm font-medium">Scheme Name</label>
            <Input
              value={newSchemeName}
              onChange={(e) => setNewSchemeName(e.target.value)}
              placeholder="e.g., Primary Model, Ethiopian National Curriculum"
              className="mt-1"
              autoFocus
            />
          </div>

          <div className="flex gap-3 pt-2">
            <Button variant="outline" onClick={() => setShowCreateModal(false)} className="flex-1">Cancel</Button>
            <Button onClick={handleCreate} disabled={!newSchemeName.trim() || creating} className="flex-1 bg-indigo-600 hover:bg-indigo-700">
              {creating ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Creating...</> : 'Create Scheme'}
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Delete Confirmation Modal */}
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

          <p className="text-sm text-slate-600">
            Type <span className="font-mono font-bold bg-slate-100 px-1 rounded">{deleteConfirm.scheme?.name}</span> to confirm:
          </p>

          <Input
            value={deleteConfirm.confirmText}
            onChange={(e) => setDeleteConfirm(prev => ({ ...prev, confirmText: e.target.value }))}
            placeholder="Type scheme name to confirm"
            className="font-mono"
            autoFocus
          />

          <div className="flex gap-3 pt-2">
            <Button variant="outline" onClick={() => setDeleteConfirm({ open: false, scheme: null, confirmText: '' })} className="flex-1">
              Cancel
            </Button>
            <Button
              onClick={handleDeleteConfirm}
              disabled={deleteConfirm.confirmText !== deleteConfirm.scheme?.name}
              className="flex-1 bg-red-600 hover:bg-red-700"
            >
              Delete Scheme
            </Button>
          </div>
        </div>
      </Dialog>

    </div>
  );
}
