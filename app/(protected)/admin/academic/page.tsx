import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

function InstitutionalNavigation() {
  const groups = [
    {
      title: 'Institutional Setup',
      links: [
        { href: '/admin/academic/setup/grades', label: 'Grades', description: 'Define grade levels and education structure' },
        { href: '/admin/academic/setup/subjects', label: 'Subjects', description: 'Manage subject catalog' },
        { href: '/admin/academic/setup/schemes', label: 'Assessment Schemes', description: 'Configure grading models' },
        { href: '/admin/academic/setup/years', label: 'Academic Years', description: 'Manage year lifecycle and terms' },
        { href: '/admin/academic/staff', label: 'Staff', description: 'Manage teachers, admins, and registrars' },
        { href: '/admin/academic/students', label: 'Students', description: 'Register and manage student records' },
      ],
    },
  ];

  return (
    <div className="border rounded-md overflow-hidden" style={{ borderColor: 'var(--color-border)' }}>
      <div className="divide-y" style={{ borderColor: 'var(--color-border)' }}>
        {groups.map((group) => (
          <div key={group.title}>
            <div className="px-4 py-2" style={{ backgroundColor: 'rgba(0, 0, 0, 0.02)' }}>
              <h2 className="text-xs font-medium uppercase tracking-wider" style={{ color: 'var(--color-sidebar-text)' }}>
                {group.title}
              </h2>
            </div>
            <div className="divide-y" style={{ borderColor: 'var(--color-border)' }}>
              {group.links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="flex items-center justify-between px-4 py-3 transition-colors hover:bg-slate-50 group"
                >
                  <div>
                    <p className="text-sm font-medium" style={{ color: 'var(--color-foreground)' }}>
                      {link.label}
                    </p>
                    <p className="text-xs" style={{ color: 'var(--color-sidebar-text)' }}>
                      {link.description}
                    </p>
                  </div>
                  <ChevronRight size={14} className="text-slate-300 transition-transform group-hover:translate-x-0.5" />
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AcademicPage() {
  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--color-background)' }}>
      <div className="max-w-3xl mx-auto px-6 py-10">
        <div className="mb-6">
          <h1 className="text-xl font-semibold" style={{ color: 'var(--color-foreground)' }}>
            Academic Setup
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--color-sidebar-text)' }}>
            Configure institutional master data
          </p>
        </div>
        <InstitutionalNavigation />
      </div>
    </div>
  );
}