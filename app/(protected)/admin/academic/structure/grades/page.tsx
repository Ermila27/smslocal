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
import { queryKeys } from '@/shared/lib/query-keys';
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
  const colors: Record<string, string> = { kindergarten: 'bg-purple-100 text-purple-600', primary: 'bg-blue-100 text-blue-600', middle: 'bg-green-100 text-green-600', highschool: 'bg-amber-100 text-amber-600' };
  const labels: Record<string, string> = { kindergarten: 'K', primary: 'P', middle: 'M', highschool: 'H' };
  return (
    <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${colors[group] || 'bg-gray-100 text-gray-600'}`}>
      {labels[group] || '?'}
    </span>
  );
}

export default function GradesPage() {
  const queryClient = useQueryClient();
  const [showSetupModal, setShowSetupModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showToggleModal, setShowToggleModal] = useState(false);
  const [editingGrade, setEditingGrade] = useState<GradeWithStats | null>(null);
  const [editName, setEditName] = useState('');
  const [togglingGrade, setTogglingGrade] = useState<GradeWithStats | null>(null);

  const { data: grades = [], isLoading, refetch } = useQuery({
    queryKey: queryKeys.academic.grades,
    queryFn: getGradesWithStatsAction,
    select: (result) => {
      if (result.success && result.data) return result.data as GradeWithStats[];
      return [];
    },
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
        queryClient.invalidateQueries({ queryKey: queryKeys.academic.grades });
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
        queryClient.invalidateQueries({ queryKey: queryKeys.academic.grades });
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
        queryClient.invalidateQueries({ queryKey: queryKeys.academic.grades });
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
    <div className="flex flex-col h-full bg-slate-50 min-h-screen font-sans text-slate-900">
      <div className="bg-white border-b px-6 py-3 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-slate-500 text-sm">
            <LayoutGrid className="h-4 w-4" />
            <span>Academic</span>
            <ChevronRight className="h-3 w-3" />
            <Link href="/admin/academic/structure" className="hover:text-slate-700">Structure</Link>
            <ChevronRight className="h-3 w-3" />
            <span className="text-slate-900 font-semibold">Grades</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isLoading} className="h-8 text-xs">
            <RefreshCw className={`mr-2 h-3 w-3 ${isLoading ? 'animate-spin' : ''}`} />
            Sync
          </Button>
        </div>
      </div>

      <div className="flex-1 p-6 grid grid-cols-12 gap-6">
        <div className="col-span-12 lg:col-span-4 space-y-4">
          {grades.length === 0 ? (
            <Card className="border-2 border-dashed border-indigo-200 bg-indigo-50/30">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-indigo-700">
                  <Building2 className="h-5 w-5" />
                  Initialize School Structure
                </CardTitle>
                <CardDescription>No grades configured. Select education levels to seed the Ethiopian curriculum structure.</CardDescription>
              </CardHeader>
              <CardContent>
                <Button onClick={() => setShowSetupModal(true)} className="w-full gap-2 bg-indigo-600 hover:bg-indigo-700">
                  <Settings className="h-4 w-4" />
                  Initialize Grades
                </Button>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <School className="h-4 w-4 text-slate-500" />
                  Quick Actions
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button variant="outline" className="w-full justify-start gap-2 h-auto py-2" onClick={() => setShowSetupModal(true)}>
                  <Settings className="h-4 w-4" />
                  <span>Add Education Levels</span>
                </Button>
              </CardContent>
            </Card>
          )}

          <div className="p-4 border rounded-md bg-white">
            <h3 className="text-xs font-bold text-slate-400 uppercase mb-2">System Info</h3>
            <ul className="text-xs text-slate-500 space-y-2 leading-relaxed">
              <li className="flex gap-2"><div className="h-1 w-1 rounded-full bg-slate-300 mt-1.5 shrink-0" /> Grades define your school structure.</li>
              <li className="flex gap-2"><div className="h-1 w-1 rounded-full bg-slate-300 mt-1.5 shrink-0" /> Use "Initialize" to seed Ethiopian curriculum.</li>
              <li className="flex gap-2"><div className="h-1 w-1 rounded-full bg-slate-300 mt-1.5 shrink-0" /> Manual creation for custom grades.</li>
            </ul>
          </div>
        </div>

        <div className="col-span-12 lg:col-span-8 bg-white border rounded-md shadow-sm flex flex-col overflow-hidden">
          <div className="px-4 py-3 border-b bg-slate-50/50 flex justify-between items-center">
            <h2 className="text-sm font-bold text-slate-700 uppercase tracking-tight">Grade Registry</h2>
            <List className="h-4 w-4 text-slate-400" />
          </div>

          {isLoading ? (
            <div className="p-8 space-y-4">
              {[1, 2, 3].map((i) => <div key={i} className="h-12 bg-slate-100 rounded animate-pulse" />)}
            </div>
          ) : grades.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-20">
              <School className="h-12 w-12 text-slate-200 mb-3" />
              <p className="text-sm text-slate-400 font-medium">No grades configured</p>
              <p className="text-xs text-slate-400 mt-1">Use "Initialize Grades" to set up your structure</p>
            </div>
          ) : (
            <div className="overflow-auto">
              {(Object.keys(EDUCATION_LEVELS) as EducationLevel[]).map((level) => {
                const groupGrades = groupedGrades[level];
                if (!groupGrades?.length) return null;
                return (
                  <div key={level} className="border-b last:border-b-0">
                    <div className="px-4 py-2 bg-slate-50 border-b">
                      <div className="flex items-center gap-2">
                        <GroupIcon group={level} />
                        <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">{EDUCATION_LEVELS[level].label}</span>
                        <span className="text-xs text-slate-400">({groupGrades.length})</span>
                      </div>
                    </div>
                    <div className="divide-y">
                      {groupGrades.map((grade) => (
                        <div key={grade.id} className={`flex items-center justify-between px-4 py-3 hover:bg-slate-50/50 ${!grade.is_active ? 'opacity-50' : ''}`}>
                          <div className="flex items-center gap-3">
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${grade.is_active ? 'bg-indigo-100' : 'bg-slate-100'}`}>
                              <School className={`h-4 w-4 ${grade.is_active ? 'text-indigo-600' : 'text-slate-400'}`} />
                            </div>
                            <div>
                              <p className={`font-medium text-sm ${!grade.is_active && 'line-through'}`}>{grade.level_name}</p>
                              <div className="flex items-center gap-3 text-xs text-slate-400">
                                <span className="flex items-center gap-1"><Layers className="h-3 w-3" />{grade.sections_count} sections</span>
                                <span className="flex items-center gap-1"><Users className="h-3 w-3" />{grade.students_count} students</span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button onClick={() => handleEdit(grade)} className="p-1.5 rounded hover:bg-slate-100 cursor-pointer" title="Edit name">
                              <Pencil className="h-3.5 w-3.5 text-slate-400" />
                            </button>
                            <button onClick={() => handleToggle(grade)} className="p-1.5 rounded hover:bg-slate-100 cursor-pointer" title={grade.is_active ? 'Deactivate' : 'Activate'}>
                              {grade.is_active ? <ToggleRight className="h-5 w-5 text-emerald-500" /> : <ToggleLeft className="h-5 w-5 text-slate-400" />}
                            </button>
                          </div>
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

      <Dialog open={showSetupModal} onClose={() => setShowSetupModal(false)} title="" className="max-w-lg">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-lg flex items-center gap-2">
                <Building2 className="h-5 w-5 text-indigo-600" />
                Initialize School Structure
              </h3>
              <p className="text-sm text-slate-500 mt-1">Select education levels to seed from Ethiopian curriculum</p>
            </div>
            <button onClick={() => setShowSetupModal(false)} className="p-1 rounded hover:bg-slate-100 cursor-pointer"><X className="h-5 w-5" /></button>
          </div>
          <div className="space-y-2">
            {SEED_OPTIONS.map((opt) => (
              <button key={opt.key} onClick={() => seedMutation.mutate(opt.key)} disabled={seedMutation.isPending} className="w-full p-3 rounded-lg border text-left hover:border-indigo-300 cursor-pointer disabled:opacity-50">
                <div className="flex items-center justify-between">
                  <div><p className="font-medium text-sm">{opt.label}</p><p className="text-xs text-slate-500">{opt.description}</p></div>
                  {seedMutation.isPending && seedMutation.variables === opt.key ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4 text-slate-400" />}
                </div>
              </button>
            ))}
          </div>
          <div className="flex gap-3 pt-2">
            <Button variant="outline" onClick={() => setShowSetupModal(false)} className="flex-1">Close</Button>
          </div>
        </div>
      </Dialog>

      <Dialog open={showEditModal} onClose={() => setShowEditModal(false)} title="" className="max-w-md">
        <div className="space-y-4">
          <h3 className="font-semibold text-lg">Rename Grade</h3>
          <Input value={editName} onChange={(e) => setEditName(e.target.value)} placeholder="e.g. Grade 9" autoFocus />
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => setShowEditModal(false)} className="flex-1">Cancel</Button>
            <Button onClick={() => editingGrade && updateMutation.mutate({ grade_id: editingGrade.id, level_name: editName.trim() })} disabled={!editName.trim() || updateMutation.isPending} className="flex-1">
              {updateMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save'}
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog open={showToggleModal} onClose={() => setShowToggleModal(false)} title="" className="max-w-md">
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-4 bg-amber-50 border border-amber-200 rounded-lg">
            <AlertCircle className="h-6 w-6 text-amber-600" />
            <h3 className="font-semibold text-amber-900">{togglingGrade?.is_active ? 'Deactivate Grade?' : 'Activate Grade?'}</h3>
          </div>
          <div className="p-4 bg-slate-50 rounded-lg space-y-2">
            <p className="font-medium">{togglingGrade?.level_name}</p>
            <div className="flex gap-4 text-sm text-slate-600">
              <span>{togglingGrade?.sections_count} sections</span>
              <span>{togglingGrade?.students_count} students</span>
            </div>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => setShowToggleModal(false)} className="flex-1">Cancel</Button>
            <Button onClick={() => togglingGrade && toggleMutation.mutate({ grade_id: togglingGrade.id })} disabled={toggleMutation.isPending} className={togglingGrade?.is_active ? 'bg-amber-600 hover:bg-amber-700' : 'bg-emerald-600 hover:bg-emerald-700'}>
              {toggleMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : togglingGrade?.is_active ? 'Deactivate' : 'Activate'}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
