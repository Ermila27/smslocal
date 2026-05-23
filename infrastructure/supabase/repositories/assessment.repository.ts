// infrastructure/supabase/repositories/assessment.repository.ts
import { createSupabaseServerClient } from '../server';
import { IAssessmentRepository } from '@/modules/academic/repository/assessment.repository.interface';
import type {
  AssessmentScheme,
  AssessmentSchemeWithStats,
  SchemeComponent,
  CreateAssessmentSchemeDto,
  UpdateAssessmentSchemeDto,
  CreateSchemeComponentDto,
  UpdateSchemeComponentDto,
} from '@/modules/academic/types/academic.types';

export class AssessmentRepository implements IAssessmentRepository {
  private async getClient() {
    return createSupabaseServerClient();
  }

  async createScheme(dto: CreateAssessmentSchemeDto): Promise<AssessmentScheme> {
    const supabase = await this.getClient();
    const { data, error } = await supabase
      .from('assessment_schemes')
      .insert({ name: dto.name })
      .select()
      .single();

    if (error) throw new Error(`Failed to create scheme: ${error.message}`);
    return data;
  }

  async getAllSchemes(): Promise<AssessmentScheme[]> {
    const supabase = await this.getClient();
    const { data, error } = await supabase
      .from('assessment_schemes')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw new Error(`Failed to fetch schemes: ${error.message}`);
    return data || [];
  }

  async getAllSchemesWithStats(): Promise<AssessmentSchemeWithStats[]> {
    const supabase = await this.getClient();
    const { data, error } = await supabase
      .from('assessment_schemes')
      .select(`
        *,
        assessment_components (
          id,
          weight_percentage
        )
      `)
      .order('created_at', { ascending: false });

    if (error) throw new Error(`Failed to fetch schemes with stats: ${error.message}`);

    return (data || []).map((scheme) => {
      const components = scheme.assessment_components || [];
      const totalWeight = components.reduce((sum: number, c: { weight_percentage: number }) => sum + c.weight_percentage, 0);
      
      return {
        ...scheme,
        components_count: components.length,
        total_weight: totalWeight,
        is_complete: components.length > 0 && totalWeight === 100,
      } as AssessmentSchemeWithStats;
    });
  }

  async getSchemeById(schemeId: string): Promise<AssessmentScheme | null> {
    const supabase = await this.getClient();
    const { data, error } = await supabase
      .from('assessment_schemes')
      .select('*')
      .eq('id', schemeId)
      .single();

    if (error && error.code !== 'PGRST116') {
      throw new Error(`Failed to fetch scheme: ${error.message}`);
    }
    return data;
  }

  async getSchemeWithStats(schemeId: string): Promise<AssessmentSchemeWithStats | null> {
    const supabase = await this.getClient();
    const { data, error } = await supabase
      .from('assessment_schemes')
      .select(`
        *,
        assessment_components (
          id,
          weight_percentage
        )
      `)
      .eq('id', schemeId)
      .single();

    if (error && error.code !== 'PGRST116') {
      throw new Error(`Failed to fetch scheme: ${error.message}`);
    }

    if (!data) return null;

    const components = data.assessment_components || [];
    const totalWeight = components.reduce((sum: number, c: { weight_percentage: number }) => sum + c.weight_percentage, 0);

    return {
      ...data,
      components_count: components.length,
      total_weight: totalWeight,
      is_complete: components.length > 0 && totalWeight === 100,
    } as AssessmentSchemeWithStats;
  }

  async updateScheme(dto: UpdateAssessmentSchemeDto): Promise<AssessmentScheme> {
    const supabase = await this.getClient();
    const updates: Partial<Pick<AssessmentScheme, 'name' | 'is_active' | 'updated_at'>> = {};
    if (dto.name !== undefined) updates.name = dto.name;
    if (dto.is_active !== undefined) updates.is_active = dto.is_active;
    updates.updated_at = new Date().toISOString();

    const { data, error } = await supabase
      .from('assessment_schemes')
      .update(updates)
      .eq('id', dto.scheme_id)
      .select()
      .single();

    if (error) throw new Error(`Failed to update scheme: ${error.message}`);
    return data;
  }

