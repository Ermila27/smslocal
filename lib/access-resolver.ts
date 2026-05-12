// ==================== TYPES ====================

export type Action = 'read' | 'create' | 'update' | 'delete';

export type AccessLevel = 'ALLOW' | 'WARN' | 'BLOCK';

export type Permission = {
  [K in Action]: AccessLevel | 'NONE';
};

// ==================== CORE RESOLVER ====================

export function resolveAccess(
  permission: Permission | undefined,
  action: Action
): AccessLevel {
  // If permission is undefined, block access
  if (!permission) {
    return 'BLOCK';
  }

  const level = permission[action];

  // 🚫 hard block
  if (level === 'NONE' || level === 'BLOCKED') {
    return 'BLOCK';
  }

  // ⚠ warning state
  if (level === 'WARN') {
    return 'WARN';
  }

  // ✅ allowed (FULL or equivalent)
  return 'ALLOW';
}
