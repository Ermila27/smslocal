// modules/academic/service/assessment.service.ts
import type { IAssessmentRepository } from '@/modules/academic/repository/assessment.repository.interface';
import type {
  AssessmentScheme,
  AssessmentSchemeWithStats,
  SchemeComponent,
  CreateAssessmentSchemeDto,
  UpdateAssessmentSchemeDto,
  CreateSchemeComponentDto,
  UpdateSchemeComponentDto,
} from '@/modules/academic/types/academic.types';

export class AssessmentService {
  private repository: IAssessmentRepository;

  constructor(repository: IAssessmentRepository) {
    this.repository = repository;
  }

  async createScheme(dto: CreateAssessmentSchemeDto): Promise<AssessmentScheme> {
    if (!dto.name || dto.name.trim().length === 0) {
      throw new Error('Scheme name is required');
    }
    return this.repository.createScheme({ name: dto.name.trim() });
  }

  async getAllSchemes(): Promise<AssessmentScheme[]> {
    return this.repository.getAllSchemes();
  }

  async getAllSchemesWithStats(): Promise<AssessmentSchemeWithStats[]> {
    return this.repository.getAllSchemesWithStats();
  }

  async getSchemeById(schemeId: string): Promise<AssessmentScheme | null> {
    return this.repository.getSchemeById(schemeId);
  }

  async getSchemeWithStats(schemeId: string): Promise<AssessmentSchemeWithStats | null> {
    return this.repository.getSchemeWithStats(schemeId);
  }

  async updateScheme(dto: UpdateAssessmentSchemeDto): Promise<AssessmentScheme> {
    if (dto.name !== undefined && dto.name.trim().length === 0) {
      throw new Error('Scheme name cannot be empty');
    }
    return this.repository.updateScheme(dto);
  }

  async toggleSchemeStatus(schemeId: string): Promise<AssessmentScheme> {
    const scheme = await this.repository.getSchemeById(schemeId);
    if (!scheme) throw new Error('Scheme not found');

    // If deactivating, check if it's in use
    if (scheme.is_active) {
      const usage = await this.repository.checkSchemeUsage(schemeId);
      if (usage.inUse) {
        throw new Error(`Cannot deactivate scheme: ${usage.reason}`);
      }
    }

    return this.repository.toggleSchemeStatus(schemeId);
  }

  async deleteScheme(schemeId: string): Promise<void> {
    const usage = await this.repository.checkSchemeUsage(schemeId);
    if (usage.inUse) {
      throw new Error(`Business Logic Error: ${usage.reason}`);
    }
    return this.repository.deleteScheme(schemeId);
  }

  async createComponent(dto: CreateSchemeComponentDto): Promise<SchemeComponent> {
    if (!dto.label || dto.label.trim().length === 0) {
      throw new Error('Component label is required');
    }
    if (dto.weight_percentage < 0 || dto.weight_percentage > 100) {
      throw new Error('Weight percentage must be between 0 and 100');
    }

    const usage = await this.repository.checkSchemeUsage(dto.scheme_id);
    if (usage.inUse) {
      throw new Error(`Business Logic Error: ${usage.reason}`);
    }

    const existingComponents = await this.repository.getComponentsByScheme(dto.scheme_id);
    const currentTotal = existingComponents.reduce((sum, c) => sum + c.weight_percentage, 0);
    const newTotal = currentTotal + dto.weight_percentage;

    if (newTotal > 100) {
      throw new Error(
        `Cannot add component. Current total: ${currentTotal}%. Adding ${dto.weight_percentage}% would exceed 100%.`
      );
    }

    return this.repository.createComponent(dto);
  }

  async getComponentsByScheme(schemeId: string): Promise<SchemeComponent[]> {
    return this.repository.getComponentsByScheme(schemeId);
  }

  async updateComponent(dto: UpdateSchemeComponentDto): Promise<SchemeComponent> {
    if (dto.label !== undefined && dto.label.trim().length === 0) {
      throw new Error('Component label cannot be empty');
    }
    if (dto.weight_percentage !== undefined && (dto.weight_percentage < 0 || dto.weight_percentage > 100)) {
      throw new Error('Weight percentage must be between 0 and 100');
    }

    if (dto.weight_percentage !== undefined) {
      const component = await this.repository.getComponentWithStats(dto.component_id);
      if (!component) throw new Error('Component not found');

      const usage = await this.repository.checkSchemeUsage(component.scheme_id);
      if (usage.inUse) {
        throw new Error(`Business Logic Error: ${usage.reason}`);
      }

      const allComponents = await this.repository.getComponentsByScheme(component.scheme_id);
      const currentTotal = allComponents.reduce((sum, c) => sum + c.weight_percentage, 0);
      const newTotal = currentTotal - component.weight_percentage + dto.weight_percentage;

      if (newTotal > 100) {
        throw new Error(
          `Cannot update component. New total would be ${newTotal}%, which exceeds 100%.`
        );
      }
    }

    return this.repository.updateComponent(dto);
  }

  async deleteComponent(componentId: string): Promise<void> {
    const component = await this.repository.getComponentWithStats(componentId);
    if (!component) throw new Error('Component not found');

    const usage = await this.repository.checkSchemeUsage(component.scheme_id);
    if (usage.inUse) {
      throw new Error(`Business Logic Error: ${usage.reason}`);
    }

    return this.repository.deleteComponent(componentId);
  }

  async getSchemeWithComponents(schemeId: string): Promise<{
    scheme: AssessmentSchemeWithStats | null;
    components: SchemeComponent[];
    currentTotal: number;
    remainingWeight: number;
    isLocked: boolean;
  }> {
    const [scheme, components, usage] = await Promise.all([
      this.repository.getSchemeWithStats(schemeId),
      this.repository.getComponentsByScheme(schemeId),
      this.repository.checkSchemeUsage(schemeId)
    ]);

    const currentTotal = components.reduce((sum, c) => sum + c.weight_percentage, 0);

    return {
      scheme,
      components,
      currentTotal,
      remainingWeight: 100 - currentTotal,
      isLocked: usage.inUse,
    };
  }
}
