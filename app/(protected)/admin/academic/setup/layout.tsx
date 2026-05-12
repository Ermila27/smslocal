'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const tabs = [
  { label: 'Grades', href: '/admin/academic/setup/grades' },
  { label: 'Subjects', href: '/admin/academic/setup/subjects' },
  { label: 'Assessment Schemes', href: '/admin/academic/setup/schemes' },
  { label: 'Academic Years', href: '/admin/academic/setup/years' },
];

export default function SetupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="flex flex-col">
      <nav className="border-b px-6">
        <div className="flex gap-6 -mb-px">
          {tabs.map(tab => {
            const isActive = pathname === tab.href || pathname.startsWith(tab.href + '/');
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`py-3 text-sm font-medium border-b-2 transition-colors ${
                  isActive
                    ? 'border-indigo-600 text-indigo-600'
                    : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700'
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>
      </nav>
      <div className="px-6 py-4">
        {children}
      </div>
    </div>
  );
}
