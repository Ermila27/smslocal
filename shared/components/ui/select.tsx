'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SelectContextValue {
  value: string;
  onValueChange: (value: string) => void;
  open: boolean;
  setOpen: (open: boolean) => void;
  items: Map<string, string>;
  registerItem: (value: string, label: string) => void;
  unregisterItem: (value: string) => void;
  activeIndex: number;
  setActiveIndex: (index: number) => void;
}

const SelectContext = React.createContext<SelectContextValue | undefined>(undefined);

function useSelectContext() {
  const context = React.useContext(SelectContext);
  if (!context) {
    throw new Error('Select components must be used within a Select');
  }
  return context;
}

export interface SelectProps {
  value?: string;
  onValueChange?: (value: string) => void;
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
}

function Select({ value = '', onValueChange, children, className, disabled }: SelectProps) {
  const [open, setOpen] = React.useState(false);
  const [activeIndex, setActiveIndex] = React.useState(-1);
  const itemsRef = React.useRef<Map<string, string>>(new Map());

  const handleValueChange = (newValue: string) => {
    onValueChange?.(newValue);
    setOpen(false);
  };

  const registerItem = React.useCallback((val: string, label: string) => {
    itemsRef.current.set(val, label);
  }, []);

  const unregisterItem = React.useCallback((val: string) => {
    itemsRef.current.delete(val);
  }, []);

  return (
    <SelectContext.Provider
      value={{
        value,
        onValueChange: handleValueChange,
        open,
        setOpen,
        items: itemsRef.current,
        registerItem,
        unregisterItem,
        activeIndex,
        setActiveIndex,
      }}
    >
      <div className={cn('relative', className)}>
        {disabled && <div className="pointer-events-none absolute inset-0 z-10 opacity-50" />}
        {children}
      </div>
    </SelectContext.Provider>
  );
}

interface SelectTriggerProps {
  children?: React.ReactNode;
  className?: string;
}

function SelectTrigger({ children, className }: SelectTriggerProps) {
  const { open, setOpen } = useSelectContext();

  return (
    <button
      type="button"
      className={cn(
        'flex h-10 w-full items-center justify-between rounded-lg border border-input bg-background px-3 py-2 text-sm ring-offset-background',
        'focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
        'disabled:cursor-not-allowed disabled:opacity-50',
        'hover:bg-accent hover:text-accent-foreground',
        'transition-colors',
        className
      )}
      onClick={() => setOpen(!open)}
      aria-expanded={open}
      aria-haspopup="listbox"
    >
      <span>
        {children || <span className="text-muted-foreground">Select...</span>}
      </span>
      <ChevronDown
        className={cn(
          'h-4 w-4 opacity-50 transition-transform duration-200',
          open && 'rotate-180'
        )}
      />
    </button>
  );
}

interface SelectValueProps {
  placeholder?: string;
  children?: React.ReactNode;
}

function SelectValue({ placeholder, children }: SelectValueProps) {
  const { value, items } = useSelectContext();
  const label = items.get(value);
  const display = children || label || value;

  if (!value) {
    return <span className="text-muted-foreground">{placeholder}</span>;
  }

  return <>{display}</>;
}

interface SelectContentProps {
  children: React.ReactNode;
  className?: string;
  align?: 'start' | 'end' | 'center';
}

