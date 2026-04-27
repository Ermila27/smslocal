'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { 
  ChevronLeft, 
  ChevronRight, 
  RefreshCw,
  Calendar,
  BookOpen,
  Layers,
  Users,
  FileText,
  TrendingUp,
  Settings,
  LayoutGrid,
} from 'lucide-react';

// ==========================================
// BREADCRUMB CONFIGURATION
// ==========================================

interface BreadcrumbItem {
  label: string;
  href?: string;
}

export const ROUTE_CONFIG: Record<string, { 
  breadcrumb: BreadcrumbItem[]; 
  title: string;
  description?: string;
  icon?: string; // lucide icon name
}> = {
  '/admin/academic/setup/years': {
    breadcrumb: [
      { label: 'Admin', href: '/admin' },
      { label: 'Academic', href: '/admin/academic' },
      { label: 'Years' },
    ],
    title: 'Academic Years',
    description: 'Create and manage academic cycles',
    icon: 'Calendar',
  },
  '/admin/academic/setup/terms': {
    breadcrumb: [
      { label: 'Admin', href: '/admin' },
      { label: 'Academic', href: '/admin/academic' },
      { label: 'Terms' },
    ],
    title: 'Academic Terms',
    description: 'Define semesters, trimesters, or quarters',
    icon: 'Calendar',
  },
  '/admin/academic/setup/subjects': {
    breadcrumb: [
      { label: 'Admin', href: '/admin' },
      { label: 'Academic', href: '/admin/academic' },
      { label: 'Subjects' },
    ],
    title: 'Subject Catalog',
    description: 'Master list of subjects offered',
    icon: 'BookOpen',
  },
  '/admin/academic/structure/grades': {
    breadcrumb: [
      { label: 'Admin', href: '/admin' },
      { label: 'Academic', href: '/admin/academic' },
      { label: 'Grades' },
    ],
    title: 'Grade Levels',
    description: 'KG through Grade 12 structure',
    icon: 'Layers',
  },
  '/admin/academic/structure/sections': {
    breadcrumb: [
      { label: 'Admin', href: '/admin' },
      { label: 'Academic', href: '/admin/academic' },
      { label: 'Sections' },
    ],
    title: 'Class Sections',
    description: 'Grade sections (A, B, C, etc.)',
    icon: 'Users',
  },
  '/admin/academic/assessments/schemes': {
    breadcrumb: [
      { label: 'Admin', href: '/admin' },
      { label: 'Academic', href: '/admin/academic' },
      { label: 'Schemes' },
    ],
    title: 'Assessment Schemes',
    description: 'Grading policies and weight distributions',
    icon: 'FileText',
  },
  '/admin/academic/curriculum/grade-subjects': {
    breadcrumb: [
      { label: 'Admin', href: '/admin' },
      { label: 'Academic', href: '/admin/academic' },
      { label: 'Curriculum' },
    ],
    title: 'Curriculum Mapping',
    description: 'Link grades to subjects with schemes',
    icon: 'TrendingUp',
  },
  '/admin/students/new': {
    breadcrumb: [
      { label: 'Admin', href: '/admin' },
      { label: 'Students' },
      { label: 'Register' },
    ],
    title: 'Student Registration',
    icon: 'Users',
  },
  '/admin/students': {
    breadcrumb: [
      { label: 'Admin', href: '/admin' },
      { label: 'Students' },
    ],
    title: 'Student Management',
    icon: 'Users',
  },
  '/admin/staff': {
    breadcrumb: [
      { label: 'Admin', href: '/admin' },
      { label: 'Staff' },
    ],
    title: 'Staff Registry',
    icon: 'Users',
  },
  '/admin/assignments': {
    breadcrumb: [
      { label: 'Admin', href: '/admin' },
      { label: 'Assignments' },
    ],
    title: 'Staff Assignments',
    icon: 'TrendingUp',
  },
};

