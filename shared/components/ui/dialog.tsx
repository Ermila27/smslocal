'use client';

import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  className?: string;
  footer?: React.ReactNode; // ERPs always have specific footer actions
}

export function Dialog({ open, onClose, title, children, className = '', footer }: DialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    if (open) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop: Faded grey is more professional than black/blur */}
      <div className="absolute inset-0 bg-slate-900/20" onClick={onClose} />
      
      {/* Container: Sharp edges, thin border */}
      <div 
        ref={dialogRef}
        className={`relative bg-white w-full max-w-lg border border-slate-300 shadow-lg flex flex-col max-h-[90vh] ${className}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header: Dense, clear */}
        <div className="flex items-center justify-between px-4 py-3 border-b bg-slate-50/50">
          <h2 className="text-sm font-bold text-slate-800 uppercase tracking-tight">{title}</h2>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-800 hover:bg-slate-200 rounded transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        
        {/* Content: High density */}
        <div className="p-4 overflow-y-auto text-sm text-slate-600 leading-relaxed">
          {children}
        </div>

        {/* Footer: Action-oriented */}
        {footer && (
          <div className="px-4 py-3 border-t bg-slate-50 flex items-center justify-end gap-2">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}