function SelectContent({ children, className, align = 'start' }: SelectContentProps) {
  const { open, setOpen, activeIndex, setActiveIndex } = useSelectContext();
  const triggerRef = React.useRef<HTMLElement | null>(null);
  const contentRef = React.useRef<HTMLDivElement>(null);
  const itemRefs = React.useRef<(HTMLElement | null)[]>([]);
  const [position, setPosition] = React.useState<{ top: number; left: number; width: number } | null>(null);

  React.useEffect(() => {
    if (open) {
      const id = setTimeout(() => {
        const el = document.querySelector('[aria-expanded="true"]') as HTMLElement;
        triggerRef.current = el;
        if (el) {
          const rect = el.getBoundingClientRect();
          setPosition({
            top: rect.bottom + 4,
            left: align === 'end' ? rect.right - rect.width : rect.left,
            width: align === 'center' ? Math.max(rect.width, 200) : rect.width,
          });
        }
      }, 0);
      return () => clearTimeout(id);
    } else {
      setPosition(null);
    }
  }, [open, align]);

  React.useEffect(() => {
    if (!open) {
      setActiveIndex(-1);
    }
  }, [open, setActiveIndex]);

  React.useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const items = contentRef.current?.querySelectorAll('[role="option"]');
      if (!items?.length) return;

      switch (e.key) {
        case 'ArrowDown': {
          e.preventDefault();
          const next = activeIndex < items.length - 1 ? activeIndex + 1 : 0;
          setActiveIndex(next);
          (items[next] as HTMLElement)?.scrollIntoView({ block: 'nearest' });
          break;
        }
        case 'ArrowUp': {
          e.preventDefault();
          const prev = activeIndex > 0 ? activeIndex - 1 : items.length - 1;
          setActiveIndex(prev);
          (items[prev] as HTMLElement)?.scrollIntoView({ block: 'nearest' });
          break;
        }
        case 'Enter':
        case ' ': {
          e.preventDefault();
          if (activeIndex >= 0 && activeIndex < items.length) {
            (items[activeIndex] as HTMLElement)?.click();
          }
          break;
        }
        case 'Escape': {
          e.preventDefault();
          setOpen(false);
          triggerRef.current?.focus();
          break;
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, activeIndex, setActiveIndex, setOpen]);

  React.useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        contentRef.current &&
        !contentRef.current.contains(event.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open, setOpen]);

  React.useEffect(() => {
    if (open) {
      itemRefs.current = [];
    }
  }, [open]);

  if (!open) return null;

  const content = (
    <div
      ref={contentRef}
      role="listbox"
      className={cn(
        'max-h-60 overflow-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-lg',
        'animate-in fade-in-0 zoom-in-95',
        className
      )}
      style={
        position
          ? { position: 'fixed', top: position.top, left: position.left, width: position.width, zIndex: 9999 }
          : undefined
      }
    >
      {children}
    </div>
  );

  if (typeof window === 'undefined') return null;
  return createPortal(content, document.body);
}

interface SelectItemProps {
  value: string;
  children: React.ReactNode;
  label?: string;
  disabled?: boolean;
  className?: string;
}

function SelectItem({ value, children, label: labelProp, disabled, className }: SelectItemProps) {
  const { value: selectedValue, onValueChange, open, setOpen, registerItem, unregisterItem, activeIndex, setActiveIndex } = useSelectContext();
  const isSelected = selectedValue === value;
  const ref = React.useRef<HTMLButtonElement>(null);
  const itemIndex = React.useRef(-1);

  React.useEffect(() => {
    const label = labelProp ?? (typeof children === 'string' ? children : value);
    registerItem(value, label);
    return () => unregisterItem(value);
  }, [value, children, labelProp, registerItem, unregisterItem]);

  return (
    <button
      ref={ref}
      type="button"
      role="option"
      aria-selected={isSelected}
      className={cn(
        'relative flex w-full cursor-pointer select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none',
        'hover:bg-accent hover:text-accent-foreground',
        'focus-visible:bg-accent focus-visible:text-accent-foreground',
        disabled && 'cursor-not-allowed opacity-50',
        isSelected && 'bg-accent text-accent-foreground',
        className
      )}
      onClick={() => {
        if (!disabled) {
          onValueChange(value);
          setOpen(false);
        }
      }}
      tabIndex={-1}
      disabled={disabled}
    >
      {isSelected && <Check className="absolute left-2 h-4 w-4" />}
      <span className={cn(!isSelected && 'pl-6')}>{children}</span>
    </button>
  );
}

export { Select, SelectTrigger, SelectValue, SelectContent, SelectItem };
