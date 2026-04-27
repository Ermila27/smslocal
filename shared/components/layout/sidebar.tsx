'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { 
  LayoutDashboard, Users, GraduationCap, BookOpen, 
  Settings, ChevronLeft, ChevronRight, FileText,
  UserCheck, LucideIcon 
} from 'lucide-react';

interface NavItem {
  name: string;
  href: string;
  icon: LucideIcon;
  exact?: boolean;
}

const NAVIGATION: Record<string, NavItem[]> = {
  admin: [
    { name: 'Dashboard', href: '/admin', icon: LayoutDashboard, exact: true },
    { name: 'Assignments', href: '/admin/assignments', icon: UserCheck },
    { name: 'Staff', href: '/admin/staff', icon: Users },
    { name: 'Students', href: '/admin/students', icon: GraduationCap },
    { name: 'Academic', href: '/admin/academic', icon: BookOpen },
    // { name: 'Reports', href: '/admin/reports', icon: FileText },
    { name: 'Settings', href: '/admin/settings', icon: Settings },
  ],
};

export const Sidebar = ({ 
  collapsed, 
  onToggle, 
  role 
}: { 
  collapsed: boolean; 
  onToggle: () => void; 
  role: string 
}) => {
  const pathname = usePathname();
  const items = NAVIGATION[role] || [];

  return (
    <aside className={cn(
      "flex flex-col h-screen border-r border-slate-200 bg-slate-50 transition-all duration-300 relative",
      collapsed ? "w-16" : "w-64"
    )}>
      {/* Header - Sharp and clean */}
      <div className="h-14 flex items-center px-6 border-b border-slate-200 shrink-0 bg-white">
        <span className="font-bold text-slate-800 text-base tracking-tight truncate">
          {collapsed ? 'W' : 'Werty Tech'}
        </span>
      </div>

      {/* Navigation - System list style */}
      <nav className="flex-1 py-4">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = item.exact ? pathname === item.href : pathname.startsWith(item.href);

          return (
            <Link 
              key={item.href} 
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-6 py-3 transition-colors border-l-4 relative group",
                isActive 
                  ? "bg-white border-blue-600 text-blue-700 font-semibold" 
                  : "border-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {!collapsed && <span className="text-sm">{item.name}</span>}
              
              {/* Tooltip for collapsed state */}
              {collapsed && (
                <div className="absolute left-full ml-2 bg-slate-800 text-white px-2 py-1 rounded text-xs opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50 whitespace-nowrap shadow-lg">
                  {item.name}
                </div>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer Toggle */}
      <div className="border-t border-slate-200 p-2 bg-white">
        <button 
          onClick={onToggle}
          className="w-full flex items-center justify-center p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>
    </aside>
  );
};