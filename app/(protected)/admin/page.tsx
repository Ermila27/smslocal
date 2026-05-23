import Link from 'next/link';
import { Settings, ClipboardCheck, ChevronRight } from 'lucide-react';

export default function AdminDashboardPage() {
  const modules = [
    {
      title: 'Academic Setup',
      description: 'Configure grades, subjects, assessment schemes, academic years, and manage staff & student records',
      icon: Settings,
      href: '/admin/academic',
      color: 'bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white',
    },
    {
      title: 'Operations',
      description: 'Manage grade workspaces, sections, enrollment, teaching assignments, and day-to-day academic activities',
      icon: ClipboardCheck,
      href: '/admin/operations',
      color: 'bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-4xl mx-auto px-6 py-16">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-slate-900">Admin Console</h1>
          <p className="text-sm text-slate-500 mt-1">
            Two workspaces: <strong className="text-slate-700">Academic Setup</strong> for one-time structural configuration (grades, subjects, schemes) and <strong className="text-slate-700">Operations</strong> for daily activities (sections, teachers, enrollment, grading). Use the year switcher in the top bar to access different academic years.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {modules.map((mod) => {
            const Icon = mod.icon;
            return (
              <Link
                key={mod.href}
                href={mod.href}
                className="group block rounded-xl border border-slate-200 bg-white p-6 hover:shadow-lg hover:border-slate-300 transition-all"
              >
                <div className="flex items-start gap-4">
                  <div className={`p-3 rounded-lg transition-colors ${mod.color}`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h2 className="text-lg font-semibold text-slate-900 group-hover:text-indigo-700 transition-colors">
                      {mod.title}
                    </h2>
                    <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">
                      {mod.description}
                    </p>
                    <div className="flex items-center gap-1 mt-3 text-sm font-medium text-indigo-600 group-hover:text-indigo-700">
                      <span>Open</span>
                      <ChevronRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
