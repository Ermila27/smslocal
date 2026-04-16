import { 
  getCurrentAcademicSetupAction, 
  getAllGradesAction, 
  getAllAcademicYearsAction 
} from '@/modules/academic/actions/academic.actions';
import { Card } from '@/shared/components/ui/card';
import { Calendar, Users, BookOpen, Layers } from 'lucide-react';
import Link from 'next/link';
import type { AcademicYear, Grade, Term } from '@/modules/academic/types/academic.types';

interface AcademicSetupData {
  currentYear: AcademicYear | null;
  terms: Term[];
}

export default async function AdminDashboard() {
  const [academicSetupResult, gradesResult, yearsResult] = await Promise.all([
    getCurrentAcademicSetupAction(),
    getAllGradesAction(), 
    getAllAcademicYearsAction(),
  ]);

  const setupData = academicSetupResult.data as AcademicSetupData | undefined;
  const currentYear = setupData?.currentYear;
  const terms = setupData?.terms || [];
  const gradesCount = (gradesResult.data as Grade[] | undefined)?.length || 0;
  const yearsCount = (yearsResult.data as AcademicYear[] | undefined)?.length || 0;
  const activeTermsCount = terms.filter((t) => t.status === 'active' || t.status === 'grading').length;

  return (
    <div className="bg-slate-50 min-h-screen p-8">
      {/* Page Header */}
      <div className="mb-8 border-b border-slate-200 pb-4">
        <h1 className="text-2xl font-bold text-slate-800 tracking-tight">System Control Panel</h1>
        <p className="text-sm text-slate-500">Academic Administration & Configuration</p>
      </div>

      {/* Metric Strip - ERP Style */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Current Cycle', value: currentYear?.label || 'Not Set', icon: Calendar },
          { label: 'Active Terms', value: activeTermsCount, icon: BookOpen },
          { label: 'Grades Config', value: gradesCount, icon: Layers },
          { label: 'All Our years', value: yearsCount, icon: Calendar },
        ].map((stat, idx) => (
          <div key={idx} className="bg-white border border-slate-200 p-4 flex items-center justify-between shadow-sm">
            <div>
              <p className="text-[11px] uppercase font-bold text-slate-400 tracking-wider">{stat.label}</p>
              <p className="text-xl font-semibold text-slate-800 mt-1">{stat.value}</p>
            </div>
            <stat.icon className="h-5 w-5 text-blue-600" />
          </div>
        ))}
      </div>

      {/* Quick Action Grid */}
      <div className="space-y-4">
        <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest px-1">Primary Operations</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { title: 'Academic Management', desc: 'Years, Terms & Grading', href: '/admin/academic', icon: Calendar },
            { title: 'Student Enrollment', desc: 'Registration & Records', href: '/admin/students', icon: Users },
            { title: 'Faculty Portal', desc: 'Assignment & Workload', href: '/admin/assignments', icon: BookOpen },
          ].map((action, idx) => (
            <Link key={idx} href={action.href} className="group">
              <div className="bg-white border border-slate-200 p-4 transition-all hover:border-blue-500 hover:shadow-sm">
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-slate-100 text-slate-600 group-hover:bg-blue-50 group-hover:text-blue-600">
                    <action.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-800 text-sm group-hover:text-blue-700">{action.title}</p>
                    <p className="text-xs text-slate-500">{action.desc}</p>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}