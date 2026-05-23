// core/types/action-result.types.ts

import type { AppErrorResult } from '@/core/errors';

export type ActionResult<T = unknown> = {
  success: boolean;

  data?: T;

  message?: string;

  error?: AppErrorResult;
};