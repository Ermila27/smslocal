// modules/academic/repository/assessment.repository.interface.ts
import type {
  AssessmentScheme,
  AssessmentSchemeWithStats,
  SchemeComponent,
  CreateAssessmentSchemeDto,
  UpdateAssessmentSchemeDto,
  CreateSchemeComponentDto,
  UpdateSchemeComponentDto,
} from '../types/academic.types';

export interface IAssessmentRepository {
  // ====================== Assessment Schemes ======================
  createScheme(dto: CreateAssessmentSchemeDto): Promise<AssessmentScheme>;
  getAllSchemes(): Promise<AssessmentScheme[]>;
  getAllSchemesWithStats(): Promise<AssessmentSchemeWithStats[]>;
  getSchemeById(schemeId: string): Promise<AssessmentScheme | null>;
  getSchemeWithStats(schemeId: string): Promise<AssessmentSchemeWithStats | null>;
  updateScheme(dto: UpdateAssessmentSchemeDto): Promise<AssessmentScheme>;
  toggleSchemeStatus(schemeId: string): Promise<AssessmentScheme>;
  deleteScheme(schemeId: string): Promise<void>;
  checkSchemeUsage(schemeId: string): Promise<{ inUse: boolean; reason?: string }>;

  // ====================== Scheme Components ======================
  createComponent(dto: CreateSchemeComponentDto): Promise<SchemeComponent>;
  getComponentsByScheme(schemeId: string): Promise<SchemeComponent[]>;
  updateComponent(dto: UpdateSchemeComponentDto): Promise<SchemeComponent>;
  deleteComponent(componentId: string): Promise<void>;
  getComponentWithStats(componentId: string): Promise<SchemeComponent | null>;
}
