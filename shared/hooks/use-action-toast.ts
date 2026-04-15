// shared/hooks/use-action-toast.ts
'use client';

import { toast } from 'sonner';
import type { AppErrorResult } from '@/core/errors';

export interface ActionResult<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: AppErrorResult | string;
}

export function useActionToast() {
  const handleAction = async <T>(
    action: () => Promise<ActionResult<T>>,
    options?: {
      successMessage?: string;
      errorTitle?: string;
    }
  ): Promise<ActionResult<T>> => {
    const result = await action();

    if (result.success) {
      toast.success(options?.successMessage || result.message || 'Success', {
        description: result.data ? undefined : result.message,
      });
    } else {
      const error = result.error;
      const errorMessage = typeof error === 'string' ? error : error?.message || 'An error occurred';
      const errorCode = typeof error === 'string' ? undefined : error?.code;

      toast.error(options?.errorTitle || 'Error', {
        description: errorMessage,
      });
    }

    return result;
  };

  const promiseToast = <T>(
    promise: () => Promise<T>,
    messages: {
      loading: string;
      success: string | ((data: T) => string);
      error: string | ((error: unknown) => string);
    }
  ) => {
    return toast.promise(promise(), messages);
  };

  return { handleAction, promiseToast };
}
