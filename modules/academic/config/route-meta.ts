// modules/academic/config/route-meta.ts
// SMART: Derives from MODULE_RULES (single source of truth)

import type { Resource } from './academic.config';
import { MODULE_RULES } from './academic.config';

export interface RouteMeta {
  resource?: Resource;
  requiresYear: boolean; // Derived from MODULE_RULES scope
  path: string;
}

// Define routes with their resource
const ROUTE_DEFINITIONS: Array<{ path: string; resource: Resource }> = [
  // GLOBAL (no year required)
  { path: '/admin/academic/structure/grades', resource: 'grades' },
  { path: '/admin/academic/setup/subjects', resource: 'subjects' },
  { path: '/admin/academic/assessments/schemes', resource: 'schemes' },

  // YEAR-BOUND (year required)
  { path: '/admin/academic/setup/years', resource: 'terms' },
  // Mappings is embedded inside grade detail: Grades → [Grade] → Subjects
  // Tile links to the grades list; user selects a grade to manage its curriculum
  { path: '/admin/academic/structure/grades', resource: 'mappings' },
  { path: '/admin/students/new', resource: 'registration' },
]; 

// Derive requiresYear from MODULE_RULES (single source of truth)
export const ROUTE_META: Record<string, RouteMeta> = ROUTE_DEFINITIONS.reduce(
  (acc, { path, resource }) => {
    const rule = MODULE_RULES[resource];
    acc[path] = {
      resource,
      requiresYear: rule?.scope === 'YEAR', // Derived, not hardcoded
      path,
    };
    return acc;
  },
  {} as Record<string, RouteMeta>
);

// Helper: Get route by resource (what you asked for earlier)
export function getRouteByResource(resource: Resource): RouteMeta | undefined {
  return Object.values(ROUTE_META).find(r => r.resource === resource);
}