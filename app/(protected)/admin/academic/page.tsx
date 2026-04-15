'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  getAllAcademicYearsAction,
  getGradesWithStatsAction,
  getAllSubjectsAction,
  getGradeSubjectAssignmentsAction,
} from '@/modules/academic/actions/academic.actions';
import { getAllAssessmentSchemesAction } from '@/modules/academic/actions/assessment.actions';
import { Button } from '@/shared/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
import {
  Calendar,
  BookOpen,
  Layers,
  Grid3X3,
  BookMarked,
  GraduationCap,
  ArrowRight,
  Loader2,
  RefreshCw,
  Settings,
  Building2,
  ListChecks,
  BarChart3,
  ClipboardList,
} from 'lucide-react';

interface DashboardStats {
  academicYears: number;
  currentYear: string | null;
  terms: number;
  grades: number;
  sections: number;
  subjects: number;
  gradeSubjectLinks: number;
  assessmentSchemes: number;
}

const SECTION_GROUPS = [
  {
    title: 'Setup',
    description: 'Master data configuration',
    icon: Settings,
    color: 'slate',
    href: '/admin/academic/setup',
    items: [
      { name: 'Academic Years', desc: 'Define cycle timelines', href: '/admin/academic/setup/years', icon: Calendar },
      { name: 'Terms', desc: 'Semester/term structures', href: '/admin/academic/setup/terms', icon: BookOpen },
      { name: 'Subjects', desc: 'Master subject catalog', href: '/admin/academic/setup/subjects', icon: BookMarked },
    ],
  },
  {
    title: 'Structure',
    description: 'Institutional hierarchy',
    icon: Building2,
    color: 'blue',
    href: '/admin/academic/structure',
    items: [
      { name: 'Grades', desc: 'Grade levels (KG-12)', href: '/admin/academic/structure/grades', icon: Layers },
      { name: 'Sections', desc: 'Class sections & classrooms', href: '/admin/academic/structure/sections', icon: Grid3X3 },
    ],
  },
  {
    title: 'Curriculum',
    description: 'Subject-grade assignments',
    icon: ListChecks,
    color: 'indigo',
    href: '/admin/academic/curriculum',
    items: [
      { name: 'Grade Subjects', desc: 'Link subjects to grades', href: '/admin/academic/curriculum/grade-subjects', icon: GraduationCap },
    ],
  },
  {
    title: 'Assessments',
    description: 'Grading models & weights',
    icon: ClipboardList,
    color: 'emerald',
    href: '/admin/academic/assessments',
    items: [
      { name: 'Assessment Schemes', desc: 'Define grading components', href: '/admin/academic/assessments/schemes', icon: ClipboardList },
    ],
  },
];

