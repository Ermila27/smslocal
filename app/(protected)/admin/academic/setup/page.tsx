import Link from 'next/link';
import { ArrowLeft, Calendar, BookOpen, BookMarked, ChevronRight } from 'lucide-react';

const SETUP_ITEMS = [
  { name: 'Academic Years', desc: 'Define cycle timelines and current year', href: '/admin/academic/setup/years', icon: Calendar },
  { name: 'Terms', desc: 'Manage term structures for selected year', href: '/admin/academic/setup/terms', icon: BookOpen },
  { name: 'Subjects', desc: 'Global master subject catalog', href: '/admin/academic/setup/subjects', icon: BookMarked },
];

export default function SetupIndexPage() {
  return (
    <div className="bg-slate-50 min-h-screen p-8">
      {/* Back Navigation */}
      <div className="mb-8">
        <Link href="/admin/academic" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700">
          <ArrowLeft className="h-4 w-4" />
          Back to Academic
        </Link>
      </div>

      {/* Header */}
      <div className="mb-8">
        <h1 className="text-xl font-bold text-slate-800 tracking-tight">Setup</h1>
        <p className="text-sm text-slate-500 mt-1">Master data configuration - rarely changed</p>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-4xl">
        {SETUP_ITEMS.map((item) => (
          <Link key={item.href} href={item.href} className="group">
            <div className="bg-white border border-slate-200 p-5 flex items-start gap-4 transition-all hover:border-blue-400 hover:shadow-sm">
              <div className="p-2 bg-slate-50 text-slate-600 group-hover:bg-blue-50 group-hover:text-blue-600 border border-slate-100">
                <item.icon className="h-6 w-6" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-slate-800 group-hover:text-blue-700">{item.name}</h3>
                <p className="text-sm text-slate-500 mt-0.5">{item.desc}</p>
              </div>
              <ChevronRight className="h-5 w-5 text-slate-300 group-hover:text-blue-400" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