  async toggleSchemeStatus(schemeId: string): Promise<AssessmentScheme> {
    const supabase = await this.getClient();
    const scheme = await this.getSchemeById(schemeId);
    if (!scheme) throw new Error('Scheme not found');

    const { data, error } = await supabase
      .from('assessment_schemes')
      .update({ 
        is_active: !scheme.is_active,
        updated_at: new Date().toISOString()
      })
      .eq('id', schemeId)
      .select()
      .single();

    if (error) throw new Error(`Failed to toggle scheme status: ${error.message}`);
    return data;
  }

  async deleteScheme(schemeId: string): Promise<void> {
    const supabase = await this.getClient();
    const { error } = await supabase
      .from('assessment_schemes')
      .delete()
      .eq('id', schemeId);

    if (error) throw new Error(`Failed to delete scheme: ${error.message}`);
  }

  async checkSchemeUsage(schemeId: string): Promise<{ inUse: boolean; reason?: string }> {
    const supabase = await this.getClient();
    
    // Check if scheme is assigned to any subjects
    const { data: mappings, error } = await supabase
      .from('grade_subject_schemes')
      .select('id')
      .eq('scheme_id', schemeId)
      .limit(1);

    if (error) {
      throw new Error(`Failed to check scheme usage: ${error.message}`);
    }

    if (mappings && mappings.length > 0) {
      return { inUse: true, reason: 'Scheme is already mapped to one or more subjects' };
    }

    return { inUse: false };
  }

  async createComponent(dto: CreateSchemeComponentDto): Promise<SchemeComponent> {
    const supabase = await this.getClient();
    const { data, error } = await supabase
      .from('assessment_components')
      .insert({
        scheme_id: dto.scheme_id,
        label: dto.label,
        max_mark: dto.max_mark || 100,
        weight_percentage: dto.weight_percentage,
      })
      .select()
      .single();

    if (error) throw new Error(`Failed to create component: ${error.message}`);
    return data;
  }

  async getComponentsByScheme(schemeId: string): Promise<SchemeComponent[]> {
    const supabase = await this.getClient();
    const { data, error } = await supabase
      .from('assessment_components')
      .select('*')
      .eq('scheme_id', schemeId)
      .order('created_at', { ascending: true });

    if (error) throw new Error(`Failed to fetch components: ${error.message}`);
    return data || [];
  }

  async updateComponent(dto: UpdateSchemeComponentDto): Promise<SchemeComponent> {
    const supabase = await this.getClient();
    const updates: Partial<Pick<SchemeComponent, 'label' | 'max_mark' | 'weight_percentage' | 'updated_at'>> = {};
    if (dto.label !== undefined) updates.label = dto.label;
    if (dto.max_mark !== undefined) updates.max_mark = dto.max_mark;
    if (dto.weight_percentage !== undefined) updates.weight_percentage = dto.weight_percentage;
    updates.updated_at = new Date().toISOString();

    const { data, error } = await supabase
      .from('assessment_components')
      .update(updates)
      .eq('id', dto.component_id)
      .select()
      .single();

    if (error) throw new Error(`Failed to update component: ${error.message}`);
    return data;
  }

  async deleteComponent(componentId: string): Promise<void> {
    const supabase = await this.getClient();
    const { error } = await supabase
      .from('assessment_components')
      .delete()
      .eq('id', componentId);

    if (error) throw new Error(`Failed to delete component: ${error.message}`);
  }

  async getComponentWithStats(componentId: string): Promise<SchemeComponent | null> {
    const supabase = await this.getClient();
    const { data, error } = await supabase
      .from('assessment_components')
      .select('*')
      .eq('id', componentId)
      .single();

    if (error && error.code !== 'PGRST116') {
      throw new Error(`Failed to fetch component: ${error.message}`);
    }
    return data;
  }
}
