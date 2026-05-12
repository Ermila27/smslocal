'use client';

import React from 'react';
import Link from 'next/link';
import type { Grade, Section } from '@/modules/academic/types/academic.types';
import { Button } from '@/shared/components/ui/button';
import { ArrowLeft, LayoutGrid, ChevronRight, Layers, Users, Calendar } from 'lucide-react';
import { useAcademicYear } from '@/modules/academic/hooks/use-academic-year';

interface Props {
  grade: Grade;
  section: Section;
  selectedYearLabel: string;
}

export function SectionDetailsView({ grade, section, selectedYearLabel }: Props) {
  const { withYear } = useAcademicYear();

  return (
    <div className="flex flex-col h-full bg-slate-50 min-h-screen font-sans text-slate-900">
      <div className="bg-white border-b px-6 py-3 flex items-center justify-between sticky top-12 z-10">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" asChild className="h-8 w-8 p-0">
            <Link href={withYear(`/admin/operations/grades/${grade.id}`)}>
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div className="flex items-center gap-2 text-slate-500 text-sm">
            <LayoutGrid className="h-4 w-4" />
            <Link href={withYear("/admin/operations")} className="hover:text-slate-900">Operations</Link>
            <ChevronRight className="h-3 w-3" />
            <Link href={withYear(`/admin/operations/grades/${grade.id}`)} className="hover:text-slate-900">{grade.level_name}</Link>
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
            Welcome to the command center for Section {section.label}. This is where you manage everything from rosters to timetables for the {selectedYearLabel} academic year.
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

            <Link
              href={withYear(`/admin/operations/grades/${grade.id}/sections/${section.id}/assignments`)}
              className="p-6 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 flex flex-col items-center hover:border-indigo-300 hover:bg-indigo-50/50 transition-colors"
            >
              <LayoutGrid className="h-8 w-8 text-slate-400 mb-3" />
              <h3 className="font-bold text-slate-700">Subject Teachers</h3>
              <p className="text-xs text-slate-500 mt-1">Assign staff to subjects</p>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
