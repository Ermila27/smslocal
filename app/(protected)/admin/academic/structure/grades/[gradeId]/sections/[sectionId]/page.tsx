'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  getGradeAction,
  getSectionAction,
} from '@/modules/academic/actions/academic.actions';
import type { Grade, Section, AcademicYear } from '@/modules/academic/types/academic.types';
import { Button } from '@/shared/components/ui/button';
import { ArrowLeft, Loader2, LayoutGrid, ChevronRight, Layers, Users, Calendar } from 'lucide-react';
import { queryKeys } from '@/lib/query-keys';
import { useAcademicSystem } from '@/modules/academic/hooks/use-academic-system';

export default function SectionDetailsPage() {
  const params = useParams();
  const gradeId = params.gradeId as string;
  const sectionId = params.sectionId as string;
  const { viewingYearId, workingYear, allYears, isLoading: loadingYear } = useAcademicSystem();
  const year = viewingYearId ? (allYears.find((y: AcademicYear) => y.id === viewingYearId) ?? workingYear) : workingYear;

  // Fetch Grade
  const { data: grade, isLoading: loadingGrade } = useQuery({
    queryKey: queryKeys.academic.grade(gradeId),
    queryFn: async () => {
      const res = await getGradeAction(gradeId);
      if (!res.success) throw new Error(res.error?.message || 'Failed to load grade');
      return res.data as Grade;
    },
    staleTime: 5 * 60 * 1000,
  });

  // Fetch Section Details
  const { data: section, isLoading: loadingSection } = useQuery({
    queryKey: ['academic', 'sections', 'detail', sectionId],
    queryFn: async () => {
      const res = await getSectionAction(sectionId);
      if (!res.success) throw new Error(res.error?.message || 'Failed to load section');
      return res.data as Section;
    },
    staleTime: 5 * 60 * 1000,
  });

  if (loadingYear || loadingGrade || loadingSection) {
    return <div className="p-8 flex justify-center"><Loader2 className="h-8 w-8 animate-spin text-slate-300" /></div>;
  }

  if (!year || !grade || !section) {
    return <div className="p-8 text-center text-slate-500">Data not found.</div>;
  }

  return (
    <div className="flex flex-col h-full bg-slate-50 min-h-screen font-sans text-slate-900">
      {/* Top Bar */}
      <div className="bg-white border-b px-6 py-3 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" asChild className="h-8 w-8 p-0">
            <Link href={`/admin/academic/structure/grades/${gradeId}`}><ArrowLeft className="h-4 w-4" /></Link>
          </Button>
          <div className="flex items-center gap-2 text-slate-500 text-sm">
            <LayoutGrid className="h-4 w-4" />
            <span>Academic</span>
            <ChevronRight className="h-3 w-3" />
            <Link href="/admin/academic/structure/grades" className="hover:text-slate-900">Grades</Link>
            <ChevronRight className="h-3 w-3" />
            <Link href={`/admin/academic/structure/grades/${gradeId}`} className="hover:text-slate-900">{grade.level_name}</Link>
            <ChevronRight className="h-3 w-3" />
            <span className="text-slate-900 font-bold">Section {section.label}</span>
          </div>
        </div>
      </div>

      <div className="flex-1 p-6 max-w-5xl mx-auto w-full space-y-6">
        
        <div className="bg-white border rounded-xl shadow-sm p-8 text-center">
          <Layers className="h-16 w-16 text-indigo-200 mx-auto mb-4" />
          <h1 className="text-3xl font-black text-slate-900 mb-2">{grade.level_name} - Section {section.label}</h1>
          <p className="text-slate-500 mb-8 max-w-lg mx-auto">
            Welcome to the command center for Section {section.label}. This is where you manage everything from rosters to timetables for the {year.label} academic year.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-3xl mx-auto">
            <div className="p-6 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 flex flex-col items-center">
              <Users className="h-8 w-8 text-slate-400 mb-3" />
              <h3 className="font-bold text-slate-700">Enrolled Students</h3>
              <p className="text-xs text-slate-500 mt-1">Manage class roster</p>
            </div>
            
            <div className="p-6 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 flex flex-col items-center">
              <Calendar className="h-8 w-8 text-slate-400 mb-3" />
              <h3 className="font-bold text-slate-700">Class Schedule</h3>
              <p className="text-xs text-slate-500 mt-1">Timetable and periods</p>
            </div>
            
            <div className="p-6 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 flex flex-col items-center">
            <Link href={`/admin/academic/structure/grades/${gradeId}/sections/${sectionId}/assignments`}>
              <LayoutGrid className="h-8 w-8 text-slate-400 mb-3" />
              <h3 className="font-bold text-slate-700">Subject Teachers</h3>
              <p className="text-xs text-slate-500 mt-1">Assign staff to subjects</p>
            </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
