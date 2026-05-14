'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LayoutDashboard, Settings, ClipboardCheck, LogOut, ChevronDown } from 'lucide-react';
import { logoutAction } from '@/modules/auth/actions/auth.actions';
import type { AuthenticatedUser } from '@/modules/auth/types/auth.types';

export function AdminNav({ staff }: { staff: AuthenticatedUser }) {
  const pathname = usePathname();
  const router = useRouter();

  const links = [
    { href: '/admin', label: 'Dashboard', icon: LayoutDashboard, exact: true },
    { href: '/admin/academic', label: 'Academic Setup', icon: Settings },
    { href: '/admin/operations', label: 'Operations', icon: ClipboardCheck },
  ];

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname.startsWith(href);

  const handleLogout = async () => {
    await logoutAction();
    router.replace('/login');
    router.refresh();
  };

  return (
    <nav className="sticky top-0 z-[100] w-full border-b border-slate-200/60 bg-white/80 backdrop-blur-md">
      <div className="max-w-[1400px] mx-auto px-6">
        <div className="flex items-center justify-between h-14">
          
          {/* Left: Navigation */}
          <div className="flex items-center gap-8">
            {/* Optional: Add a small logo mark here if needed */}
            <div className="flex items-center gap-1">
              {links.map((link) => {
                const Icon = link.icon;
                const active = isActive(link.href, link.exact);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`relative flex items-center gap-2 px-3 py-2 text-[13px] font-medium transition-all duration-200 group ${
                      active
                        ? 'text-indigo-600'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${active ? 'text-indigo-600' : 'text-slate-400 group-hover:text-slate-600'}`} />
                    {link.label}
                    
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Right: User Profile & Actions */}
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-3 pl-6 border-l border-slate-100">
              <div className="flex flex-col items-end">
                <span className="text-[13px] font-semibold text-slate-700 leading-none">
                  {staff.fullName}
                </span>
                <span className="text-[11px] text-slate-400 font-medium uppercase tracking-wider mt-1">
                  {staff.role}
                </span>
              </div>
              
              <div className="h-8 w-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 text-xs font-bold">
                {staff.fullName.charAt(0)}
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="group flex items-center gap-2 px-3 py-1.5 rounded-md text-[13px] font-medium text-slate-500 hover:text-red-600 hover:bg-red-50/50 transition-all cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5 text-slate-400 group-hover:text-red-500 transition-colors  cursor-pointer" />
              <span>Sign out</span>
            </button>
          </div>
          
        </div>
      </div>
    </nav>
  );
}