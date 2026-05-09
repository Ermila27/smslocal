// infrastructure/supabase/repositories/academic.repository.ts
import { createSupabaseServerClient } from "../server";
import { IAcademicRepository } from "@/modules/academic/repository/academic.repository.interface";
import type {
  AcademicYear,
  Term,
  TermStatus,
  Grade,
  GradeWithStats,
  Section,
  SectionWithStats,
  CreateAcademicYearDto,
  CreateTermDto,
  CreateGradeDto,
  CreateSectionDto,
} from "@/modules/academic/types/academic.types";

export class AcademicRepository implements IAcademicRepository {
  private async getClient() {
    return createSupabaseServerClient();
  }

  // ====================== Academic Year ======================

  async createAcademicYear(dto: CreateAcademicYearDto): Promise<AcademicYear> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("academic_years")
      .insert({
        label: dto.label,
        status: 'PLANNING',
        is_current: false,
      })
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        throw new Error(`Academic year ${dto.label} already exists`);
      }
      throw new Error(`Failed to create academic year: ${error.message}`);
    }

    return data as AcademicYear;
  }

  async getAllAcademicYears(): Promise<AcademicYear[]> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("academic_years")
      .select("*")
      .order("label", { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch academic years: ${error.message}`);
    }

    return (data ?? []) as AcademicYear[];
  }

  async getCurrentAcademicYear(): Promise<AcademicYear | null> {
    const supabase = await this.getClient();

    // First try by status='ACTIVE', fallback to is_current
    const { data, error } = await supabase
      .from("academic_years")
      .select("*")
      .eq("status", "ACTIVE")
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to fetch current academic year: ${error.message}`);
    }

    // If no active status, try is_current (backwards compatibility)
    if (!data) {
      const { data: fallbackData, error: fallbackError } = await supabase
        .from("academic_years")
        .select("*")
        .eq("is_current", true)
        .maybeSingle();
      
      if (!fallbackError) {
        return fallbackData as AcademicYear | null;
      }
    }

    return data as AcademicYear | null;
  }

  async getAcademicYearById(id: string): Promise<AcademicYear | null> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("academic_years")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to fetch academic year: ${error.message}`);
    }

    return data as AcademicYear | null;
  }

  async transitionAcademicYearStatus(yearId: string, newStatus: string): Promise<void> {
    const supabase = await this.getClient();
    const { error } = await supabase.rpc('transition_academic_year_status', { 
      p_year_id: yearId,
      p_new_status: newStatus 
    });
    if (error) {
      throw new Error(error.message);
    }
  }

  async setAcademicYearStatus(yearId: string, status: string): Promise<void> {
    await this.transitionAcademicYearStatus(yearId, status);
  }

  // ====================== Term ======================

  async createTerm(dto: CreateTermDto): Promise<Term> {
    const supabase = await this.getClient();

    // Call DB function for validation - strict mode, no fallback
    const result = await supabase.rpc('create_term', {
      p_academic_year_id: dto.academic_year_id,
      p_term_number: dto.term_number,
    });

    // Always show DB function error if present
    if (result.error) {
      throw new Error(result.error.message);
    }

    if (!result.data) {
      throw new Error('DB function create_term returned no ID. Please ensure migration is applied.');
    }

    const newId = result.data as string;

    // Fetch created term
    const { data, error } = await supabase
      .from("terms")
      .select()
      .eq("id", newId)
      .single();

    if (error) throw new Error(`Failed to fetch created term: ${error.message}`);
    if (!data) throw new Error("Term was created but could not be fetched");

    return data as Term;
  }

  async getTermsByAcademicYear(academicYearId: string): Promise<Term[]> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("terms")
      .select("*")
      .eq("academic_year_id", academicYearId)
      .order("term_number");

    if (error) throw new Error(`Failed to fetch terms: ${error.message}`);

    return (data ?? []) as Term[];
  }

  async getAllTerms(): Promise<Term[]> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("terms")
      .select("*")
      .order("academic_year_id")
      .order("term_number");

    if (error) throw new Error(`Failed to fetch terms: ${error.message}`);

    return (data ?? []) as Term[];
  }

  async updateTermStatus(termId: string, status: Term["status"]): Promise<Term> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("terms")
      .update({ status })
      .eq("id", termId)
      .select()
      .single();

    if (error) throw new Error(`Failed to update term status: ${error.message}`);
    if (!data) throw new Error("No term returned");

    return data as Term;
  }

  async transitionTermStatus(termId: string, newStatus: string): Promise<void> {
    const supabase = await this.getClient();

    // Call DB function - strict, no fallback
    const { error } = await supabase.rpc('transition_term_status', {
      p_term_id: termId,
      p_new_status: newStatus,
    } as any);
    
    if (error) {
      throw new Error(error.message);
    }
  }

  // ====================== Grade ======================

  async createGrade(dto: CreateGradeDto): Promise<Grade> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("grades")
      .insert({
        level_name: dto.level_name,
        education_level: dto.education_level, // optional
        display_order: dto.display_order ?? 0,
      })
      .select()
      .single();

    if (error) throw new Error(`Failed to create grade: ${error.message}`);
    if (!data) throw new Error("No grade returned");

    return data as Grade;
  }

  async getAllGrades(): Promise<Grade[]> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("grades")
      .select("*")
      .order("display_order");

    if (error) throw new Error(`Failed to fetch grades: ${error.message}`);

    return (data ?? []) as Grade[];
  }

  // ====================== Section ======================

  async createSection(dto: CreateSectionDto): Promise<Section> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("sections")
      .insert({
        academic_year_id: dto.academic_year_id,
        grade_id: dto.grade_id,
        label: dto.label,
        max_capacity: dto.max_capacity ?? 50,
      })
      .select()
      .single();

    if (error) throw new Error(`Failed to create section: ${error.message}`);
    if (!data) throw new Error("No section returned");

    return data as Section;
  }

  async getSectionsByGrade(gradeId: string, yearId?: string): Promise<Section[]> {
    const supabase = await this.getClient();

    let query = supabase
      .from("sections")
      .select("*")
      .eq("grade_id", gradeId);

    if (yearId) {
      query = query.eq("academic_year_id", yearId);
    }

    const { data, error } = await query.order("label");

    if (error) throw new Error(`Failed to fetch sections: ${error.message}`);

    return (data ?? []) as Section[];
  }

  async getSectionWithStats(sectionId: string): Promise<SectionWithStats | null> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("section_status_summary")
      .select("*")
      .eq("section_id", sectionId)
      .maybeSingle();

    if (error) throw new Error(`Failed to fetch section stats: ${error.message}`);
    return data as SectionWithStats | null;
  }

  async getTermById(termId: string): Promise<Term | null> {
    const supabase = await this.getClient();
    const { data, error } = await supabase
      .from("terms")
      .select("*")
      .eq("id", termId)
      .maybeSingle();
    if (error) throw new Error(`Failed to fetch term: ${error.message}`);
    return data as Term | null;
  }

  async getGradeById(gradeId: string): Promise<Grade | null> {
    const supabase = await this.getClient();
    const { data, error } = await supabase
      .from("grades")
      .select("*")
      .eq("id", gradeId)
      .maybeSingle();
    if (error) throw new Error(`Failed to fetch grade: ${error.message}`);
    return data as Grade | null;
  }
  async getGradesWithStats(yearId?: string): Promise<GradeWithStats[]> {
    const supabase = await this.getClient();
    
    // Use the RPC function for accurate counts across academic years
    const { data, error } = await supabase.rpc('fn_get_grades_stats', {
      p_year_id: yearId || undefined
    } as any);

    if (error) {
      console.warn('RPC fn_get_grades_stats failed, falling back to basic grades list:', error);
      const { data: fallbackGrades, error: fallbackError } = await supabase
        .from("grades")
        .select("*")
        .order("display_order");
        
      if (fallbackError) throw new Error(`Failed to fetch grades: ${fallbackError.message}`);
      
      return (fallbackGrades ?? []).map(g => ({
        ...(g as Grade),
        sections_count: 0,
        students_count: 0,
        is_configured: false,
      }));
    }
    
    return (data || []) as unknown as GradeWithStats[];
  }

  async getGradeWithStats(gradeId: string, yearId?: string): Promise<GradeWithStats | null> {
    const all = await this.getGradesWithStats(yearId);
    return all.find(g => g.id === gradeId) || null;
  }

  async updateGrade(gradeId: string, levelName: string): Promise<Grade> {
    const supabase = await this.getClient();
    const { data, error } = await supabase
      .from("grades")
      .update({ level_name: levelName })
      .eq("id", gradeId)
      .select()
      .single();
    if (error) throw new Error(`Failed to update grade: ${error.message}`);
    return data as Grade;
  }

  async toggleGradeStatus(gradeId: string): Promise<Grade> {
    const supabase = await this.getClient();
    const { data, error } = await supabase
      .from("grades")
      .select("*")
      .eq("id", gradeId)
      .maybeSingle();
    if (error || !data) throw new Error("Grade not found");
    const newStatus = !data.is_active;
    const { data: updated, error: toggleError } = await supabase
      .from("grades")
      .update({ is_active: newStatus })
      .eq("id", gradeId)
      .select()
      .single();
    if (toggleError) throw new Error(`Failed to toggle grade status: ${toggleError.message}`);
    return updated as Grade;
  }

  async deleteGrade(gradeId: string): Promise<void> {
    const supabase = await this.getClient();
    const { error } = await supabase
      .from("grades")
      .update({ is_active: false })
      .eq("id", gradeId);
    if (error) throw new Error(`Failed to delete grade: ${error.message}`);
  }

  async gradeHasAssignments(gradeId: string): Promise<boolean> {
    return false;
  }

  async getSectionById(sectionId: string): Promise<Section | null> {
    const supabase = await this.getClient();
    const { data, error } = await supabase
      .from("sections")
      .select("*")
      .eq("id", sectionId)
      .maybeSingle();
    if (error) throw new Error(`Failed to fetch section: ${error.message}`);
    return data as Section | null;
  }

  async getGradeSubjectById(gradeSubjectId: string): Promise<{
    id: string;
    grade_id: string;
    subject_id: string;
    academic_year_id: string;
    is_active: boolean;
    subject_name?: string;
    grade_name?: string;
  } | null> {
    const supabase = await this.getClient();
    
    const { data, error } = await supabase
      .from("grade_subject_schemes")
      .select(`
        id,
        grade_id,
        subject_id,
        academic_year_id,
        is_active,
        subjects!inner (name),
        grades!inner (level_name)
      `)
      .eq("id", gradeSubjectId)
      .maybeSingle();

    if (error || !data) return null;

    return {
      id: data.id,
      grade_id: data.grade_id,
      subject_id: data.subject_id,
      academic_year_id: data.academic_year_id,
      is_active: data.is_active ?? false,
      subject_name: data.subjects?.name,
      grade_name: data.grades?.level_name,
    };
  }

  // ====================== Dependency Checks ======================

  async checkSetupDependencies(yearId: string): Promise<{
    hasTerms: boolean;
    hasGrades: boolean;
    hasSubjects: boolean;
    hasSchemes: boolean;
    hasMappings: boolean;
    hasSections: boolean;
    missing: string[];
  }> {
    const supabase = await this.getClient();
    
    const [terms, grades, subjects, schemes, mappings, sections] = await Promise.all([
      supabase.from('terms').select('id', { count: 'exact', head: true }).eq('academic_year_id', yearId),
      supabase.from('grades').select('id', { count: 'exact', head: true }),
      supabase.from('subjects').select('id', { count: 'exact', head: true }).eq('is_active', true),
      supabase.from('assessment_schemes').select('id', { count: 'exact', head: true }),
      supabase.from('grade_subject_schemes').select('id', { count: 'exact', head: true }),
      supabase.from('sections').select('id', { count: 'exact', head: true }),
    ]);

    const hasTerms = (terms.count ?? 0) > 0;
    const hasGrades = (grades.count ?? 0) > 0;
    const hasSubjects = (subjects.count ?? 0) > 0;
    const hasSchemes = (schemes.count ?? 0) > 0;
    const hasMappings = (mappings.count ?? 0) > 0;
    const hasSections = (sections.count ?? 0) > 0;

    const missing: string[] = [];
    if (!hasTerms) missing.push('terms');
    if (!hasGrades) missing.push('grades');
    if (!hasSubjects) missing.push('subjects');
    if (!hasSchemes) missing.push('schemes');
    if (!hasMappings) missing.push('mappings');
    if (!hasSections) missing.push('sections');

    return { hasTerms, hasGrades, hasSubjects, hasSchemes, hasMappings, hasSections, missing };
  }

  async hasTerms(yearId: string): Promise<boolean> {
    const supabase = await this.getClient();
    const { count } = await supabase.from('terms').select('id', { count: 'exact', head: true }).eq('academic_year_id', yearId);
    return (count ?? 0) > 0;
  }

  async hasGrades(): Promise<boolean> {
    const supabase = await this.getClient();
    const { count } = await supabase.from('grades').select('id', { count: 'exact', head: true });
    return (count ?? 0) > 0;
  }

  async hasSubjects(): Promise<boolean> {
    const supabase = await this.getClient();
    const { count } = await supabase.from('subjects').select('id', { count: 'exact', head: true }).eq('is_active', true);
    return (count ?? 0) > 0;
  }

  async hasSchemes(): Promise<boolean> {
    const supabase = await this.getClient();
    const { count } = await supabase.from('assessment_schemes').select('id', { count: 'exact', head: true });
    return (count ?? 0) > 0;
  }

  async hasMappings(): Promise<boolean> {
    const supabase = await this.getClient();
    const { count } = await supabase.from('grade_subject_schemes').select('id', { count: 'exact', head: true });
    return (count ?? 0) > 0;
  }

  async hasSections(yearId: string): Promise<boolean> {
    const supabase = await this.getClient();
    const { count } = await supabase.from('sections').select('id', { count: 'exact', head: true });
    return (count ?? 0) > 0;
  }
}
