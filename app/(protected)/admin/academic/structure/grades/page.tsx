'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { 
  getGradesWithStatsAction, 
  updateGradeAction,
  toggleGradeStatusAction,
  seedGradeLevelAction,
} from '@/modules/academic/actions/academic.actions';
import type { SeedLevel } from '@/modules/academic/actions/academic.actions';
import { EDUCATION_LEVELS } from '@/modules/academic/validation/academic.schema';
import type { GradeWithStats } from '@/modules/academic/types/academic.types';
import type { EducationLevel } from '@/modules/academic/validation/academic.schema';
import { queryKeys } from '@/lib/query-keys';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/shared/components/ui/card';
import { Dialog } from '@/shared/components/ui/dialog';
import { 
  GraduationCap, 
  Loader2,
  Pencil,
  ToggleLeft,
  ToggleRight,
  School,
  Users,
  Layers,
  Settings,
  X,
  RefreshCw,
  ChevronRight,
  LayoutGrid,
  List,
  Building2,
  ArrowRight,
  Check,
  AlertCircle,
} from 'lucide-react';

const SEED_OPTIONS: { key: SeedLevel; label: string; description: string; grades: string[] }[] = [
  { key: 'kindergarten', label: 'Kindergarten', description: 'KG-1, KG-2, KG-3', grades: ['KG-1', 'KG-2', 'KG-3'] },
  { key: 'primary', label: 'Primary School', description: 'Grade 1 to Grade 5', grades: ['Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5'] },
  { key: 'middle', label: 'Middle School', description: 'Grade 6 to Grade 8', grades: ['Grade 6', 'Grade 7', 'Grade 8'] },
  { key: 'highschool', label: 'High School', description: 'Grade 9 to Grade 12', grades: ['Grade 9', 'Grade 10', 'Grade 11', 'Grade 12'] },
];

function GroupIcon({ group }: { group: string }) {
  const colors: Record<string, string> = { 
    kindergarten: 'bg-purple-50 text-purple-700', 
    primary: 'bg-blue-50 text-blue-700', 
    middle: 'bg-emerald-50 text-emerald-700', 
    highschool: 'bg-amber-50 text-amber-700' 
  };
  const labels: Record<string, string> = { 
    kindergarten: 'K', 
    primary: 'P', 
    middle: 'M', 
    highschool: 'H' 
  };
  return (
    <span className={`inline-flex items-center justify-center w-7 h-7 rounded-md text-xs font-semibold ${colors[group] || 'bg-gray-100 text-gray-600'}`}>
      {labels[group] || '?'}
    </span>
  );
}

import { useAcademicSystem } from '@/modules/academic/hooks/use-academic-system';

