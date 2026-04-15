// app/(protected)/admin/academic/subjects/page.tsx
'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import {
  getAllSubjectsAction,
  createSubjectAction,
  toggleSubjectStatusAction,
} from '@/modules/academic/actions/academic.actions';
import { 
  SUBJECT_CATEGORIES, 
  type SubjectCategory,
} from '@/modules/academic/validation/subject.schema';
import type { Subject, SubjectWithStats } from '@/modules/academic/types/academic.types';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Card, CardContent } from '@/shared/components/ui/card';
import { Dialog } from '@/shared/components/ui/dialog';
import {
  BookOpen,
  Loader2,
  Plus,
  X,
  ToggleLeft,
  ToggleRight,
  Globe,
  Atom,
  Calculator,
  Palette,
  Wrench,
  MoreHorizontal,
  ChevronRight,
  LayoutGrid,
  List,
  GraduationCap,
} from 'lucide-react';

const CATEGORY_ICONS: Record<SubjectCategory, React.ComponentType<{ className?: string }>> = {
  languages: Globe,
  sciences: Atom,
  mathematics: Calculator,
  social_sciences: Globe,
  arts: Palette,
  technical: Wrench,
  other: MoreHorizontal,
};

const CATEGORY_COLORS: Record<SubjectCategory, { bg: string; text: string }> = {
  languages: { bg: 'bg-blue-100', text: 'text-blue-700' },
  sciences: { bg: 'bg-green-100', text: 'text-green-700' },
  mathematics: { bg: 'bg-purple-100', text: 'text-purple-700' },
  social_sciences: { bg: 'bg-amber-100', text: 'text-amber-700' },
  arts: { bg: 'bg-pink-100', text: 'text-pink-700' },
  technical: { bg: 'bg-orange-100', text: 'text-orange-700' },
  other: { bg: 'bg-gray-100', text: 'text-gray-700' },
};

