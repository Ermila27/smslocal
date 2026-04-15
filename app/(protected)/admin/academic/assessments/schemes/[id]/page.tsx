'use client';

import React, { useState, useEffect, useCallback } from 'react';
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
import {
  ClipboardList,
  CheckCircle,
  AlertCircle,
  Loader2,
  Plus,
  X,
  ChevronRight,
  LayoutGrid,
  RefreshCw,
  Trash2,
  Edit,
  AlertTriangle,
  ArrowLeft,
  GripVertical,
} from 'lucide-react';

export default function SchemeDetailPage() {
  const params = useParams();
  const schemeId = params.id as string;

  const [scheme, setScheme] = useState<AssessmentSchemeWithStats | null>(null);
  const [components, setComponents] = useState<SchemeComponent[]>([]);
  const [currentTotal, setCurrentTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const [editingName, setEditingName] = useState(false);
  const [newName, setNewName] = useState('');
  const [savingName, setSavingName] = useState(false);

  const [showAddModal, setShowAddModal] = useState(false);
  const [componentLabel, setComponentLabel] = useState('');
  const [componentWeight, setComponentWeight] = useState('');
  const [componentMaxMark, setComponentMaxMark] = useState('100');
  const [addingComponent, setAddingComponent] = useState(false);

  const [editingComponent, setEditingComponent] = useState<SchemeComponent | null>(null);
  const [editLabel, setEditLabel] = useState('');
  const [editWeight, setEditWeight] = useState('');
  const [editMaxMark, setEditMaxMark] = useState('');
  const [savingComponent, setSavingComponent] = useState(false);

  const [deleteConfirm, setDeleteConfirm] = useState<{
    open: boolean;
    component: SchemeComponent | null;
    confirmText: string;
  }>({ open: false, component: null, confirmText: '' });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getAssessmentSchemeWithComponentsAction(schemeId);
      type SchemeData = { scheme: AssessmentSchemeWithStats | null; components: SchemeComponent[]; currentTotal: number; remainingWeight: number };
      const data = result.data as SchemeData | undefined;
      
      if (result.success && data) {
        if (data.scheme) {
          setScheme(data.scheme);
          setComponents(data.components);
          setCurrentTotal(data.currentTotal);
          setNewName(data.scheme?.name || '');
        } else {
          setScheme(null);
          toast.error('Scheme not found');
        }
      } else {
        setScheme(null);
        const errorMsg = typeof result.error === 'string' ? result.error : result.error?.message;
        toast.error(errorMsg || 'Failed to load scheme');
      }
    } catch (err) {
      setScheme(null);
      const errorMessage = err instanceof Error ? err.message : 'Failed to load scheme';
      toast.error(errorMessage);
      console.error('Load scheme error:', err);
    }
    setLoading(false);
  }, [schemeId]);

  useEffect(() => { loadData(); }, [loadData]);

  const handleSaveName = async () => {
    if (!newName.trim() || !scheme) return;

    setSavingName(true);
    try {
      const result = await updateAssessmentSchemeAction({
        scheme_id: scheme.id,
        name: newName.trim(),
      });
      if (result.success) {
        toast.success('Scheme name updated');
        setEditingName(false);
        loadData();
      } else {
        const errorMsg = typeof result.error === 'string' ? result.error : result.error?.message;
        toast.error(errorMsg || 'Failed to update name');
      }
    } catch {
      toast.error('An unexpected error occurred');
    }
    setSavingName(false);
  };

  const handleAddComponent = async () => {
    if (!componentLabel.trim() || !componentWeight || !scheme) return;

    const weight = parseFloat(componentWeight);
    if (isNaN(weight) || weight <= 0 || weight > 100) {
      toast.error('Weight must be between 0 and 100');
      return;
    }

    if (currentTotal + weight > 100) {
      toast.error(`Cannot add. Current total: ${currentTotal}%. Adding ${weight}% would exceed 100%.`);
      return;
    }

    setAddingComponent(true);
    try {
      const result = await createSchemeComponentAction({
        scheme_id: scheme.id,
        label: componentLabel.trim(),
        weight_percentage: weight,
        max_mark: parseInt(componentMaxMark) || 100,
      });
      if (result.success) {
        toast.success(result.message || 'Component created');
        setShowAddModal(false);
        setComponentLabel('');
        setComponentWeight('');
        setComponentMaxMark('100');
        loadData();
      } else {
        const errorMsg = typeof result.error === 'string' ? result.error : result.error?.message;
        toast.error(errorMsg || 'Failed to add component');
      }
    } catch {
      toast.error('An unexpected error occurred');
    }
    setAddingComponent(false);
  };

  const handleEditClick = (component: SchemeComponent) => {
    setEditingComponent(component);
    setEditLabel(component.label);
    setEditWeight(String(component.weight_percentage));
    setEditMaxMark(String(component.max_mark));
  };

  const handleSaveComponent = async () => {
    if (!editingComponent || !editLabel.trim()) return;

    const weight = parseFloat(editWeight);
    if (isNaN(weight) || weight <= 0 || weight > 100) {
      toast.error('Weight must be between 0 and 100');
      return;
    }

    setSavingComponent(true);
    try {
      const result = await updateSchemeComponentAction({
        component_id: editingComponent.id,
        label: editLabel.trim(),
        weight_percentage: weight,
        max_mark: parseInt(editMaxMark) || 100,
      });
      if (result.success) {
        toast.success('Component updated');
        setEditingComponent(null);
        loadData();
      } else {
        const errorMsg = typeof result.error === 'string' ? result.error : result.error?.message;
        toast.error(errorMsg || 'Failed to update component');
      }
    } catch {
      toast.error('An unexpected error occurred');
    }
    setSavingComponent(false);
  };

  const handleDeleteClick = (component: SchemeComponent) => {
    setDeleteConfirm({ open: true, component, confirmText: '' });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteConfirm.component) return;

    try {
      const result = await deleteSchemeComponentAction(deleteConfirm.component.id);
      if (result.success) {
        toast.success('Component deleted');
        setDeleteConfirm({ open: false, component: null, confirmText: '' });
        loadData();
      } else {
        const errorMsg = typeof result.error === 'string' ? result.error : result.error?.message;
        toast.error(errorMsg || 'Failed to delete component');
      }
    } catch {
      toast.error('An unexpected error occurred');
    }
  };

  const remainingWeight = 100 - currentTotal;
  const isComplete = currentTotal === 100;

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
            <Link href="/admin/academic/assessments/schemes" className="hover:text-slate-700">Schemes</Link>
            <ChevronRight className="h-3 w-3" />
            <span className="text-slate-900 font-semibold">{scheme?.name || 'Loading...'}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={loadData} disabled={loading} className="h-8 text-xs">
            <RefreshCw className={`mr-2 h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
            Sync
          </Button>
        </div>
      </div>

      <div className="flex-1 p-6">
        {loading ? (
          <div className="max-w-4xl mx-auto">
            <div className="h-32 bg-white border rounded-lg animate-pulse mb-6" />
            <div className="space-y-4">
              {[1, 2, 3].map(i => <div key={i} className="h-20 bg-white border rounded-lg animate-pulse" />)}
            </div>
          </div>
        ) : !scheme ? (
          <div className="max-w-md mx-auto mt-20 text-center">
            <div className="p-8 bg-white border rounded-lg">
              <h3 className="text-lg font-semibold text-slate-700 mb-2">Scheme Not Found</h3>
              <p className="text-sm text-slate-500 mb-4">
                This assessment scheme does not exist, has been deleted, or could not be loaded.
              </p>
  
              <Link href="/admin/academic/assessments/schemes">
                <Button variant="outline">Back to Schemes</Button>
              </Link>
            </div>
          </div>
        ) : (
          <div className="max-w-4xl mx-auto">
            {/* Scheme Header */}
            <div className="bg-white border rounded-lg p-6 mb-6">
              <div className="flex items-start justify-between mb-4">
                {editingName ? (
                  <div className="flex-1 flex items-center gap-2">
                    <Input
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      className="text-xl font-bold"
                      autoFocus
                    />
                    <Button onClick={handleSaveName} disabled={savingName} size="sm">
                      {savingName ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save'}
                    </Button>
                    <Button variant="outline" onClick={() => setEditingName(false)} size="sm">
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <h1 className="text-xl font-bold text-slate-800">{scheme.name}</h1>
                    <button
                      onClick={() => setEditingName(true)}
                      className="p-1 rounded hover:bg-slate-100 text-slate-400"
                    >
                      <Edit className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* Weight Progress */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-600">Total Weight</span>
                  <span className={`font-bold ${isComplete ? 'text-emerald-600' : currentTotal > 0 ? 'text-amber-600' : 'text-slate-600'}`}>
                    {currentTotal}%
                  </span>
                </div>
                <div className="h-4 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all ${isComplete ? 'bg-emerald-500' : 'bg-amber-500'}`}
                    style={{ width: `${Math.min(currentTotal, 100)}%` }}
                  />
                </div>
                {!isComplete && (
                  <div className="flex items-center gap-2 text-sm">
                    {remainingWeight > 0 ? (
                      <span className="text-amber-600 flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3" />
                        {remainingWeight}% remaining
                      </span>
                    ) : (
                      <span className="text-red-600 flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3" />
                        Over 100%! Remove {Math.abs(remainingWeight)}%
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Status Badges */}
              <div className="flex items-center gap-2 mt-4">
                {isComplete ? (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium bg-emerald-100 text-emerald-700">
                    <CheckCircle className="h-4 w-4" />
                    Complete
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium bg-amber-100 text-amber-700">
                    <AlertTriangle className="h-4 w-4" />
                    Incomplete
                  </span>
                )}
                <span className="text-sm text-slate-500">
                  {components.length} component{components.length !== 1 ? 's' : ''}
                </span>
              </div>
            </div>

            {/* Add Component Button */}
            <div className="mb-4">
              <Button onClick={() => setShowAddModal(true)} className="gap-2 bg-indigo-600 hover:bg-indigo-700">
                <Plus className="h-4 w-4" />
                Add Component
              </Button>
            </div>

            {/* Components List */}
            <div className="bg-white border rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b bg-slate-50">
                <h2 className="text-sm font-bold text-slate-700">Assessment Components</h2>
              </div>

              {components.length === 0 ? (
                <div className="p-8 text-center">
                  <ClipboardList className="h-12 w-12 mx-auto text-slate-200 mb-3" />
                  <p className="text-slate-500">No components defined</p>
                  <p className="text-sm text-slate-400 mt-1">Add components to define how assessments are weighted</p>
                </div>
              ) : (
                <div className="divide-y">
                  {components.map((component, index) => (
                    <div key={component.id} className="p-4 hover:bg-slate-50 transition-colors">
                      <div className="flex items-center gap-4">
                        <div className="text-slate-300">
                          <GripVertical className="h-5 w-5" />
                        </div>
                        <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-sm">
                          {index + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-slate-800">{component.label}</p>
                          <p className="text-sm text-slate-500">
                            Max Mark: {component.max_mark}
                          </p>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-indigo-600">{component.weight_percentage}%</div>
                          <div className="text-xs text-slate-400">weight</div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleEditClick(component)}
                            className="p-2 rounded hover:bg-slate-100 text-slate-400"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteClick(component)}
                            className="p-2 rounded hover:bg-red-50 text-red-500"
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
          </div>
        )}
      </div>

      {/* Add Component Modal */}
      <Dialog open={showAddModal} onClose={() => setShowAddModal(false)} title="" className="max-w-md">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-lg flex items-center gap-2">
              <Plus className="h-5 w-5 text-indigo-600" />
              Add Component
            </h3>
            <button onClick={() => setShowAddModal(false)} className="p-1 rounded hover:bg-slate-100">
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Weight Warning */}
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm">
            <p className="text-amber-800">
              <strong>Current total:</strong> {currentTotal}% | <strong>Remaining:</strong> {remainingWeight}%
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium">Component Label</label>
              <Input
                value={componentLabel}
                onChange={(e) => setComponentLabel(e.target.value)}
                placeholder="e.g., Mid-term Exam, Assignment, Quiz"
                className="mt-1"
                autoFocus
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium">Weight (%)</label>
                <Input
                  type="number"
                  value={componentWeight}
                  onChange={(e) => setComponentWeight(e.target.value)}
                  placeholder="e.g., 25"
                  min={1}
                  max={100}
                  className="mt-1"
                />
              </div>
              <div>
                <label className="text-sm font-medium">Max Mark</label>
                <Input
                  type="number"
                  value={componentMaxMark}
                  onChange={(e) => setComponentMaxMark(e.target.value)}
                  placeholder="100"
                  min={1}
                  className="mt-1"
                />
              </div>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <Button variant="outline" onClick={() => setShowAddModal(false)} className="flex-1">Cancel</Button>
            <Button
              onClick={handleAddComponent}
              disabled={!componentLabel.trim() || !componentWeight || addingComponent}
              className="flex-1 bg-indigo-600 hover:bg-indigo-700"
            >
              {addingComponent ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Adding...</> : 'Add Component'}
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Edit Component Modal */}
      <Dialog open={!!editingComponent} onClose={() => setEditingComponent(null)} title="" className="max-w-md">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-lg flex items-center gap-2">
              <Edit className="h-5 w-5 text-indigo-600" />
              Edit Component
            </h3>
            <button onClick={() => setEditingComponent(null)} className="p-1 rounded hover:bg-slate-100">
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium">Component Label</label>
              <Input
                value={editLabel}
                onChange={(e) => setEditLabel(e.target.value)}
                className="mt-1"
                autoFocus
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium">Weight (%)</label>
                <Input
                  type="number"
                  value={editWeight}
                  onChange={(e) => setEditWeight(e.target.value)}
                  min={1}
                  max={100}
                  className="mt-1"
                />
              </div>
              <div>
                <label className="text-sm font-medium">Max Mark</label>
                <Input
                  type="number"
                  value={editMaxMark}
                  onChange={(e) => setEditMaxMark(e.target.value)}
                  min={1}
                  className="mt-1"
                />
              </div>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <Button variant="outline" onClick={() => setEditingComponent(null)} className="flex-1">Cancel</Button>
            <Button
              onClick={handleSaveComponent}
              disabled={!editLabel.trim() || !editWeight || savingComponent}
              className="flex-1 bg-indigo-600 hover:bg-indigo-700"
            >
              {savingComponent ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Saving...</> : 'Save Changes'}
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Delete Confirmation Modal */}
      <Dialog open={deleteConfirm.open} onClose={() => setDeleteConfirm({ open: false, component: null, confirmText: '' })} title="" className="max-w-md">
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
            <AlertTriangle className="h-6 w-6 text-red-600" />
            <div>
              <h3 className="font-semibold text-red-900">Delete Component?</h3>
              <p className="text-sm text-red-700">This will remove {deleteConfirm.component?.weight_percentage}% from the total.</p>
            </div>
          </div>

          <div className="p-4 bg-slate-50 rounded-lg">
            <p className="font-medium">{deleteConfirm.component?.label}</p>
            <p className="text-sm text-slate-500">{deleteConfirm.component?.weight_percentage}% weight</p>
          </div>

          <div className="flex gap-3 pt-2">
            <Button variant="outline" onClick={() => setDeleteConfirm({ open: false, component: null, confirmText: '' })} className="flex-1">
              Cancel
            </Button>
            <Button onClick={handleDeleteConfirm} className="flex-1 bg-red-600 hover:bg-red-700">
              Delete Component
            </Button>
          </div>
        </div>
      </Dialog>

    </div>
  );
}
