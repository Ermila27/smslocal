import { create } from 'zustand';

// ==================== STORE INTERFACE ====================

interface LaunchCenterState {
  // Pure UI Context
  viewingYearId: string | null;
  
  // UI state
  isLoading: boolean;
  error: string | null;
}

interface LaunchCenterActions {
  setViewingYearId: (id: string | null) => void;
  
  // UI state management
  setLoading: (v: boolean) => void;
  setError: (e: string | null) => void;
  
  // Reset
  reset: () => void;
}

type StoreType = LaunchCenterState & LaunchCenterActions;

// ==================== STORE ====================

export const useLaunchCenterStore = create<StoreType>()((set) => ({
  // Pure UI Context (Default)
  viewingYearId: null,
  
  // UI state
  isLoading: false,
  error: null,

  // ========== ACTIONS ==========

  setViewingYearId: (id) => set({ viewingYearId: id }),

  setLoading: (v) => set({ isLoading: v }),
  setError: (e) => set({ error: e }),

  // ========== RESET ==========

  reset: () =>
    set({
      viewingYearId: null,
      isLoading: false,
      error: null,
    }),
}));

// ==================== CONVENIENCE HOOKS ====================

export function useViewingYearId() {
  return useLaunchCenterStore((s) => s.viewingYearId);
}

// Keep constants for reference if needed
export const YearPhase = {
  PLANNING: 'PLANNING',
  REGISTRATION: 'REGISTRATION',
  ACTIVE: 'ACTIVE',
  FINALIZED: 'FINALIZED',
  ARCHIVED: 'ARCHIVED',
} as const;
export type YearPhase = typeof YearPhase[keyof typeof YearPhase];