export default function AcademicDashboardPage() {
  const [stats, setStats] = useState<DashboardStats>({
    academicYears: 0,
    currentYear: null,
    terms: 0,
    grades: 0,
    sections: 0,
    subjects: 0,
    gradeSubjectLinks: 0,
    assessmentSchemes: 0,
  });
  const [loading, setLoading] = useState(true);

  const loadStats = useCallback(async () => {
    setLoading(true);
    try {
      const [yearsRes, gradesRes, subjectsRes, schemesRes] = await Promise.all([
        getAllAcademicYearsAction(),
        getGradesWithStatsAction(),
        getAllSubjectsAction(),
        getAllAssessmentSchemesAction(),
      ]);

      const years = yearsRes.data as import('@/modules/academic/types/academic.types').AcademicYear[] | undefined;
      const grades = gradesRes.data as import('@/modules/academic/types/academic.types').GradeWithStats[] | undefined;
      const subjects = subjectsRes.data as import('@/modules/academic/types/academic.types').Subject[] | undefined;
      const schemes = schemesRes.data as { id: string; name: string }[] | undefined;

      const currentYear = years?.find((y) => y.is_current === true);
      const totalTerms = 0;
      const totalSections = grades?.reduce((acc, g) => acc + (g.sections_count || 0), 0) || 0;

      let gradeSubjectLinks = 0;
      if (grades && grades.length > 0) {
        const assignmentsRes = await getGradeSubjectAssignmentsAction(grades[0].id);
        gradeSubjectLinks = (assignmentsRes.data as unknown[])?.length || 0;
      }

      setStats({
        academicYears: years?.length || 0,
        currentYear: currentYear?.label || null,
        terms: totalTerms,
        grades: grades?.length || 0,
        sections: totalSections,
        subjects: subjects?.length || 0,
        gradeSubjectLinks,
        assessmentSchemes: schemes?.length || 0,
      });
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
    setLoading(false);
  }, []);

  useEffect(() => { loadStats(); }, [loadStats]);

  const statCards = [
    { label: 'Academic Years', value: stats.academicYears, icon: Calendar, color: 'text-indigo-600' },
    { label: 'Active Year', value: stats.currentYear || 'None', icon: Calendar, color: 'text-emerald-600', small: !!stats.currentYear },
    { label: 'Terms', value: stats.terms, icon: BookOpen, color: 'text-blue-600' },
    { label: 'Grades', value: stats.grades, icon: Layers, color: 'text-purple-600' },
    { label: 'Sections', value: stats.sections, icon: Grid3X3, color: 'text-amber-600' },
    { label: 'Subjects', value: stats.subjects, icon: BookMarked, color: 'text-rose-600' },
    { label: 'Schemes', value: stats.assessmentSchemes, icon: ClipboardList, color: 'text-emerald-600' },
  ];

  return (
    <div className="flex flex-col h-full bg-slate-50 min-h-screen font-sans text-slate-900">
      {/* Top Bar */}
      <div className="bg-white border-b px-6 py-3 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-2 text-slate-500 text-sm">
          <Building2 className="h-4 w-4" />
          <span>Admin</span>
          <span>/</span>
          <span className="text-slate-900 font-semibold">Academic</span>
        </div>
        <Button variant="outline" size="sm" onClick={loadStats} disabled={loading} className="h-8 text-xs">
          <RefreshCw className={`mr-2 h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      <div className="flex-1 p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-800">Academic Configuration</h1>
            <p className="text-sm text-slate-500 mt-0.5">Overview & quick navigation</p>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {statCards.map((stat) => (
            <Card key={stat.label} className="overflow-hidden">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-slate-500">{stat.label}</p>
                    <p className={`font-bold mt-1 ${stat.small ? 'text-sm' : 'text-2xl'} ${stat.color}`}>
                      {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : stat.value}
                    </p>
                  </div>
                  <stat.icon className={`h-8 w-8 ${stat.color} opacity-20`} />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Section Groups */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {SECTION_GROUPS.map((group) => {
            const GroupIcon = group.icon;
            return (
              <Card key={group.title} className="overflow-hidden">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className={`p-2 rounded-lg bg-${group.color}-100`}>
                        <GroupIcon className={`h-5 w-5 text-${group.color}-600`} />
                      </div>
                      <div>
                        <CardTitle className="text-base font-semibold">{group.title}</CardTitle>
                        <p className="text-xs text-slate-500">{group.description}</p>
                      </div>
                    </div>
                    <Link href={group.href}>
                      <Button variant="ghost" size="sm" className="h-8 text-xs">
                        View All <ArrowRight className="ml-1 h-3 w-3" />
                      </Button>
                    </Link>
                  </div>
                </CardHeader>
                <CardContent className="pt-0 space-y-2">
                  {group.items.map((item) => {
                    const ItemIcon = item.icon;
                    return (
                      <Link key={item.href} href={item.href}>
                        <div className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50 transition-colors group">
                          <div className="p-2 bg-slate-100 rounded-lg group-hover:bg-slate-200 transition-colors">
                            <ItemIcon className="h-4 w-4 text-slate-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-slate-700 truncate">{item.name}</p>
                            <p className="text-xs text-slate-400 truncate">{item.desc}</p>
                          </div>
                          <ArrowRight className="h-4 w-4 text-slate-300 group-hover:text-slate-500 group-hover:translate-x-1 transition-all" />
                        </div>
                      </Link>
                    );
                  })}
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <BarChart3 className="h-4 w-4" />
              System Health
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div className="p-3 bg-slate-50 rounded-lg">
                <p className="font-medium text-slate-700">Setup Status</p>
                <p className="text-xs text-slate-500 mt-1">
                  {stats.academicYears > 0 ? `${stats.academicYears} year(s) configured` : 'No academic years set up'}
                </p>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg">
                <p className="font-medium text-slate-700">Structure Status</p>
                <p className="text-xs text-slate-500 mt-1">
                  {stats.grades > 0 ? `${stats.grades} grades with ${stats.sections} sections` : 'No grades configured'}
                </p>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg">
                <p className="font-medium text-slate-700">Curriculum Status</p>
                <p className="text-xs text-slate-500 mt-1">
                  {stats.subjects > 0 ? `${stats.subjects} subjects in catalog` : 'No subjects available'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
