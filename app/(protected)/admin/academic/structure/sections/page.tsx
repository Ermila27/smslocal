// app/(protected)/admin/academic/structure/sections/page.tsx
'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import {
  getGradesWithStatsAction,
  createSectionAction,
  getSectionsByGradeAction,
} from '@/modules/academic/actions/academic.actions';
import type { GradeWithStats, SectionWithStats } from '@/modules/academic/types/academic.types';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Card, CardContent } from '@/shared/components/ui/card';
import { Dialog } from '@/shared/components/ui/dialog';
import {
  Grid3X3,
  Loader2,
  Plus,
  X,
  Users,
  ChevronRight,
  LayoutGrid,
  RefreshCw,
} from 'lucide-react';

export default function SectionsPage() {
  const [grades, setGrades] = useState<GradeWithStats[]>([]);
  const [sections, setSections] = useState<Record<string, SectionWithStats[]>>({});
  const [loading, setLoading] = useState(true);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedGrade, setSelectedGrade] = useState<GradeWithStats | null>(null);
  const [sectionName, setSectionName] = useState('');
  const [creating, setCreating] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getGradesWithStatsAction();
      if (result.success && result.data) {
        const grades = result.data as GradeWithStats[];
        setGrades(grades);
        if (grades.length > 0) {
          setSelectedGrade(grades[0]);
        }
      } else {
        const errorMsg = typeof result.error === 'string' ? result.error : result.error?.message;
        toast.error(errorMsg || 'Failed to load data');
      }
    } catch {
      toast.error('Failed to load data');
    }
    setLoading(false);
  }, []);

  const loadSectionsForGrade = useCallback(async (gradeId: string) => {
    try {
      const result = await getSectionsByGradeAction(gradeId);
      if (result.success && result.data) {
        setSections(prev => ({ ...prev, [gradeId]: result.data as SectionWithStats[] }));
      }
    } catch {
      console.error('Failed to load sections');
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  useEffect(() => {
    if (selectedGrade) {
      loadSectionsForGrade(selectedGrade.id);
    }
  }, [selectedGrade, loadSectionsForGrade]);

  const handleCreate = async () => {
    if (!selectedGrade || !sectionName.trim()) return;

    setCreating(true);
    try {
      const result = await createSectionAction({
        grade_id: selectedGrade.id,
        label: sectionName.trim(),
      });

      if (result.success) {
        toast.success(result.message || 'Section created');
        setShowCreateModal(false);
        setSectionName('');
        loadSectionsForGrade(selectedGrade.id);
        loadData();
      } else {
        const errorMsg = typeof result.error === 'string' ? result.error : result.error?.message;
        toast.error(errorMsg || 'Failed to create section');
      }
    } catch {
      toast.error('An unexpected error occurred');
    }
    setCreating(false);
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
            <Link href="/admin/academic/structure" className="hover:text-slate-700">Structure</Link>
            <ChevronRight className="h-3 w-3" />
            <span className="text-slate-900 font-semibold">Sections</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={loadData} disabled={loading} className="h-8 text-xs">
            <RefreshCw className={`mr-2 h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
            Sync
          </Button>
        </div>
      </div>

      <div className="flex-1 p-6 grid grid-cols-12 gap-6">
        {/* Sidebar */}
        <div className="col-span-12 lg:col-span-4 space-y-4">
          <div className="bg-white border rounded-md shadow-sm">
            <div className="px-4 py-3 border-b bg-slate-50/50">
              <h2 className="text-sm font-bold text-slate-700 uppercase tracking-tight">Quick Actions</h2>
            </div>
            <div className="p-4 space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Select Grade</label>
                <select
                  value={selectedGrade?.id || ''}
                  onChange={(e) => {
                    const grade = grades.find(g => g.id === e.target.value);
                    setSelectedGrade(grade || null);
                  }}
                  className="w-full px-3 py-2 border rounded-lg bg-white text-sm"
                >
                  {grades.map(grade => (
                    <option key={grade.id} value={grade.id}>
                      {grade.level_name}
                    </option>
                  ))}
                </select>
              </div>
              <Button
                onClick={() => {
                  if (!selectedGrade) {
                    toast.error('Select a grade first');
                    return;
                  }
                  setShowCreateModal(true);
                }}
                className="w-full gap-2 bg-indigo-600 hover:bg-indigo-700"
                disabled={!selectedGrade}
              >
                <Plus className="h-4 w-4" />
                Add Section
              </Button>
            </div>
          </div>

          <div className="p-4 border rounded-md bg-white">
            <h3 className="text-xs font-bold text-slate-400 uppercase mb-2">System Info</h3>
            <ul className="text-xs text-slate-500 space-y-2 leading-relaxed">
              <li className="flex gap-2"><div className="h-1 w-1 rounded-full bg-slate-300 mt-1.5 shrink-0" /> Sections belong to specific grades.</li>
              <li className="flex gap-2"><div className="h-1 w-1 rounded-full bg-slate-300 mt-1.5 shrink-0" /> Examples: 9-A, Grade 9 Section 1.</li>
              <li className="flex gap-2"><div className="h-1 w-1 rounded-full bg-slate-300 mt-1.5 shrink-0" /> Manage students per section.</li>
            </ul>
          </div>
        </div>

        {/* Main Content */}
        <div className="col-span-12 lg:col-span-8 space-y-4">
          {loading ? (
            <div className="bg-white border rounded-md p-8">
              <div className="space-y-4">
                {[1, 2, 3].map(i => <div key={i} className="h-12 bg-slate-100 rounded animate-pulse" />)}
              </div>
            </div>
          ) : grades.length === 0 ? (
            <Card className="max-w-md mx-auto">
              <CardContent className="py-12 text-center">
                <Grid3X3 className="h-12 w-12 mx-auto text-slate-300 mb-3" />
                <p className="text-slate-500">No grades configured.</p>
                <p className="text-sm text-slate-400 mt-1">Create grades first in the Grades page.</p>
              </CardContent>
            </Card>
          ) : (
            grades.map(grade => {
              const gradeSections = sections[grade.id] || [];
              return (
                <div key={grade.id} className="bg-white border rounded-md shadow-sm overflow-hidden">
                  <div className="px-4 py-3 border-b bg-slate-50/50 flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-bold text-slate-700">{grade.level_name}</h2>
                      <span className="text-xs text-slate-400">({gradeSections.length} sections)</span>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSelectedGrade(grade);
                        setShowCreateModal(true);
                      }}
                      className="h-7 text-xs"
                    >
                      <Plus className="h-3 w-3 mr-1" />
                      Add
                    </Button>
                  </div>
                  <div className="p-4">
                    {gradeSections.length === 0 ? (
                      <p className="text-sm text-slate-400 text-center py-4">No sections created</p>
                    ) : (
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                        {gradeSections.map(section => (
                          <div key={section.id} className="p-3 bg-slate-50 rounded-lg border hover:border-slate-300 transition-colors">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center">
                                <Grid3X3 className="h-4 w-4 text-indigo-600" />
                              </div>
                              <div>
                                <p className="font-medium text-sm text-slate-700">{section.label}</p>
                                <p className="text-xs text-slate-400 flex items-center gap-1">
                                  <Users className="h-3 w-3" />
                                  {section.current_students || 0} students
                                </p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Create Modal */}
      <Dialog open={showCreateModal} onClose={() => setShowCreateModal(false)} title="" className="max-w-md">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-lg flex items-center gap-2">
              <Grid3X3 className="h-5 w-5 text-indigo-600" />
              Add Section
            </h3>
            <button onClick={() => setShowCreateModal(false)} className="p-1 rounded hover:bg-slate-100">
              <X className="h-5 w-5" />
            </button>
          </div>

          <p className="text-sm text-slate-500">
            Creating section for <span className="font-semibold text-slate-700">{selectedGrade?.level_name}</span>
          </p>

          <div>
            <label className="text-sm font-medium">Section Name</label>
            <Input
              value={sectionName}
              onChange={(e) => setSectionName(e.target.value)}
              placeholder="e.g., A, 1, Morning"
              className="mt-1"
              autoFocus
            />
            <p className="text-xs text-slate-400 mt-1">Examples: A, 1, Morning, Alpha</p>
          </div>

          <div className="flex gap-3 pt-2">
            <Button variant="outline" onClick={() => setShowCreateModal(false)} className="flex-1">Cancel</Button>
            <Button onClick={handleCreate} disabled={!sectionName.trim() || creating} className="flex-1 bg-indigo-600 hover:bg-indigo-700">
              {creating ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Creating...</> : 'Create Section'}
            </Button>
          </div>
        </div>
      </Dialog>

    </div>
  );
}
