// lib/route-resolver.ts

import { ROUTE_META, type RouteMeta } from '@/modules/academic/config/route-meta';

// ==================== RESOLVER ====================

export function resolveRouteMeta(pathname: string): RouteMeta | null {
  // 1. exact match (fast path)
  if (ROUTE_META[pathname]) {
    return ROUTE_META[pathname];
  }

  // 2. controlled prefix match (nested routes)
  const match = Object.keys(ROUTE_META).find((route) =>
    pathname === route || pathname.startsWith(route + '/')
  );

  if (match) {
    return ROUTE_META[match];
  }

  // 3. safe fallback
  return null;
}