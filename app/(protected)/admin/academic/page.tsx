import Link from 'next/link';
import { Settings, ChevronRight } from 'lucide-react';

function InstitutionalNavigation() {
  const groups = [
    {
      title: 'Institutional Setup',
      icon: <Settings size={14} />,
      links: [
        { href: '/admin/academic/setup/grades', label: 'Grades', description: 'Define grade levels and education structure' },
        { href: '/admin/academic/setup/subjects', label: 'Subjects', description: 'Manage subject catalog' },
        { href: '/admin/academic/setup/schemes', label: 'Assessment Schemes', description: 'Configure grading models' },
        { href: '/admin/academic/setup/years', label: 'Academic Years', description: 'Manage year lifecycle and terms' },
      ],
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {groups.map((group) => (
        <div key={group.title} className="rounded-lg border border-slate-200 bg-white overflow-hidden">
          <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-2.5 bg-slate-50">
            <span className="text-slate-500">{group.icon}</span>
            <h2 className="text-xs font-semibold text-slate-600 uppercase tracking-wider">{group.title}</h2>
          </div>
          <div className="divide-y divide-slate-50">
            {group.links.map((link) => (
              <Link key={link.href} href={link.href}
                className="block px-4 py-3 hover:bg-slate-50 transition-colors group/link"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-sm font-medium text-slate-900 group-hover/link:text-indigo-600 transition-colors">{link.label}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{link.description}</p>
                  </div>
                  <ChevronRight size={14} className="text-slate-300 mt-1 group-hover/link:translate-x-0.5 transition-transform" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function AcademicPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-4xl mx-auto px-6 py-12">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-slate-900">Academic Setup</h1>
          <p className="text-sm text-slate-500 mt-1">Configure institutional master data</p>
        </div>
        <InstitutionalNavigation />
      </div>
    </div>
  );
}
