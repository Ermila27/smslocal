'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { createAssessmentSchemeAction } from '@/modules/academic/actions/assessment.actions';
import { Plus, Loader2, X } from 'lucide-react';

export function CreateSchemeDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || submitting) return;
    setSubmitting(true);
    const res = await createAssessmentSchemeAction({ name: name.trim() });
    if (res.success && res.data) {
      toast.success('Scheme created');
      setOpen(false);
      setName('');
      router.push(`/admin/academic/setup/schemes/${(res.data as { id: string }).id}`);
    } else {
      toast.error(res.error?.message || 'Failed to create scheme');
      setSubmitting(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-all cursor-pointer shadow-sm active:scale-95"
      >
        <Plus className="h-3.5 w-3.5" />
        Create Scheme
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md" onClick={() => setOpen(false)} />
          <div className="relative w-full max-w-[400px] bg-white rounded-2xl shadow-2xl border border-white/20 overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">New Scheme</h3>
                <p className="text-xs text-slate-500 font-medium mt-0.5">Define a new grading framework</p>
              </div>
              <button onClick={() => setOpen(false)} className="p-2 hover:bg-slate-50 rounded-full transition-colors cursor-pointer text-slate-400">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  Scheme Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Primary Assessment Framework"
                  autoFocus
                  className="w-full h-11 bg-slate-50 border border-slate-200 rounded-xl px-4 text-sm font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-slate-900/5 focus:border-slate-900 outline-none transition-all"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="flex-1 h-10 text-xs font-bold text-slate-500 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!name.trim() || submitting}
                  className="flex-1 h-10 flex items-center justify-center gap-2 bg-slate-900 text-white text-xs font-bold rounded-xl hover:bg-slate-800 disabled:opacity-50 transition-all cursor-pointer disabled:cursor-not-allowed active:scale-95"
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