function getRouteConfig(pathname: string) {
  for (const [route, config] of Object.entries(ROUTE_CONFIG)) {
    if (pathname.startsWith(route)) {
      return config;
    }
  }
  return null;
}

function getBackHref(pathname: string): string {
  const config = getRouteConfig(pathname);
  if (config) {
    for (let i = config.breadcrumb.length - 2; i >= 0; i--) {
      if (config.breadcrumb[i].href) {
        return config.breadcrumb[i].href!;
      }
    }
  }
  return '/admin';
}

// ==========================================
// COMPONENTS
// ==========================================

const ICONS: Record<string, React.ElementType> = {
  Calendar,
  BookOpen,
  Layers,
  Users,
  FileText,
  TrendingUp,
  Settings,
  LayoutGrid,
};

function getIcon(iconName?: string) {
  if (!iconName) return null;
  const Icon = ICONS[iconName];
  return Icon ? <Icon className="h-5 w-5" /> : null;
}

// ==========================================
// COMPONENTS
// ==========================================

export interface SharedPageHeaderProps {
  title?: string;
  description?: string;
  icon?: string;
  actions?: React.ReactNode;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  className?: string;
}

export function SharedPageHeader({ 
  title,
  description,
  icon,
  actions,
  onRefresh,
  isRefreshing,
  className 
}: SharedPageHeaderProps) {
  const pathname = usePathname();
  const config = getRouteConfig(pathname);
  const backHref = getBackHref(pathname);
  
  const displayTitle = title || config?.title || 'Page';
  const displayDescription = description || config?.description;
  const displayIcon = icon || config?.icon;

  return (
    <div className={cn("bg-white border-b border-slate-200 px-6 py-4", className)}>
      {/* Breadcrumbs */}
      {config && (
        <nav className="flex items-center gap-1 text-[11px] text-slate-500 mb-3">
          {config.breadcrumb.map((crumb, index) => (
            <React.Fragment key={index}>
              {index > 0 && <ChevronRight className="h-3 w-3 text-slate-300" />}
              {crumb.href ? (
                <Link href={crumb.href} className="hover:text-indigo-600 transition-colors">
                  {crumb.label}
                </Link>
              ) : (
                <span className={index === config.breadcrumb.length - 1 ? 'text-slate-700 font-medium' : ''}>
                  {crumb.label}
                </span>
              )}
            </React.Fragment>
          ))}
        </nav>
      )}
      
      {/* Header Row */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link 
            href={backHref}
            className="group flex items-center justify-center w-9 h-9 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <ChevronLeft className="h-5 w-5 text-slate-400 group-hover:text-indigo-600" />
          </Link>
          
          {displayIcon && (
            <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600">
              {getIcon(displayIcon)}
            </div>
          )}
          
          <div>
            <h1 className="text-[15px] font-bold text-slate-900">{displayTitle}</h1>
            {displayDescription && (
              <p className="text-[12px] text-slate-500 mt-0.5">{displayDescription}</p>
            )}
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {onRefresh && (
            <button 
              onClick={onRefresh}
              disabled={isRefreshing}
              className="p-2 rounded-lg hover:bg-slate-100 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={cn("h-4 w-4 text-slate-500", isRefreshing && "animate-spin")} />
            </button>
          )}
          {actions}
        </div>
      </div>
    </div>
  );
}

export function SharedPageContent({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <main className={cn("p-6", className)}>
      {children}
    </main>
  );
}

export function SharedCard({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("bg-white border border-slate-200 rounded-xl", className)}>
      {children}
    </div>
  );
}

export function SharedCardHeader({ title, actions, className }: { title: string; actions?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-center justify-between px-4 py-3 border-b border-slate-100", className)}>
      <h2 className="text-[13px] font-bold text-slate-700">{title}</h2>
      {actions}
    </div>
  );
}

export function SharedCardBody({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("p-4", className)}>
      {children}
    </div>
  );
}