export default function GradesPage() {
  const queryClient = useQueryClient();
  const { viewingYearId, isLoading: loadingSystem } = useAcademicSystem();
  const [showSetupModal, setShowSetupModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showToggleModal, setShowToggleModal] = useState(false);
  const [editingGrade, setEditingGrade] = useState<GradeWithStats | null>(null);
  const [editName, setEditName] = useState('');
  const [togglingGrade, setTogglingGrade] = useState<GradeWithStats | null>(null);

  const { data: grades = [], isLoading, refetch } = useQuery({
    queryKey: queryKeys.academic.grades(viewingYearId ?? undefined),
    queryFn: () => getGradesWithStatsAction(viewingYearId || undefined),
    select: (result) => {
      if (result.success && result.data) return result.data as GradeWithStats[];
      return [];
    },
    staleTime: 5 * 60 * 1000,
  });

  const groupedGrades = useMemo(() => {
    return grades.reduce((acc, grade) => {
      const level = grade.education_level as EducationLevel;
      if (!acc[level]) acc[level] = [];
      acc[level].push(grade);
      return acc;
    }, {} as Record<EducationLevel, GradeWithStats[]>);
  }, [grades]);

  const updateMutation = useMutation({
    mutationFn: updateGradeAction,
    onSuccess: (result) => {
      if (result.success) {
        toast.success(result.message || 'Grade updated');
        setShowEditModal(false);
        queryClient.invalidateQueries({ queryKey: queryKeys.academic.grades(viewingYearId ?? undefined) });
      } else {
        toast.error(result.error?.message || 'Failed to update grade');
      }
    },
    onError: () => toast.error('An unexpected error occurred'),
  });

  const toggleMutation = useMutation({
    mutationFn: toggleGradeStatusAction,
    onSuccess: (result) => {
      if (result.success) {
        toast.success(result.message || 'Status updated');
        setShowToggleModal(false);
        queryClient.invalidateQueries({ queryKey: queryKeys.academic.grades(viewingYearId ?? undefined) });
      } else {
        toast.error(result.error?.message || 'Failed to update status');
      }
    },
    onError: () => toast.error('An unexpected error occurred'),
  });

  const seedMutation = useMutation({
    mutationFn: seedGradeLevelAction,
    onSuccess: (result) => {
      if (result.success) {
        toast.success(result.message || 'Grades seeded');
        setShowSetupModal(false);
        queryClient.invalidateQueries({ queryKey: queryKeys.academic.grades(viewingYearId ?? undefined) });
      } else {
        toast.error(result.error?.message || 'Failed to seed grades');
      }
    },
    onError: () => toast.error('An unexpected error occurred'),
  });

  const handleEdit = (grade: GradeWithStats) => {
    setEditingGrade(grade);
    setEditName(grade.level_name);
    setShowEditModal(true);
  };

  const handleToggle = (grade: GradeWithStats) => {
    setTogglingGrade(grade);
    setShowToggleModal(true);
  };

  return (
    <div className="h-full flex flex-col bg-slate-50">
      {/* Header - Clean & Minimal */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="flex items-center justify-between px-6 py-3">
          <nav className="flex items-center gap-2 text-sm text-slate-500">
            <LayoutGrid className="h-4 w-4" />
            <span>Academic</span>
            <ChevronRight className="h-3 w-3" />
            <Link href="/admin/academic/structure" className="hover:text-slate-700 transition-colors">
              Structure
            </Link>
            <ChevronRight className="h-3 w-3" />
            <span className="text-slate-900 font-medium">Grades</span>
          </nav>
          
          <button
            onClick={() => refetch()}
            disabled={isLoading}
            className="inline-flex items-center gap-2 px-3 py-1.5 text-sm text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-all disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Sync</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-6">
        <div className="grid grid-cols-12 gap-6 max-w-full">
          {/* Left Sidebar */}
          <aside className="col-span-12 lg:col-span-4 space-y-5">
            {grades.length === 0 ? (
              <div className="bg-white border border-indigo-200 rounded-lg shadow-sm overflow-hidden">
                <div className="p-5 space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-indigo-50 rounded-lg">
                      <Building2 className="h-5 w-5 text-indigo-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900">Initialize School Structure</h3>
                      <p className="text-sm text-slate-500 mt-1">
                        No grades configured. Select education levels to seed the Ethiopian curriculum.
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowSetupModal(true)}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-md transition-colors"
                  >
                    <Settings className="h-4 w-4" />
                    Initialize Grades
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
                <div className="px-5 pt-5 pb-3">
                  <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Quick Actions</h3>
                </div>
                <div className="px-5 pb-5">
                  <button
                    onClick={() => setShowSetupModal(true)}
                    className="w-full inline-flex items-center justify-start gap-2 px-3 py-2 border border-slate-200 hover:bg-slate-50 rounded-md text-sm text-slate-700 transition-colors"
                  >
                    <Settings className="h-4 w-4" />
                    <span>Add Education Levels</span>
                  </button>
                </div>
              </div>
            )}

            <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
              <div className="px-5 pt-5 pb-3">
                <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">System Information</h3>
              </div>
              <div className="px-5 pb-5">
                <ul className="text-sm text-slate-500 space-y-3">
                  <li className="flex gap-2">
                    <span className="text-slate-300 select-none">•</span>
                    <span>Grades define your school structure</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-slate-300 select-none">•</span>
                    <span>Use "Initialize" to seed Ethiopian curriculum</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-slate-300 select-none">•</span>
                    <span>Manual creation for custom grades</span>
                  </li>
                </ul>
              </div>
            </div>
          </aside>

          {/* Main Table Area */}
          <section className="col-span-12 lg:col-span-8 bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/40 flex items-center justify-between">
              <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Grade Registry</h2>
              <List className="h-4 w-4 text-slate-400" />
            </div>

            {isLoading ? (
              <div className="p-6 space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-14 bg-slate-100 rounded animate-pulse" />
                ))}
              </div>
            ) : grades.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center py-16">
                <div className="p-3 bg-slate-100 rounded-full mb-3">
                  <School className="h-8 w-8 text-slate-300" />
                </div>
                <p className="text-sm text-slate-400 font-medium">No grades configured</p>
                <p className="text-xs text-slate-400 mt-1">Use "Initialize Grades" to set up your structure</p>
              </div>
            ) : (
              <div className="overflow-auto">
                {(Object.keys(EDUCATION_LEVELS) as EducationLevel[]).map((level) => {
                  const groupGrades = groupedGrades[level];
                  if (!groupGrades?.length) return null;
                  return (
                    <div key={level} className="border-b border-slate-200 last:border-b-0">
                      {/* Section Header */}
                      <div className="sticky top-0 bg-primary rounded backdrop-blur-sm px-5 py-2.5 border-b border-slate-200">
                        <div className="flex items-center gap-2.5">
                          <GroupIcon group={level} />
                          <span className="text-xs font-semibold text-white uppercase tracking-wide">
                            {EDUCATION_LEVELS[level].label}
                          </span>
                          <span className="text-xs text-black">({groupGrades.length})</span>
                        </div>
                      </div>

                      {/* Grade Rows */}
                      <div className="divide-y divide-slate-100">
                        {groupGrades.map((grade) => (
                          <div
                            key={grade.id}
                            className={`group flex items-center justify-between px-5 py-3.5 transition-colors ${
                              !grade.is_active ? 'opacity-50' : 'hover:bg-slate-50/80'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                                grade.is_active ? 'bg-indigo-50' : 'bg-slate-100'
                              }`}>
                                <School className={`h-4.5 w-4.5 ${
                                  grade.is_active ? 'text-indigo-600' : 'text-slate-400'
                                }`} />
                              </div>
                              <div>
                                <p className={`font-medium text-slate-900 ${!grade.is_active && 'line-through text-slate-500'}`}>
                                  {grade.level_name}
                                </p>
                                <div className="flex items-center gap-3 text-xs text-slate-400 mt-0.5">
                                  <span className="inline-flex items-center gap-1">
                                    <Layers className="h-3 w-3" />
                                    {grade.sections_count} sections
                                  </span>
                                  <span className="inline-flex items-center gap-1">
                                    <Users className="h-3 w-3" />
                                    {grade.students_count} students
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-1">
                              {/* Edit Button */}
                              <button
                                onClick={() => handleEdit(grade)}
                                className="p-2 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                                title="Edit grade name"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>

                              {/* Toggle Active/Inactive */}
                              <button
                                onClick={() => handleToggle(grade)}
                                className="p-2 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                                title={grade.is_active ? 'Deactivate grade' : 'Activate grade'}
                              >
                                {grade.is_active ? (
                                  <ToggleRight className="h-4.5 w-4.5 text-emerald-500" />
                                ) : (
                                  <ToggleLeft className="h-4.5 w-4.5" />
                                )}
                              </button>

                              {/* Details Link */}
                              <Link
                                href={`/admin/academic/structure/grades/${grade.id}`}
                                className="inline-flex items-center gap-1 px-3 py-1.5 ml-1 text-sm font-medium text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-md transition-colors"
                              >
                                <span>Details</span>
                                <ArrowRight className="h-3 w-3" />
                              </Link>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </main>

      {/* Initialize Modal */}
      {showSetupModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={() => setShowSetupModal(false)}>
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-indigo-50 rounded-lg">
                  <Building2 className="h-5 w-5 text-indigo-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900">Initialize School Structure</h3>
                  <p className="text-sm text-slate-500 mt-0.5">Select education levels to seed from Ethiopian curriculum</p>
                </div>
              </div>
              <button
                onClick={() => setShowSetupModal(false)}
                className="p-1.5 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-2.5">
              {SEED_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  onClick={() => seedMutation.mutate(opt.key)}
                  disabled={seedMutation.isPending}
                  className="w-full p-3.5 border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/30 rounded-lg text-left transition-all disabled:opacity-50 disabled:cursor-not-allowed group"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-slate-900">{opt.label}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{opt.description}</p>
                    </div>
                    {seedMutation.isPending && seedMutation.variables === opt.key ? (
                      <Loader2 className="h-4 w-4 animate-spin text-indigo-500" />
                    ) : (
                      <ArrowRight className="h-4 w-4 text-slate-300 group-hover:text-indigo-500 transition-colors" />
                    )}
                  </div>
                </button>
              ))}
            </div>

            <div className="flex justify-end p-5 pt-0">
              <button
                onClick={() => setShowSetupModal(false)}
                className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-md transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={() => setShowEditModal(false)}>
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <div className="p-5 border-b border-slate-100">
              <h3 className="font-semibold text-slate-900">Rename Grade</h3>
            </div>
            <div className="p-5 space-y-4">
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="e.g., Grade 9"
                className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                autoFocus
              />
              <div className="flex gap-3">
                <button
                  onClick={() => setShowEditModal(false)}
                  className="flex-1 px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-md transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => editingGrade && updateMutation.mutate({ grade_id: editingGrade.id, level_name: editName.trim() })}
                  disabled={!editName.trim() || updateMutation.isPending}
                  className="flex-1 px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {updateMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mx-auto" /> : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toggle Status Modal */}
      {showToggleModal && togglingGrade && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={() => setShowToggleModal(false)}>
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <div className="p-5 space-y-4">
              <div className="flex items-start gap-3 p-3.5 bg-amber-50 border border-amber-200 rounded-lg">
                <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-semibold text-amber-800">
                    {togglingGrade.is_active ? 'Deactivate Grade?' : 'Activate Grade?'}
                  </h3>
                  <p className="text-sm text-amber-700 mt-0.5">
                    {togglingGrade.is_active
                      ? 'This grade will no longer be available for new enrollments.'
                      : 'This grade will become available for enrollment.'}
                  </p>
                </div>
              </div>

              <div className="p-3.5 bg-slate-50 rounded-lg">
                <p className="font-medium text-slate-900">{togglingGrade.level_name}</p>
                <div className="flex gap-4 text-sm text-slate-500 mt-1.5">
                  <span className="inline-flex items-center gap-1">
                    <Layers className="h-3.5 w-3.5" />
                    {togglingGrade.sections_count} sections
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" />
                    {togglingGrade.students_count} students
                  </span>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setShowToggleModal(false)}
                  className="flex-1 px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-md transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => toggleMutation.mutate({ grade_id: togglingGrade.id })}
                  disabled={toggleMutation.isPending}
                  className={`flex-1 px-4 py-2 text-sm font-medium text-white rounded-md transition-colors disabled:opacity-50 ${
                    togglingGrade.is_active
                      ? 'bg-amber-600 hover:bg-amber-700'
                      : 'bg-emerald-600 hover:bg-emerald-700'
                  }`}
                >
                  {toggleMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin mx-auto" />
                  ) : togglingGrade.is_active ? (
                    'Deactivate'
                  ) : (
                    'Activate'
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