// core/errors.ts - Unified Error System
export type ErrorCode =
  | 'VALIDATION_ERROR'   // Input validation failures
  | 'NOT_FOUND'          // Resource not found
  | 'CONFLICT'           // Duplicate/uniqueness violations
  | 'FORBIDDEN'          // Permission denied
  | 'BUSINESS_RULE'      // Domain rule violations
  | 'DEPENDENCY_MISSING' // Required data not present
  | 'UNAUTHORIZED'       // Authentication required
  | 'INTERNAL_ERROR';    // Unexpected server errors

export interface AppErrorResult {
  code: ErrorCode;
  message: string;
  details?: unknown;
}

export class AppError extends Error {
  constructor(
    message: string,
    public code: ErrorCode = 'INTERNAL_ERROR',
    public userMessage?: string,
    public details?: unknown
  ) {
    super(message);
    this.name = 'AppError';
  }

  toResult(): AppErrorResult {
    return {
      code: this.code,
      message: this.userMessage ?? this.message,
      details: this.details,
    };
  }
}

export const handleError = (error: unknown): AppErrorResult => {
  console.error('[Error]', error);

  if (error instanceof AppError) {
    return error.toResult();
  }

  if (error instanceof Error) {
    const msg = error.message.toLowerCase();

    if (msg.includes('fetch failed') || msg.includes('network') || msg.includes('econnrefused') || msg.includes('enotfound') || msg.includes('etimedout')) {
      return {
        code: 'INTERNAL_ERROR',
        message: 'Unable to connect to the server. Please check your internet connection.',
      };
    }

    if (msg.includes('duplicate key') || msg.includes('unique constraint') || msg.includes('already exists') || msg.includes('already linked')) {
      return {
        code: 'CONFLICT',
        message: 'This record already exists. Please use a different name.',
      };
    }

    if (msg.includes('foreign key') || msg.includes('violates foreign key')) {
      return {
        code: 'FORBIDDEN',
        message: 'This action cannot be completed because the record is in use elsewhere.',
      };
    }

    if (msg.includes('not found')) {
      return {
        code: 'NOT_FOUND',
        message: 'The requested resource was not found.',
      };
    }

    return {
      code: 'INTERNAL_ERROR',
      message: error.message || 'An unexpected error occurred.',
    };
  }

  return {
    code: 'INTERNAL_ERROR',
    message: 'An unexpected error occurred. Please try again.',
  };
};

export const isAppError = (error: unknown, code?: ErrorCode): boolean => {
  if (error instanceof AppError) {
    return code ? error.code === code : true;
  }
  return false;
};

export const createError = {
  validation: (message: string, details?: unknown) =>
    new AppError(message, 'VALIDATION_ERROR', message, details),

  notFound: (resource: string) =>
    new AppError(`${resource} not found`, 'NOT_FOUND', `${resource} not found`),

  conflict: (message: string) =>
    new AppError(message, 'CONFLICT', message),

  forbidden: (message: string = 'You do not have permission to perform this action') =>
    new AppError(message, 'FORBIDDEN', message),

  businessRule: (message: string) =>
    new AppError(message, 'BUSINESS_RULE', message),

  unauthorized: (message: string = 'Authentication required') =>
    new AppError(message, 'UNAUTHORIZED', message),

  internal: (message: string = 'An unexpected error occurred') =>
    new AppError(message, 'INTERNAL_ERROR', message),
};

export const DEPENDENCY_ERRORS = {
  MISSING_ACADEMIC_SETUP: (missing: string[]) =>
    new AppError(
      `Missing required academic setup: ${missing.join(', ')}`,
      'DEPENDENCY_MISSING',
      `Please complete the following setup first: ${missing.join(', ')}`,
      { missing }
    ),
};
