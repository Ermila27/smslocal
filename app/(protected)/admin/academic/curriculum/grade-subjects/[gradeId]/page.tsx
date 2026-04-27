'use client';

import React, { useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { toast } from 'sonner';
import {
  getGradeWithSubjectsAction,
  getAvailableSubjectsForGradeAction,
  linkGradeSubjectAction,
  unlinkGradeSubjectAction,
  linkGradeSubjectsFromTemplateAction,
  getAssessmentSchemesAction,
  updateGradeSubjectSchemeAction,
} from '@/modules/academic/actions';
import type { Subject, StreamType } from '@/modules/academic/types/subject.types';
import type { GradeSubjectTemplateKey } from '@/modules/academic/validation/subject.schema';
import { 
  GRADE_SUBJECT_TEMPLATES, 
  SUBJECT_CATEGORIES, 
  getGradeLevel,
  getApplicableTemplates,
  getSubjectsByStream,
  getTemplateSubjectDetails,
  type GradeLevel
} from '@/modules/academic/validation/subject.schema';
import { Button } from '@/shared/components/ui/button';
import { Dialog } from '@/shared/components/ui/dialog';
import {
  BookOpen,
  Loader2,
  Plus,
  X,
  ChevronRight,
  LayoutGrid,
  RefreshCw,
  Trash2,
  Tag,
  CheckCircle,
  AlertCircle,
  Eye,
  GraduationCap,
  ArrowRight,
  Info,
  PlusCircle,
  Lock,
  Edit,
} from 'lucide-react';

interface SubjectLink {
  subjectId: string;
  subjectName: string;
  subjectCode: string | null;
  category: string;
  isCore: boolean;
  isOptional: boolean;
  schemeId?: string;
  schemeName?: string;
  isLocked?: boolean;
  hasAssignments?: boolean;
}

interface GradeData {
  id: string;
  level_name: string;
  education_level: string;
  display_order: number;
  is_active: boolean;
  subjects_count: number;
  optional_subjects_count: number;
  subjectLinks: SubjectLink[];
}

export default function GradeSubjectsDetailPage() {
  const params = useParams();
  const gradeId = params.gradeId as string;

  const [grade, setGrade] = useState<GradeData | null>(null);
  const [availableSubjects, setAvailableSubjects] = useState<Subject[]>([]);
  const [schemes, setSchemes] = useState<{ id: string; name: string }[]>([]);
  const [selectedScheme, setSelectedScheme] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [loadingAvailable, setLoadingAvailable] = useState(false);

  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState<string>('');
  const [isOptional, setIsOptional] = useState(false);
  const [selectedStreamType, setSelectedStreamType] = useState<StreamType>(null);
  const [addingSubject, setAddingSubject] = useState(false);

  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<GradeSubjectTemplateKey | ''>('');
  const [previewTemplate, setPreviewTemplate] = useState<GradeSubjectTemplateKey | ''>('');
  const [applyingTemplate, setApplyingTemplate] = useState(false);

  const [unlinkConfirm, setUnlinkConfirm] = useState<{
    open: boolean;
    subject: { subject_id: string; subjects?: { name?: string; code?: string | null } } | null;
  }>({ open: false, subject: null });

  const [editScheme, setEditScheme] = useState<{
    open: boolean;
    subject: SubjectLink | null;
    newSchemeId: string;
    loading: boolean;
  }>({ open: false, subject: null, newSchemeId: '', loading: false });

  const gradeLevel: GradeLevel = useMemo(() => {
    if (!grade) return 'primary_lower';
    return getGradeLevel(grade.level_name, grade.education_level, grade.display_order);
  }, [grade]);

  const isStreamGrade = gradeLevel === 'highschool_stream';
  const applicableTemplates = useMemo(() => getApplicableTemplates(gradeLevel), [gradeLevel]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getGradeWithSubjectsAction(gradeId);
      if (result.success && result.data) {
        const data = result.data as any;
        const subjectLinks: SubjectLink[] = (data.subjects || []).map((s: any) => {
          return {
            subjectId: s.id,
            subjectName: s.name,
            subjectCode: s.code,
            category: s.category || 'other',
            isCore: s.is_core ?? false,
            isOptional: s.is_optional ?? false,
            schemeId: s.scheme_id,
            schemeName: s.scheme_name,
            isLocked: s.isLocked,
            hasAssignments: s.hasAssignments,
          };
        });
        setGrade({
          id: data.id,
          level_name: data.level_name,
          education_level: data.education_level,
          display_order: data.display_order || 0,
          is_active: data.is_active,
          subjects_count: data.subjects_count,
          optional_subjects_count: data.optional_subjects_count,
          subjectLinks,
        });
      } else {
        const errorMsg = typeof result.error === 'string' ? result.error : result.error?.message;
        toast.error(errorMsg || 'Failed to load grade');
      }
    } catch (err) {
      console.error('Load error:', err);
    }
    setLoading(false);
  }, [gradeId]);

  const loadAvailableSubjects = useCallback(async () => {
    setLoadingAvailable(true);
    try {
      const [subjectsResult, schemesResult] = await Promise.all([
        getAvailableSubjectsForGradeAction(gradeId),
        getAssessmentSchemesAction(),
      ]);
      
      if (subjectsResult.success && Array.isArray(subjectsResult.data)) {
        let subjects = subjectsResult.data as Subject[];
        
        setAvailableSubjects(subjects);
      }
      
      if (schemesResult.success && Array.isArray(schemesResult.data)) {
        setSchemes(schemesResult.data as { id: string; name: string }[]);
        if (schemesResult.data.length > 0 && !selectedScheme) {
          setSelectedScheme(schemesResult.data[0].id);
        }
      }
    } catch (err) {
      console.error('Load available error:', err);
    }
    setLoadingAvailable(false);
  }, [gradeId]);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  React.useEffect(() => {
    if (showAddModal) {
      setSelectedStreamType(null);
      setIsOptional(false);
      setSelectedSubject('');
      loadAvailableSubjects();
    }
  }, [showAddModal, loadAvailableSubjects]);

  const handleAddSubject = async () => {
    if (!selectedSubject) {
      toast.error('Please select a subject');
      return;
    }
    if (!selectedScheme) {
      toast.error('Please select an assessment scheme');
      return;
    }

    setAddingSubject(true);
    try {
      const result = await linkGradeSubjectAction({
        grade_id: gradeId,
        subject_id: selectedSubject,
        scheme_id: selectedScheme,
        is_optional: isOptional,
        stream_type: isStreamGrade ? selectedStreamType : null,
      });

      if (result.success) {
        toast.success('Subject added to grade');
        setShowAddModal(false);
        setSelectedSubject('');
        setIsOptional(false);
        setSelectedStreamType(null);
        loadData();
      } else {
        const error = result.error;
        const errorMsg = typeof error === 'string' 
          ? error 
          : error?.message || 'Failed to add subject';
        
        if (errorMsg.includes('already linked') || errorMsg.includes('duplicate')) {
          toast.error('This subject is already linked to this grade');
          loadAvailableSubjects();
        } else {
          toast.error(errorMsg);
        }
      }
    } catch {
      toast.error('An unexpected error occurred');
    }
    setAddingSubject(false);
  };

  const handleUnlinkSubject = async () => {
    if (!unlinkConfirm.subject) return;

    try {
      const result = await unlinkGradeSubjectAction(gradeId, unlinkConfirm.subject.subject_id);
      if (result.success) {
        toast.success('Subject removed from grade');
        setUnlinkConfirm({ open: false, subject: null });
        loadData();
      } else {
        const errorMsg = typeof result.error === 'string' ? result.error : result.error?.message;
        toast.error(errorMsg || 'Failed to remove subject');
      }
    } catch {
      toast.error('An unexpected error occurred');
    }
  };

  const handleUpdateScheme = async () => {
    if (!editScheme.subject || !editScheme.newSchemeId) return;

    setEditScheme({ ...editScheme, loading: true });
    try {
      const result = await updateGradeSubjectSchemeAction(gradeId, editScheme.subject.subjectId, editScheme.newSchemeId);
      if (result.success) {
        toast.success(result.message || 'Assessment scheme updated');
        setEditScheme({ open: false, subject: null, newSchemeId: '', loading: false });
        loadData();
      } else {
        const error = result.error;
        if (error?.code === 'BUSINESS_RULE') {
          toast.error(error.message, { duration: 8000 });
        } else {
          toast.error(error?.message || 'Failed to update scheme');
        }
        setEditScheme({ ...editScheme, loading: false });
      }
    } catch {
      toast.error('An unexpected error occurred');
      setEditScheme({ ...editScheme, loading: false });
    }
  };

  const handleApplyTemplate = async () => {
    if (!selectedTemplate) return;

    setApplyingTemplate(true);
    try {
      const result = await linkGradeSubjectsFromTemplateAction(gradeId, selectedTemplate);
      if (result.success) {
        toast.success('Template applied successfully');
        setShowTemplateModal(false);
        setSelectedTemplate('');
        setPreviewTemplate('');
        loadData();
      } else {
        const errorMsg = typeof result.error === 'string' ? result.error : result.error?.message;
        toast.error(errorMsg || 'Failed to apply template');
      }
    } catch {
      toast.error('An unexpected error occurred');
    }
    setApplyingTemplate(false);
  };

  const openAddModal = async () => {
    if (isStreamGrade && !selectedStreamType) {
      toast.info('Please select a stream first');
      return;
    }
    setShowAddModal(true);
    await loadAvailableSubjects();
  };

  const handleChangeStream = async () => {
    setSelectedStreamType(null);
    await loadAvailableSubjects();
  };

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      languages: 'bg-blue-100 text-blue-700',
      sciences: 'bg-green-100 text-green-700',
      mathematics: 'bg-purple-100 text-purple-700',
      social_sciences: 'bg-amber-100 text-amber-700',
      arts: 'bg-pink-100 text-pink-700',
      technical: 'bg-orange-100 text-orange-700',
      other: 'bg-slate-100 text-slate-700',
    };
    return colors[category] || 'bg-slate-100 text-slate-700';
  };

  const linkedSubjects = grade?.subjectLinks || [];
  const coreCount = linkedSubjects.filter(s => !s.isOptional).length;
  const optionalCount = linkedSubjects.filter(s => s.isOptional).length;

  const previewSubjects = previewTemplate ? getTemplateSubjectDetails(previewTemplate) : [];

  return (
    <div className="flex flex-col h-full bg-slate-50 min-h-screen font-sans text-slate-900">
      <div className="bg-white border-b px-6 py-3 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-2 text-slate-500 text-sm">
          <LayoutGrid className="h-4 w-4" />
          <span>Academic</span>
          <ChevronRight className="h-3 w-3" />
          <Link href="/admin/academic/curriculum" className="hover:text-slate-700">Curriculum</Link>
          <ChevronRight className="h-3 w-3" />
          <Link href="/admin/academic/curriculum/grade-subjects" className="hover:text-slate-700">Grade Subjects</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-slate-900 font-semibold">{grade?.level_name || 'Loading...'}</span>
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
        <div className="max-w-4xl mx-auto space-y-8">
  {/* Header Skeleton */}
  <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
    <div className="flex items-center justify-between">
      <div className="space-y-3">
        {/* Title line */}
        <div className="h-5 w-48 bg-slate-100 rounded-md animate-pulse" />
        {/* Subtitle line */}
        <div className="h-3 w-64 bg-slate-50 rounded-md animate-pulse" />
      </div>
      {/* Action button skeleton */}
      <div className="h-9 w-24 bg-slate-100 rounded-lg animate-pulse" />
    </div>
  </div>

  {/* List Skeleton */}
  <div className="bg-white border border-slate-200 rounded-xl shadow-sm divide-y divide-slate-100 overflow-hidden">
    {/* Table Header Placeholder */}
    <div className="px-6 py-3 bg-slate-50/50 flex justify-between">
       <div className="h-3 w-20 bg-slate-200/60 rounded animate-pulse" />
       <div className="h-3 w-20 bg-slate-200/60 rounded animate-pulse" />
       <div className="h-3 w-20 bg-slate-200/60 rounded animate-pulse" />
    </div>

    {[1, 2, 3, 4].map((i) => (
      <div key={i} className="px-6 py-5 flex items-center justify-between">
        <div className="flex items-center gap-4">
          {/* Leading Icon/Avatar Circle */}
          <div className="w-10 h-10 bg-slate-100 rounded-lg animate-pulse" />
          
          <div className="space-y-2">
            {/* Main Label */}
            <div className="h-4 w-32 bg-slate-100 rounded animate-pulse" />
            {/* Secondary Badge/Subtext */}
            <div className="h-3 w-20 bg-slate-50 rounded animate-pulse" />
          </div>
        </div>

        <div className="flex items-center gap-6">
          {/* Status Badge Placeholder */}
          <div className="h-5 w-16 bg-slate-50 rounded-full animate-pulse" />
          {/* Action Icon Placeholder */}
          <div className="h-8 w-8 bg-slate-50 rounded-md animate-pulse" />
        </div>
      </div>
    ))}
  </div>
</div>
        ) : !grade ? (
          <div className="max-w-md mx-auto mt-20 text-center">
            <div className="p-8 bg-white border rounded-lg">
              <h3 className="text-lg font-semibold text-slate-700 mb-2">Grade Not Found</h3>
              <p className="text-sm text-slate-500 mb-4">
                This grade does not exist or could not be loaded.
              </p>
              <Link href="/admin/academic/curriculum/grade-subjects">
                <Button variant="outline">Back to Grade Subjects</Button>
              </Link>
            </div>
          </div>
        ) : (
          <div className="max-w-4xl mx-auto">
            <div className="bg-white border rounded-lg p-6 mb-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <div className="flex items-center gap-3">
                    <h1 className="text-xl font-bold text-slate-800">{grade.level_name}</h1>
                    {isStreamGrade && (
                      <span className="px-3 py-1 rounded-full text-xs font-medium bg-indigo-100 text-indigo-700">
                        Stream Selection Required
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-500">
                    {gradeLevel === 'kindergarten' && 'Kindergarten Level'}
                    {gradeLevel === 'primary_lower' && 'Primary Education (Lower)'}
                    {gradeLevel === 'primary_upper' && 'Primary Education (Upper)'}
                    {gradeLevel === 'highschool_prep' && 'High School Preparation'}
                    {gradeLevel === 'highschool_stream' && 'High School (Stream Selection)'}
                  </p>
                </div>
                <div className="flex gap-2">
                  {applicableTemplates.length > 0 && (
                    <Button variant="outline" onClick={() => setShowTemplateModal(true)} className="gap-2">
                      <Tag className="h-4 w-4" />
                      Apply Template
                    </Button>
                  )}
                  <Button 
                    onClick={openAddModal} 
                    className="gap-2 bg-indigo-600 hover:bg-indigo-700 cursor-pointer"
                    disabled={isStreamGrade && !selectedStreamType}
                    title={isStreamGrade && !selectedStreamType ? 'Select stream first' : 'Add individual subject'}
                  >
                    <Plus className="h-4 w-4" />
                    Add Subject
                  </Button>
                </div>
              </div>

              <div className="flex items-center gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-emerald-500" />
                  <span className="text-slate-600">{coreCount} core</span>
                </div>
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-amber-500" />
                  <span className="text-slate-600">{optionalCount} optional</span>
                </div>
                <span className="text-slate-400">|</span>
                <span className="text-slate-500">{linkedSubjects.length} total</span>
              </div>
            </div>

            {isStreamGrade && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6">
                <div className="flex items-start gap-3">
                  <Info className="h-5 w-5 text-amber-600 mt-0.5" />
                  <div className="flex-1">
                    <h3 className="font-semibold text-amber-800">Stream Selection Required</h3>
                    <p className="text-sm text-amber-700 mt-1">
                      For Grade 11-12, you must select a stream before adding subjects. 
                      Select a stream below to filter available subjects.
                    </p>
                    <div className="flex gap-3 mt-3">
                      <button
                        onClick={() => setSelectedStreamType('natural')}
                        className={`px-4 py-2 rounded-lg border-2 transition-all ${
                          selectedStreamType === 'natural' 
                            ? 'border-green-500 bg-green-50 text-green-700' 
                            : 'border-amber-200 bg-white hover:border-amber-300'
                        }`}
                      >
                        <span className="font-medium">Natural Sciences</span>
                        <span className="block text-xs opacity-75">Physics, Chemistry, Biology</span>
                      </button>
                      <button
                        onClick={() => setSelectedStreamType('social')}
                        className={`px-4 py-2 rounded-lg border-2 transition-all ${
                          selectedStreamType === 'social' 
                            ? 'border-blue-500 bg-blue-50 text-blue-700' 
                            : 'border-amber-200 bg-white hover:border-amber-300'
                        }`}
                      >
                        <span className="font-medium">Social Sciences</span>
                        <span className="block text-xs opacity-75">History, Geography, Economics</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
  {/* Header Section */}
  <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-white">
    <div>
      <h2 className="text-base font-semibold text-slate-900">Academic Subjects</h2>
      <p className="text-xs text-slate-500 mt-0.5">Manage curriculum and grading schemes for this year</p>
    </div>
    <div className="flex items-center gap-3">
      <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-100">
        {linkedSubjects.length} Assigned
      </span>
      {linkedSubjects.length > 0 && applicableTemplates.length > 0 && (
        <Button 
          variant="outline" 
          size="sm" 
          onClick={() => setShowTemplateModal(true)} 
          className="text-xs h-8 border-slate-200 hover:bg-slate-50 shadow-sm"
        >
          <Tag className="h-3.5 w-3.5 mr-1.5" />
          Templates
        </Button>
      )}
    </div>
  </div>

  {/* Content Area */}
  {linkedSubjects.length === 0 ? (
    <div className="py-20 flex flex-col items-center justify-center">
      <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
        <BookOpen className="h-8 w-8 text-slate-300" />
      </div>
      <h3 className="text-sm font-medium text-slate-900">No subjects assigned</h3>
      <p className="text-xs text-slate-500 mt-1 max-w-[240px] text-center">
        Assign subjects individually or apply a curriculum template.
      </p>
      <Button 
        onClick={() => setShowTemplateModal(true)} 
        className="mt-6 bg-indigo-600 hover:bg-indigo-700 text-xs h-9 px-5 shadow-sm"
      >
        <Plus className="h-4 w-4 mr-2" />
        Get Started
      </Button>
    </div>
  ) : (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-slate-50/50 border-b border-slate-100">
            <th className="px-6 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Subject Details</th>
            <th className="px-6 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Category</th>
            <th className="px-6 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Grading Scheme</th>
            <th className="px-6 py-3 text-right"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {linkedSubjects.map((link) => (
            <tr key={link.subjectId} className="group hover:bg-slate-50/50 transition-colors">
              {/* Subject Info */}
              <td className="px-6 py-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded bg-slate-100 flex items-center justify-center text-slate-500 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors">
                    <span className="text-[10px] font-bold uppercase">{link.subjectCode?.slice(0, 2) || '??'}</span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-slate-900">{link.subjectName}</span>
                      {link.isOptional && (
                        <span className="text-[10px] font-medium px-1.5 py-0.5 bg-amber-50 text-amber-700 border border-amber-100 rounded">Optional</span>
                      )}
                    </div>
                    <span className="text-xs text-slate-400 font-mono">{link.subjectCode}</span>
                  </div>
                </div>
              </td>

              {/* Category */}
              <td className="px-6 py-4">
                <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${getCategoryColor(link.category)}`}>
                  {SUBJECT_CATEGORIES[link.category as keyof typeof SUBJECT_CATEGORIES]?.label || link.category}
                </span>
              </td>

              {/* Grading Scheme */}
              <td className="px-6 py-4">
                <div className="flex items-center justify-between group/scheme">
                  {link.schemeName ? (
                    <div className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      <span className="text-xs font-medium text-slate-700">{link.schemeName}</span>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400 italic">No scheme assigned</span>
                  )}
                  
                  {link.isLocked ? (
                    <div className="flex items-center gap-1.5 opacity-60 ml-3" title="Locked: Marks have been recorded. Schema edits disabled.">
                      <Lock className="h-3.5 w-3.5 text-slate-400" />
                      <span className="text-[10px] uppercase tracking-widest font-bold text-slate-400">Locked</span>
                    </div>
                  ) : (
                    <button
                      onClick={() => {
                        loadAvailableSubjects();
                        setEditScheme({ open: true, subject: link, newSchemeId: link.schemeId || schemes[0]?.id || '', loading: false });
                      }}
                      className="ml-3 inline-flex cursor-pointer items-center text-[10px] font-semibold text-indigo-600 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-2 py-1.5 rounded transition-colors"
                    >
                      {link.schemeName ? <Edit className="h-3 w-3 mr-1" /> : <PlusCircle className="h-3 w-3 mr-1" />}
                      {link.schemeName ? 'Change' : 'Assign Scheme'}
                    </button>
                  )}
                </div>
              </td>

              {/* Actions */}
              <td className="px-6 py-4 text-right">
                {link.hasAssignments ? (
                  <button
                    disabled
                    className="p-2 text-slate-300 opacity-50 cursor-not-allowed"
                    title="Cannot unlink because this subject is already assigned to a class"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    onClick={() => setUnlinkConfirm({ open: true, subject: { ...link } as any })}
                    className="p-2 text-slate-300 cursor-pointer hover:text-red-500 hover:bg-red-50 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                    title="Unlink Subject from Grade"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )}
</div>
          </div>
        )}
      </div>

      <Dialog open={showTemplateModal} onClose={() => { setShowTemplateModal(false); setPreviewTemplate(''); }} title="" className="max-w-2xl">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-lg flex items-center gap-2">
              <Tag className="h-5 w-5 text-indigo-600" />
              Apply Curriculum Template
            </h3>
          </div>

          <p className="text-sm text-slate-500">
            Select a template to quickly add subjects. Existing subjects won't be duplicated.
            {!isStreamGrade && ' Templates are filtered based on this grade level.'}
          </p>

          <div className="grid grid-cols-1 gap-3 max-h-64 overflow-y-auto">
            {applicableTemplates.map((templateKey) => {
              const template = GRADE_SUBJECT_TEMPLATES[templateKey];
              const subjectCount = template.subjects.length;
              const isSelected = selectedTemplate === templateKey;
              const isPreviewing = previewTemplate === templateKey;
              
              return (
                <div
                  key={templateKey}
                  className={`relative rounded-lg border-2 transition-all ${
                    isSelected 
                      ? 'border-indigo-500 bg-indigo-50' 
                      : isPreviewing
                        ? 'border-amber-400 bg-amber-50'
                        : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setSelectedTemplate(templateKey)}
                            className="font-medium text-slate-800 hover:text-indigo-600"
                          >
                            {template.name}
                          </button>
                          {(template as any).streamType && (
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                              (template as any).streamType === 'natural' 
                                ? 'bg-green-100 text-green-700' 
                                : 'bg-blue-100 text-blue-700'
                            }`}>
                              {(template as any).streamType === 'natural' ? 'Natural' : 'Social'}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-slate-500 mt-1">{template.description}</p>
                        <p className="text-xs text-slate-400 mt-2">{subjectCount} subjects</p>
                      </div>
                      <button
                        onClick={() => setPreviewTemplate(isPreviewing ? '' : templateKey)}
                        className={`p-2 rounded-lg transition-colors ${
                          isPreviewing 
                            ? 'bg-amber-100 text-amber-700' 
                            : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                        }`}
                        title="Preview subjects"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </div>
                    
                    {isPreviewing && (
                      <div className="mt-3 pt-3 border-t border-amber-200">
                        <p className="text-xs font-medium text-amber-800 mb-2">Subjects to be added:</p>
                        <div className="flex flex-wrap gap-2">
                          {previewSubjects.map((subject: any, idx: number) => (
                            <span 
                              key={idx}
                              className={`px-2 py-1 rounded text-xs font-medium ${getCategoryColor(subject.category)}`}
                            >
                              {subject.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {applicableTemplates.length === 0 && (
            <div className="text-center py-8">
              <GraduationCap className="h-12 w-12 mx-auto text-slate-200 mb-3" />
              <p className="text-slate-500">No templates available for this grade level</p>
              <p className="text-sm text-slate-400 mt-1">Add subjects individually instead</p>
            </div>
          )}

          <div className="flex gap-3 pt-2 border-t">
            <Button variant="outline" onClick={() => { setShowTemplateModal(false); setPreviewTemplate(''); }} className="flex-1">
              Cancel
            </Button>
            <Button
              onClick={handleApplyTemplate}
              disabled={!selectedTemplate || applyingTemplate}
              className="flex-1 bg-indigo-600 hover:bg-indigo-700"
            >
              {applyingTemplate ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : selectedTemplate ? (
                <ArrowRight className="h-4 w-4 mr-2" />
              ) : null}
              Apply Template
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog open={showAddModal} onClose={() => setShowAddModal(false)} title="" className="max-w-md">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-lg flex items-center gap-2">
              <Plus className="h-5 w-5 text-indigo-600" />
              Add Subject
            </h3>
          </div>

          {isStreamGrade && selectedStreamType && (
            <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-lg">
              <p className="text-sm text-indigo-800">
                <strong>Showing {selectedStreamType === 'natural' ? 'Natural Sciences' : 'Social Sciences'} subjects</strong>
              </p>
              <button 
                onClick={handleChangeStream}
                className="text-xs text-indigo-600 hover:underline mt-1"
              >
                Change stream
              </button>
            </div>
          )}

          {loadingAvailable ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-slate-300" />
            </div>
          ) : availableSubjects.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-slate-500">No more subjects available</p>
              <p className="text-sm text-slate-400 mt-1">
                {isStreamGrade 
                  ? 'All subjects for this stream have been added'
                  : 'All subjects have already been added to this grade'
                }
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                <div>
                  <label className="text-sm font-medium">Select Subject</label>
                  <select
                    value={selectedSubject}
                    onChange={(e) => setSelectedSubject(e.target.value)}
                    className="mt-1 w-full px-3 py-2 border rounded-md bg-white"
                  >
                    <option value="">Select a subject...</option>
                    {availableSubjects.map((subject) => (
                      <option key={subject.id} value={subject.id}>
                        {subject.name} ({subject.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-sm font-medium">Assessment Scheme</label>
                  <select
                    value={selectedScheme}
                    onChange={(e) => setSelectedScheme(e.target.value)}
                    className="mt-1 w-full px-3 py-2 border rounded-md bg-white"
                  >
                    {schemes.map((scheme) => (
                      <option key={scheme.id} value={scheme.id}>
                        {scheme.name}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-slate-500 mt-1">
                    How this subject will be graded
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="isOptional"
                    checked={isOptional}
                    onChange={(e) => setIsOptional(e.target.checked)}
                    className="h-4 w-4"
                  />
                  <label htmlFor="isOptional" className="text-sm">
                    Optional subject (not required for all students)
                  </label>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <Button variant="outline" onClick={() => setShowAddModal(false)} className="flex-1">
                  Cancel
                </Button>
                <Button
                  onClick={handleAddSubject}
                  disabled={!selectedSubject || !selectedScheme || addingSubject}
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700"
                >
                  {addingSubject ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : null}
                  Add Subject
                </Button>
              </div>
            </>
          )}
        </div>
      </Dialog>

      <Dialog open={unlinkConfirm.open} onClose={() => setUnlinkConfirm({ open: false, subject: null })} title="" className="max-w-md">
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
            <AlertCircle className="h-6 w-6 text-red-600" />
            <div>
              <h3 className="font-semibold text-red-900">Remove Subject?</h3>
              <p className="text-sm text-red-700">
                This will unassign the subject from this grade.
              </p>
            </div>
          </div>

          <div className="p-4 bg-slate-50 rounded-lg">
            <p className="font-medium">{unlinkConfirm.subject?.subjects?.name}</p>
            <p className="text-sm text-slate-500">{unlinkConfirm.subject?.subjects?.code}</p>
          </div>

          <div className="flex gap-3 pt-2">
            <Button
              variant="outline"
              onClick={() => setUnlinkConfirm({ open: false, subject: null })}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button onClick={handleUnlinkSubject} className="flex-1 bg-red-600 hover:bg-red-700">
              Remove Subject
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog open={editScheme.open} onClose={() => setEditScheme({ open: false, subject: null, newSchemeId: '', loading: false })} title="" className="max-w-md">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-lg flex items-center gap-2">
              <Tag className="h-5 w-5 text-indigo-600" />
              {editScheme.subject?.schemeId ? 'Change Assessment Scheme' : 'Assign Assessment Scheme'}
            </h3>
          </div>

          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5" />
            <div className="text-sm text-amber-800">
              <p className="font-medium">Important Rules:</p>
              <ul className="mt-1 space-y-1 text-xs">
                <li>• Schema cannot be changed if marks have been entered</li>
                <li>• Schema cannot be changed for closed terms</li>
                <li>• To unlock, delete all marks for this subject first</li>
              </ul>
            </div>
          </div>

          {editScheme.subject && (
            <div className="p-3 bg-slate-50 rounded-lg">
              <p className="font-medium">{editScheme.subject.subjectName}</p>
              <p className="text-xs text-slate-500">{editScheme.subject.subjectCode}</p>
              {editScheme.subject.schemeName && (
                <p className="text-xs text-indigo-600 mt-1">
                  Current: {editScheme.subject.schemeName}
                </p>
              )}
            </div>
          )}

          <div>
            <label className="text-sm font-medium">New Assessment Scheme</label>
            <select
              value={editScheme.newSchemeId}
              onChange={(e) => setEditScheme({ ...editScheme, newSchemeId: e.target.value })}
              className="mt-1 w-full px-3 py-2 border rounded-md bg-white"
            >
              <option value="">Select a scheme...</option>
              {schemes.map((scheme) => (
                <option key={scheme.id} value={scheme.id}>
                  {scheme.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-3 pt-2">
            <Button
              variant="outline"
              onClick={() => setEditScheme({ open: false, subject: null, newSchemeId: '', loading: false })}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleUpdateScheme}
              disabled={!editScheme.newSchemeId || editScheme.loading}
              className="flex-1 bg-indigo-600 hover:bg-indigo-700"
            >
              {editScheme.loading ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : null}
              Update Scheme
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}