export default function SubjectsPage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);

  // Create modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectCode, setNewSubjectCode] = useState('');
  const [newSubjectCategory, setNewSubjectCategory] = useState<SubjectCategory>('other');
  const [isCore, setIsCore] = useState(false);
  const [creating, setCreating] = useState(false);

  const loadSubjects = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getAllSubjectsAction();
      if (result.success && result.data) {
        setSubjects(result.data as Subject[]);
      } else {
        const errorMsg = typeof result.error === 'string' ? result.error : result.error?.message;
        toast.error(errorMsg || 'Failed to load subjects');
      }
    } catch {
      toast.error('Failed to load subjects');
    }
    setLoading(false);
  }, []);

  useEffect(() => { loadSubjects(); }, [loadSubjects]);

  // Group by category
  const groupedSubjects = subjects.reduce((acc, subject) => {
    const cat = (subject.category || 'other') as SubjectCategory;
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(subject);
    return acc;
  }, {} as Record<SubjectCategory, Subject[]>);

  const handleCreate = async () => {
    if (!newSubjectName.trim()) return;

    setCreating(true);
    try {
      const result = await createSubjectAction({
        name: newSubjectName.trim(),
        code: newSubjectCode.trim() || undefined,
        category: newSubjectCategory,
        is_core: isCore,
      });

      if (result.success) {
        toast.success(result.message || 'Subject created');
        setShowCreateModal(false);
        setNewSubjectName('');
        setNewSubjectCode('');
        setNewSubjectCategory('other');
        setIsCore(false);
        loadSubjects();
      } else {
        const errorMsg = typeof result.error === 'string' ? result.error : result.error?.message;
        toast.error(errorMsg || 'Failed to create subject');
      }
    } catch {
      toast.error('An unexpected error occurred');
    }
    setCreating(false);
  };

  const handleToggle = async (subject: Subject) => {
    try {
      const result = await toggleSubjectStatusAction(subject.id);
      if (result.success) {
        toast.success(result.message || 'Status updated');
        loadSubjects();
      } else {
        const errorMsg = typeof result.error === 'string' ? result.error : result.error?.message;
        toast.error(errorMsg || 'Failed to update status');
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
            <Link href="/admin/academic/setup" className="hover:text-slate-700">Setup</Link>
            <ChevronRight className="h-3 w-3" />
            <span className="text-slate-900 font-semibold">Subjects</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={loadSubjects} disabled={loading} className="h-8 text-xs">
            Sync
          </Button>
        </div>
      </div>

      <div className="flex-1 p-6 grid grid-cols-12 gap-6">
        {/* Sidebar */}
        <div className="col-span-12 lg:col-span-4 space-y-4">
          <Card>
            <CardContent className="p-4 space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                <GraduationCap className="h-4 w-4" />
                Quick Actions
              </div>
              <Button 
                variant="outline" 
                className="w-full justify-start gap-2" 
                onClick={() => setShowCreateModal(true)}
              >
                <Plus className="h-4 w-4" />
                Add Custom Subject
              </Button>
            </CardContent>
          </Card>

          <div className="p-4 border rounded-md bg-white">
            <h3 className="text-xs font-bold text-slate-400 uppercase mb-2">System Info</h3>
            <ul className="text-xs text-slate-500 space-y-2 leading-relaxed">
              <li className="flex gap-2"><div className="h-1 w-1 rounded-full bg-slate-300 mt-1.5 shrink-0" /> Core subjects are seeded from MoE curriculum.</li>
              <li className="flex gap-2"><div className="h-1 w-1 rounded-full bg-slate-300 mt-1.5 shrink-0" /> Add custom subjects for school-specific needs.</li>
              <li className="flex gap-2"><div className="h-1 w-1 rounded-full bg-slate-300 mt-1.5 shrink-0" /> Assign subjects to grades in Grade-Subjects.</li>
            </ul>
          </div>
        </div>

        {/* Main Content */}
        <div className="col-span-12 lg:col-span-8 bg-white border rounded-md shadow-sm flex flex-col overflow-hidden">
          <div className="px-4 py-3 border-b bg-slate-50/50 flex justify-between items-center">
            <h2 className="text-sm font-bold text-slate-700 uppercase tracking-tight">Subject Registry ({subjects.length})</h2>
            <List className="h-4 w-4 text-slate-400" />
          </div>

          {loading ? (
            <div className="p-8 space-y-4">
              {[1, 2, 3].map(i => <div key={i} className="h-12 bg-slate-100 rounded animate-pulse" />)}
            </div>
          ) : subjects.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-20">
              <BookOpen className="h-12 w-12 text-slate-200 mb-3" />
              <p className="text-sm text-slate-400 font-medium">No subjects found</p>
              <p className="text-xs text-slate-400 mt-1">Run the seed migration to load MoE curriculum subjects</p>
            </div>
          ) : (
            <div className="overflow-auto">
              {(Object.keys(SUBJECT_CATEGORIES) as SubjectCategory[]).map((category) => {
                const categorySubjects = groupedSubjects[category];
                if (!categorySubjects?.length) return null;

                const CategoryIcon = CATEGORY_ICONS[category];
                const colors = CATEGORY_COLORS[category];

                return (
                  <div key={category} className="border-b last:border-b-0">
                    <div className="px-4 py-2 bg-slate-50 border-b">
                      <div className="flex items-center gap-2">
                        <span className={`p-1.5 rounded-lg ${colors.bg}`}>
                          <CategoryIcon className={`h-4 w-4 ${colors.text}`} />
                        </span>
                        <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                          {SUBJECT_CATEGORIES[category].label}
                        </span>
                        <span className="text-xs text-slate-400">({categorySubjects.length})</span>
                      </div>
                    </div>
                    <div className="divide-y">
                      {categorySubjects.map((subject) => (
                        <div key={subject.id} className={`flex items-center justify-between px-4 py-3 hover:bg-slate-50/50 ${!subject.is_active ? 'opacity-50' : ''}`}>
                          <div className="flex items-center gap-3">
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${colors.bg}`}>
                              <CategoryIcon className={`h-4 w-4 ${colors.text}`} />
                            </div>
                            <div>
                              <p className={`font-medium text-sm ${!subject.is_active && 'line-through'}`}>
                                {subject.name}
                              </p>
                              <div className="flex items-center gap-2 text-xs text-slate-400">
                                {subject.code && <span className="font-mono">{subject.code}</span>}
                                {subject.is_core && (
                                  <span className="px-1.5 py-0.5 bg-amber-100 text-amber-700 rounded text-xs">
                                    Core
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          <button onClick={() => handleToggle(subject)} className="p-1.5 rounded hover:bg-slate-100">
                            {subject.is_active ? (
                              <ToggleRight className="h-5 w-5 text-emerald-500" />
                            ) : (
                              <ToggleLeft className="h-5 w-5 text-slate-400" />
                            )}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Create Modal */}
      <Dialog open={showCreateModal} onClose={() => setShowCreateModal(false)} title="" className="max-w-md">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-lg">Add Custom Subject</h3>
            <button onClick={() => setShowCreateModal(false)} className="p-1 rounded hover:bg-slate-100">
              <X className="h-5 w-5" />
            </button>
          </div>

          <p className="text-sm text-slate-500">
            Add school-specific subjects (not in MoE curriculum).
          </p>

          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium">Subject Name</label>
              <Input
                value={newSubjectName}
                onChange={(e) => setNewSubjectName(e.target.value)}
                placeholder="e.g., Arabic, French, Psychology"
                className="mt-1"
              />
            </div>

            <div>
              <label className="text-sm font-medium">Code (Optional)</label>
              <Input
                value={newSubjectCode}
                onChange={(e) => setNewSubjectCode(e.target.value.toUpperCase())}
                placeholder="e.g., ARA, FRE"
                className="mt-1 font-mono"
                maxLength={10}
              />
            </div>

            <div>
              <label className="text-sm font-medium">Category</label>
              <select
                value={newSubjectCategory}
                onChange={(e) => setNewSubjectCategory(e.target.value as SubjectCategory)}
                className="mt-1 w-full px-3 py-2 border rounded-lg bg-white"
              >
                {Object.entries(SUBJECT_CATEGORIES).map(([key, val]) => (
                  <option key={key} value={key}>{val.label}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="isCore"
                checked={isCore}
                onChange={(e) => setIsCore(e.target.checked)}
                className="w-4 h-4"
              />
              <label htmlFor="isCore" className="text-sm">Required by curriculum (Core)</label>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <Button variant="outline" onClick={() => setShowCreateModal(false)} className="flex-1">Cancel</Button>
            <Button onClick={handleCreate} disabled={!newSubjectName.trim() || creating} className="flex-1">
              {creating ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Creating...</> : 'Create Subject'}
            </Button>
          </div>
        </div>
      </Dialog>

    </div>
  );
}
