import Link from 'next/link';
import {
  getAllAcademicYearsAction,
  getGradesWithStatsAction,
  getAllSubjectsAction,
  getCurrentAcademicSetupAction,
} from '@/modules/academic/actions/academic.actions';
import { getAllAssessmentSchemesAction } from '@/modules/academic/actions/assessment.actions';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
import {
  Calendar,
  BookOpen,
  Layers,
  Grid3X3,
  BookMarked,
  GraduationCap,
  ArrowRight,
  Settings,
  Building2,
  ListChecks,
  BarChart3,
  ClipboardList,
} from 'lucide-react';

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

interface DashboardStats {
  academicYears: number;
  currentYear: string | null;
  terms: number;
  grades: number;
  sections: number;
  subjects: number;
  assessmentSchemes: number;
}

async function getDashboardStats(): Promise<DashboardStats> {
  const [yearsRes, gradesRes, subjectsRes, schemesRes, setupRes] = await Promise.all([
    getAllAcademicYearsAction(),
    getGradesWithStatsAction(),
    getAllSubjectsAction(),
    getAllAssessmentSchemesAction(),
    getCurrentAcademicSetupAction(),
  ]);

  const years: Array<{ id: string; label: string; is_current: boolean }> = yearsRes.success ? (yearsRes.data as Array<{ id: string; label: string; is_current: boolean }>) : [];
  const grades: Array<{ id: string; sections_count: number }> = gradesRes.success ? (gradesRes.data as Array<{ id: string; sections_count: number }>) : [];
  const subjects: Array<{ id: string }> = subjectsRes.success ? (subjectsRes.data as Array<{ id: string }>) : [];
  const schemes: Array<{ id: string }> = schemesRes.success ? (schemesRes.data as Array<{ id: string }>) : [];
  const setupData = setupRes.success ? setupRes.data : null;
  const terms: Array<{ id: string }> = (setupData as { terms?: Array<{ id: string }> })?.terms || [];

  const currentYear = years.find((y) => y.is_current === true);
  const totalSections = grades.reduce((acc, g) => acc + (g.sections_count || 0), 0);

  return {
    academicYears: years.length,
    currentYear: currentYear?.label || null,
    terms: terms.length,
    grades: grades.length,
    sections: totalSections,
    subjects: subjects.length,
    assessmentSchemes: schemes.length,
  };
}

export default async function AcademicDashboardPage() {
  const stats = await getDashboardStats();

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
        <Link 
          href="/admin/academic"
          className="inline-flex items-center justify-center h-8 px-3 text-xs font-medium rounded-md border border-slate-300 bg-white hover:bg-slate-50 transition-colors"
        >
          Refresh
        </Link>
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
                      {stat.value}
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
                      <button className="inline-flex items-center justify-center h-8 px-3 text-xs font-medium rounded-md hover:bg-slate-100 transition-colors">
                        View All <ArrowRight className="ml-1 h-3 w-3" />
                      </button>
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
