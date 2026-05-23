// infrastructure/supabase/repositories/academic.repository.ts

import { createSupabaseServerClient } from "../server";

import type { IAcademicRepository } from "@/modules/academic/repository/academic.repository.interface";

import type {
  AcademicYear,
  Term,
  Grade,
  Section,
  GradeSubjectScheme,
} from "@/infrastructure/supabase/database.types";

import type {
  CreateAcademicYearDto,
  CreateTermDto,
  CreateGradeDto,
  CreateSectionDto,
  UpdateGradeDto,
  UpdateSectionDto,
} from "@/modules/academic/types";

import type {
  AcademicPhase,
  TermStatus,
} from "@/modules/academic/types/academic.types";

export class AcademicRepository implements IAcademicRepository {
  private async getClient() {
    return createSupabaseServerClient();
  }

  // ======================================================
  // ACADEMIC YEARS
  // ======================================================

  async createAcademicYear(
    dto: CreateAcademicYearDto
  ): Promise<AcademicYear> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("academic_years")
      .insert({
        label: dto.label,
        status: "PLANNING",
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

  async getAcademicYearById(
    yearId: string
  ): Promise<AcademicYear | null> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("academic_years")
      .select("*")
      .eq("id", yearId)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to fetch academic year: ${error.message}`);
    }

    return data as AcademicYear | null;
  }

  async getCurrentAcademicYear(): Promise<AcademicYear | null> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("academic_years")
      .select("*")
      .eq("is_current", true)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to fetch current academic year: ${error.message}`);
    }

    return data as AcademicYear | null;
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

  async transitionAcademicYearStatus(
    yearId: string,
    status: AcademicPhase
  ): Promise<AcademicYear> {
    const supabase = await this.getClient();

    const { error } = await supabase.rpc("transition_academic_year_status", {
      p_year_id: yearId,
      p_new_status: status,
    });

    if (error) {
      throw new Error(error.message);
    }

    const { data, error: fetchError } = await supabase
      .from("academic_years")
      .select("*")
      .eq("id", yearId)
      .single();

    if (fetchError) {
      throw new Error(`Failed to fetch updated year: ${fetchError.message}`);
    }

    return data as AcademicYear;
  }

  // ======================================================
  // TERMS
  // ======================================================

  async createTerm(dto: CreateTermDto): Promise<Term> {
    const supabase = await this.getClient();

    const result = await supabase.rpc("create_term", {
      p_academic_year_id: dto.academic_year_id,
      p_term_number: dto.term_number,
    });

    if (result.error) {
      throw new Error(result.error.message);
    }

    if (!result.data) {
      throw new Error("create_term returned no ID");
    }

    const newId = result.data as string;

    if (dto.start_date || dto.end_date) {
      const updates: { start_date?: string; end_date?: string } = {};
      if (dto.start_date) updates.start_date = dto.start_date;
      if (dto.end_date) updates.end_date = dto.end_date;

      const { error: updateError } = await supabase
        .from("terms")
        .update(updates)
        .eq("id", newId);

      if (updateError) {
        throw new Error(`Failed to set term dates: ${updateError.message}`);
      }
    }

    const { data, error } = await supabase
      .from("terms")
      .select("*")
      .eq("id", newId)
      .single();

    if (error) {
      throw new Error(`Failed to fetch created term: ${error.message}`);
    }

    return data as Term;
  }

