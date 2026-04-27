'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { 
  ChevronLeft, 
  ChevronRight, 
  GraduationCap,
  Calendar,
  Layers,
  BookOpen,
  FileText,
  Users,
  TrendingUp,
  Settings,
  LayoutGrid,
} from 'lucide-react';

interface BreadcrumbItem {
  label: string;
  href?: string;
  icon?: React.ElementType;
}

function getBreadcrumbs(pathname: string): BreadcrumbItem[] {
  const parts = pathname.split('/').filter(Boolean);
  const breadcrumbs: BreadcrumbItem[] = [
    { label: 'Admin', href: '/admin', icon: LayoutGrid },
  ];

  if (parts.includes('academic')) {
    breadcrumbs.push({ label: 'Academic', href: '/admin/academic', icon: GraduationCap });
    
    if (parts.includes('setup')) {
      breadcrumbs.push({ label: 'Setup', href: '/admin/academic/setup' });
      
      if (parts.includes('years')) {
        breadcrumbs.push({ label: 'Years', href: '/admin/academic/setup/years', icon: Calendar });
      } else if (parts.includes('terms')) {
        breadcrumbs.push({ label: 'Terms', href: '/admin/academic/setup/terms', icon: Calendar });
      } else if (parts.includes('subjects')) {
        breadcrumbs.push({ label: 'Subjects', href: '/admin/academic/setup/subjects', icon: BookOpen });
      }
    } else if (parts.includes('structure')) {
      breadcrumbs.push({ label: 'Structure', href: '/admin/academic/structure' });
      
      if (parts.includes('grades')) {
        breadcrumbs.push({ label: 'Grades', href: '/admin/academic/structure/grades', icon: Layers });
      } else if (parts.includes('sections')) {
        breadcrumbs.push({ label: 'Sections', href: '/admin/academic/structure/sections', icon: Users });
      }
    } else if (parts.includes('assessments')) {
      breadcrumbs.push({ label: 'Assessments', href: '/admin/academic/assessments' });
      
      if (parts.includes('schemes')) {
        breadcrumbs.push({ label: 'Schemes', href: '/admin/academic/assessments/schemes', icon: FileText });
      }
    } else if (parts.includes('curriculum')) {
      breadcrumbs.push({ label: 'Curriculum', href: '/admin/academic/curriculum' });
      
      if (parts.includes('grade-subjects')) {
        breadcrumbs.push({ label: 'Grade-Subjects', href: '/admin/academic/curriculum/grade-subjects', icon: TrendingUp });
      }
    }
  } else if (parts.includes('students')) {
    breadcrumbs.push({ label: 'Students', href: '/admin/students', icon: Users });
    
    if (parts.includes('new')) {
      breadcrumbs.push({ label: 'Register', href: '/admin/students/new' });
    } else if (parts.includes('enrollments')) {
      breadcrumbs.push({ label: 'Enrollments', href: '/admin/students/enrollments' });
    }
  } else if (parts.includes('staff')) {
    breadcrumbs.push({ label: 'Staff', href: '/admin/staff', icon: Users });
  } else if (parts.includes('assignments')) {
    breadcrumbs.push({ label: 'Assignments', href: '/admin/assignments', icon: TrendingUp });
  }

  return breadcrumbs;
}

function getSectionTitle(pathname: string): string {
  if (pathname.includes('/academic/setup/years')) return 'Academic Years';
  if (pathname.includes('/academic/setup/terms')) return 'Academic Terms';
  if (pathname.includes('/academic/setup/subjects')) return 'Subject Catalog';
  if (pathname.includes('/academic/structure/grades')) return 'Grade Levels';
  if (pathname.includes('/academic/structure/sections')) return 'Class Sections';
  if (pathname.includes('/academic/assessments/schemes')) return 'Assessment Schemes';
  if (pathname.includes('/academic/curriculum/grade-subjects')) return 'Curriculum Mapping';
  if (pathname.includes('/students')) return 'Student Management';
  if (pathname.includes('/staff')) return 'Staff Registry';
  if (pathname.includes('/assignments')) return 'Staff Assignments';
  if (pathname.includes('/academic')) return 'Academic Management';
  return 'Admin';
}

export interface AdminPageHeaderProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  children?: React.ReactNode;
}

export function AdminPageHeader({ title, description, actions, children }: AdminPageHeaderProps) {
  const pathname = usePathname();
  const breadcrumbs = getBreadcrumbs(pathname);
  const sectionTitle = getSectionTitle(pathname);
  
  const backHref = breadcrumbs.length > 1 
    ? breadcrumbs[breadcrumbs.length - 2].href || '/admin'
    : '/admin';

  return (
    <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="px-6 py-4">
        {/* Breadcrumbs */}
        <nav className="flex items-center gap-1 text-[11px] text-slate-500 mb-3">
          {breadcrumbs.map((crumb, index) => (
            <React.Fragment key={index}>
              {index > 0 && <ChevronRight className="h-3 w-3 text-slate-300" />}
              {crumb.href && index < breadcrumbs.length - 1 ? (
                <Link href={crumb.href} className="hover:text-indigo-600 transition-colors">
                  {crumb.label}
                </Link>
              ) : (
                <span className={index === breadcrumbs.length - 1 ? 'text-slate-700 font-medium' : ''}>
                  {crumb.label}
                </span>
              )}
            </React.Fragment>
          ))}
        </nav>

        {/* Header Row */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link 
              href={backHref}
              className="group flex items-center justify-center w-9 h-9 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <ChevronLeft className="h-5 w-5 text-slate-400 group-hover:text-indigo-600" />
            </Link>
            
            <div className="flex items-center gap-2">
              {children}
              <h1 className="text-[15px] font-bold text-slate-900">{title}</h1>
            </div>
          </div>

          {actions && (
            <div className="flex items-center gap-2">
              {actions}
            </div>
          )}
        </div>

        {/* Description */}
        {description && (
          <p className="text-[12px] text-slate-500 mt-1 ml-12">{description}</p>
        )}
      </div>
    </div>
  );
}

export function AdminPageContent({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <main className={cn("p-6", className)}>
      {children}
    </main>
  );
}