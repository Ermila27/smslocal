import type { AccessLevel } from './access-resolver';

export type ActionState = {
  disabled: boolean;
  tone: 'default' | 'warning' | 'blocked';
  message?: string;
};

export function buildActionState(
  level: AccessLevel,
  config?: {
    warnMessage?: string;
    blockMessage?: string;
  }
): ActionState {
  switch (level) {
    case 'BLOCK':
      return {
        disabled: true,
        tone: 'blocked',
        message:
          config?.blockMessage ??
          'This action is not allowed in the current state.',
      };

    case 'WARN':
      return {
        disabled: false,
        tone: 'warning',
        message:
          config?.warnMessage ??
          'This action is allowed but may not be recommended.',
      };

    case 'ALLOW':
    default:
      return {
        disabled: false,
        tone: 'default',
      };
  }
}