// modules/launch-center/store/launch-center.store.ts

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AcademicYear } from '@/modules/academic/types/academic.types';

interface LaunchCenterState {
  // UI intent only
  viewingYearId: string | null;
  isHydrated: boolean;
  
  // optional cache (for dropdown, UX)
  allYears: AcademicYear[];
}

interface LaunchCenterActions {
  setViewingYearId: (id: string | null) => void;
  setAllYears: (years: AcademicYear[]) => void;
  markHydrated: () => void;
  reset: () => void;
}

type Store = LaunchCenterState & LaunchCenterActions;

export const useLaunchCenterStore = create<Store>()(
  persist(
    (set, get) => ({
      // ================= STATE =================
      viewingYearId: null,
      isHydrated: false,
      allYears: [],

      // ================= ACTIONS =================

      markHydrated: () => set({ isHydrated: true }),

      setViewingYearId: (id) => {
        set({ viewingYearId: id });
      },

      setAllYears: (years) => {
        const { viewingYearId } = get();
        
        // 🚫 prevent invalid selected year
        const isValid = years.some((y) => y.id === viewingYearId);
        
        set({
          allYears: years,
          viewingYearId: isValid ? viewingYearId : null,
        });
      },

      reset: () => {
        set({
          viewingYearId: null,
          allYears: [],
          isHydrated: false,
        });
      },
    }),
    {
      name: 'smslocal-academic-year',
      // Only persist viewingYearId — allYears and isHydrated come from API
      partialize: (state) => ({ viewingYearId: state.viewingYearId }),
    }
  )
);