  async getTermById(termId: string): Promise<Term | null> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("terms")
      .select("*")
      .eq("id", termId)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to fetch term: ${error.message}`);
    }

    return data as Term | null;
  }

  async getTermsByAcademicYear(yearId: string): Promise<Term[]> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("terms")
      .select("*")
      .eq("academic_year_id", yearId)
      .order("term_number");

    if (error) {
      throw new Error(`Failed to fetch terms: ${error.message}`);
    }

    return (data ?? []) as Term[];
  }

  async getActiveTermByAcademicYear(
    yearId: string
  ): Promise<Term | null> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("terms")
      .select("*")
      .eq("academic_year_id", yearId)
      .eq("status", "active")
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to fetch active term: ${error.message}`);
    }

    return data as Term | null;
  }

  async transitionTermStatus(
    termId: string,
    status: TermStatus
  ): Promise<Term> {
    const supabase = await this.getClient();

    const { error } = await supabase.rpc("transition_term_status", {
      p_term_id: termId,
      p_new_status: status,
    });

    if (error) {
      throw new Error(error.message);
    }

    const { data, error: fetchError } = await supabase
      .from("terms")
      .select("*")
      .eq("id", termId)
      .single();

    if (fetchError) {
      throw new Error(`Failed to fetch updated term: ${fetchError.message}`);
    }

    return data as Term;
  }

  // ======================================================
  // GRADES (GLOBAL MASTER DATA)
  // ======================================================

  async createGrade(dto: CreateGradeDto): Promise<Grade> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("grades")
      .insert({
        level_name: dto.level_name,
        education_level: dto.education_level,
        display_order: dto.display_order ?? 0,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create grade: ${error.message}`);
    }

    return data as Grade;
  }

  async getAllGrades(): Promise<Grade[]> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("grades")
      .select("*")
      .order("display_order");

    if (error) {
      throw new Error(`Failed to fetch grades: ${error.message}`);
    }

    return (data ?? []) as Grade[];
  }

  async getGradeById(gradeId: string): Promise<Grade | null> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("grades")
      .select("*")
      .eq("id", gradeId)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to fetch grade: ${error.message}`);
    }

    return data as Grade | null;
  }

  async updateGrade(
    gradeId: string,
    dto: UpdateGradeDto
  ): Promise<Grade> {
    const supabase = await this.getClient();

    const updates: {
      level_name?: string;
      education_level?: string | null;
      display_order?: number | null;
      is_active?: boolean | null;
    } = {};
    if (dto.level_name !== undefined) updates.level_name = dto.level_name;
    if (dto.education_level !== undefined) updates.education_level = dto.education_level;
    if (dto.display_order !== undefined) updates.display_order = dto.display_order;
    if (dto.is_active !== undefined) updates.is_active = dto.is_active;

    const { data, error } = await supabase
      .from("grades")
      .update(updates)
      .eq("id", gradeId)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update grade: ${error.message}`);
    }

    return data as Grade;
  }

  async getGradeSubjectById(
    id: string
  ): Promise<GradeSubjectScheme | null> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("grade_subject_schemes")
      .select("*")
      .eq("id", id)
      .single();

    if (error) {
      if (error.code === "PGRST116") return null;
      throw new Error(
        `Failed to get grade subject mapping: ${error.message}`
      );
    }

    return data as GradeSubjectScheme;
  }

  // ======================================================
  // Sections (Year-Scoped)
  // ======================================================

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

    if (error) {
      throw new Error(`Failed to create section: ${error.message}`);
    }

    return data as Section;
  }

  async getSectionById(sectionId: string): Promise<Section | null> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("sections")
      .select("*")
      .eq("id", sectionId)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to fetch section: ${error.message}`);
    }

    return data as Section | null;
  }

  async getSectionsByGrade(
    gradeId: string,
    academicYearId?: string
  ): Promise<Section[]> {
    const supabase = await this.getClient();

    let query = supabase
      .from("sections")
      .select("*")
      .eq("grade_id", gradeId);

    if (academicYearId) {
      query = query.eq("academic_year_id", academicYearId);
    }

    const { data, error } = await query.order("label");

    if (error) {
      throw new Error(`Failed to fetch sections: ${error.message}`);
    }

    return (data ?? []) as Section[];
  }

  async getSectionsByAcademicYear(
    academicYearId: string
  ): Promise<Section[]> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("sections")
      .select("*")
      .eq("academic_year_id", academicYearId)
      .order("label");

    if (error) {
      throw new Error(`Failed to fetch sections: ${error.message}`);
    }

    return (data ?? []) as Section[];
  }

  async updateSection(
    sectionId: string,
    dto: UpdateSectionDto
  ): Promise<Section> {
    const supabase = await this.getClient();

    const updates: {
      label?: string;
      max_capacity?: number | null;
      is_active?: boolean | null;
    } = {};
    if (dto.label !== undefined) updates.label = dto.label;
    if (dto.max_capacity !== undefined) updates.max_capacity = dto.max_capacity;
    if (dto.is_active !== undefined) updates.is_active = dto.is_active;

    const { data, error } = await supabase
      .from("sections")
      .update(updates)
      .eq("id", sectionId)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update section: ${error.message}`);
    }

    return data as Section;
  }

  // ======================================================
  // TRUTH QUERIES
  // Repository returns facts. Service interprets meaning.
  // ======================================================

  async sectionHasActiveEnrollments(
    sectionId: string
  ): Promise<boolean> {
    const supabase = await this.getClient();

    const { count, error } = await supabase
      .from("enrollments")
      .select("id", { count: "exact", head: true })
      .eq("section_id", sectionId)
      .eq("status", "Active");

    if (error) {
      throw new Error(`Failed to check section enrollments: ${error.message}`);
    }

    return (count ?? 0) > 0;
  }

  async mappingHasRecordedMarks(
    gradeSubjectSchemeId: string
  ): Promise<boolean> {
    const supabase = await this.getClient();

    const { data: assignments, error: assignError } = await supabase
      .from("teaching_assignments")
      .select("id")
      .eq("grade_subject_id", gradeSubjectSchemeId);

    if (assignError) {
      throw new Error(`Failed to check mapping assignments: ${assignError.message}`);
    }

    if (!assignments || assignments.length === 0) {
      return false;
    }

    const assignmentIds = assignments.map((a: { id: string }) => a.id);

    const { count, error: marksError } = await supabase
      .from("marks")
      .select("id", { count: "exact", head: true })
      .in("teaching_assignment_id", assignmentIds);

    if (marksError) {
      throw new Error(`Failed to check marks: ${marksError.message}`);
    }

    return (count ?? 0) > 0;
  }

  async schemeHasRecordedMarks(
    schemeId: string
  ): Promise<boolean> {
    const supabase = await this.getClient();

    const { data: mappings, error: mapError } = await supabase
      .from("grade_subject_schemes")
      .select("id")
      .eq("scheme_id", schemeId);

    if (mapError) {
      throw new Error(`Failed to check scheme mappings: ${mapError.message}`);
    }

    if (!mappings || mappings.length === 0) {
      return false;
    }

    const mappingIds = mappings.map((m: { id: string }) => m.id);

    const { data: assignments, error: assignError } = await supabase
      .from("teaching_assignments")
      .select("id")
      .in("grade_subject_id", mappingIds);

    if (assignError) {
      throw new Error(`Failed to check scheme assignments: ${assignError.message}`);
    }

    if (!assignments || assignments.length === 0) {
      return false;
    }

    const assignmentIds = assignments.map((a: { id: string }) => a.id);

    const { count, error: marksError } = await supabase
      .from("marks")
      .select("id", { count: "exact", head: true })
      .in("teaching_assignment_id", assignmentIds);

    if (marksError) {
      throw new Error(`Failed to check marks: ${marksError.message}`);
    }

    return (count ?? 0) > 0;
  }
}
