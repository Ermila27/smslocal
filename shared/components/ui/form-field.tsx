import * as React from 'react';
import { cn } from '@/lib/utils';
import { Label } from './label';
import { Input } from './input';
import { Textarea } from './textarea';

interface FormFieldProps {
  label?: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}

export function FormField({ label, error, required, children, className }: FormFieldProps) {
  return (
    <div className={cn('space-y-1.5', className)}>
      {label && (
        <Label required={required}>
          {label}
        </Label>
      )}
      {children}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

interface InputFieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  label?: string;
  error?: string;
  required?: boolean;
  onChange?: (value: string) => void;
}

export function InputField({ label, error, required, onChange, ...props }: InputFieldProps) {
  return (
    <FormField label={label} error={error} required={required}>
      <Input
        error={error}
        onChange={(e) => onChange?.(e.target.value)}
        {...props}
      />
    </FormField>
  );
}

interface TextareaFieldProps extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange'> {
  label?: string;
  error?: string;
  required?: boolean;
  onChange?: (value: string) => void;
}

export function TextareaField({ label, error, required, onChange, ...props }: TextareaFieldProps) {
  return (
    <FormField label={label} error={error} required={required}>
      <Textarea
        error={error}
        onChange={(e) => onChange?.(e.target.value)}
        {...props}
      />
    </FormField>
  );
}

export type { FormFieldProps, InputFieldProps, TextareaFieldProps };
