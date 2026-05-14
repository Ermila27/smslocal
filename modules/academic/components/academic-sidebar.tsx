'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import {
  GraduationCap,
  BookOpen,
  ClipboardList,
  Calendar,
  Users,
  UserCheck,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';

const links = [
  { href: '/admin/academic/setup/grades', label: 'Grades', short: 'Gr', icon: GraduationCap },
  { href: '/admin/academic/setup/subjects', label: 'Subjects', short: 'Sb', icon: BookOpen },
  { href: '/admin/academic/setup/schemes', label: 'Schemes', short: 'As', icon: ClipboardList },
  { href: '/admin/academic/setup/years', label: 'Years', short: 'Yr', icon: Calendar },
  { href: '/admin/academic/staff', label: 'Staff', short: 'St', icon: Users },
  { href: '/admin/academic/students', label: 'Students', short: 'Sd', icon: UserCheck },
];

export function AcademicSidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + '/');

  return (
    <aside 
      className={`${collapsed ? 'w-[64px]' : 'w-[240px]'} shrink-0 border-r border-slate-200 bg-[#FCFCFD] flex flex-col transition-[width] duration-300 ease-in-out h-screen sticky top-0`}
    >
      {/* Header Area */}
      <div className={`h-14 flex items-center px-4 border-b border-slate-200/60 ${collapsed ? 'justify-center' : 'justify-between'}`}>
        {!collapsed && (
          <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">
            System Admin
          </span>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-1.5 rounded hover:bg-slate-200/50 text-slate-400 hover:text-slate-900 transition-colors cursor-pointer"
        >
          {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 space-y-1">
        {links.map((link) => {
          const Icon = link.icon;
          const active = isActive(link.href);
          
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`group relative flex items-center h-10 transition-all ${
                collapsed ? 'justify-center' : 'px-4'
              } ${
                active 
                  ? 'text-slate-950 font-semibold' 
                  : 'text-slate-500 hover:text-slate-950 hover:bg-slate-100/80'
              }`}
            >
              {/* Active Indicator Line */}
              {active && (
                <div className="absolute left-0 w-[3px] h-6 bg-slate-900 rounded-r-full" />
              )}

              <div className="relative flex items-center justify-center">
                <Icon className={`z-10 h-[18px] w-[18px] transition-transform ${active ? 'text-slate-950' : 'text-slate-400 group-hover:text-slate-600'} ${collapsed ? 'opacity-20' : ''}`} />
                
                {/* Text inside Icon when collapsed */}
                {collapsed && (
                  <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold tracking-tighter text-slate-900 uppercase">
                    {link.short}
                  </span>
                )}
              </div>

              {!collapsed && (
                <span className="ml-3 text-[13px] tracking-tight transition-opacity duration-200">
                  {link.label}
                </span>
              )}

              {/* Tooltip for collapsed state */}
              {collapsed && (
                <div className="fixed left-16 ml-2 px-2 py-1 bg-slate-900 text-white text-[11px] rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50">
                  {link.label}
                </div>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer / Context Info */}
      <div className="p-4 border-t border-slate-100">
        <div className={`flex items-center ${collapsed ? 'justify-center' : 'gap-3'}`}>
          <div className="w-2 h-2 rounded-full bg-emerald-500 ring-4 ring-emerald-50" />
          {!collapsed && <span className="text-[11px] font-medium text-slate-400 uppercase">System Online</span>}
        </div>
      </div>
    </aside>
  );
}