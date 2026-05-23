import { cache } from 'react';
import { AcademicService } from '../service/academic.service';
import { AcademicRepository } from '@/infrastructure/supabase/repositories/academic.repository';
import type { AcademicYear } from '../types/academic.types';

const repository = new AcademicRepository();
const service = new AcademicService(repository);

export interface AcademicShellData {
  allYears: AcademicYear[];
  currentYear: AcademicYear | null;
}

export const getAcademicShellData = cache(async (): Promise<AcademicShellData> => {
  const allYears = await service.getAllAcademicYears();
  const currentYear = allYears.find(y => y.is_current) ?? null;
  return { allYears, currentYear };
});
