'use client';

import { useRouter } from 'next/navigation';
import { logoutAction } from '@/modules/auth/actions/auth.actions';
import { LogOut, GraduationCap } from 'lucide-react';
import type { AuthenticatedUser } from '@/modules/auth/types/auth.types';

export function TeacherNav({ staff }: { staff: AuthenticatedUser }) {
  const router = useRouter();

  const handleLogout = async () => {
    await logoutAction();
    router.replace('/login');
    router.refresh();
  };

  return (
    <nav className="sticky top-0 z-[100] w-full border-b border-slate-200/60 bg-white/80 backdrop-blur-md">
      <div className="max-w-[1600px] mx-auto px-6">
        <div className="flex items-center justify-between h-14">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-indigo-600" />
            <span className="text-sm font-bold text-slate-800">Grading Workspace</span>
          </div>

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
              <LogOut className="h-3.5 w-3.5 text-slate-400 group-hover:text-red-500 transition-colors cursor-pointer" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
