// infrastructure/supabase/repositories/academic.repository.ts
import { createSupabaseServerClient } from "../server";
import { IAcademicRepository } from "@/modules/academic/repository/academic.repository.interface";
import { getEducationLevel, getDisplayOrder } from "@/modules/academic/validation/academic.schema";
import type {
  AcademicYear,
  Term,
  TermStatus,
  Grade,
  Section,
  SectionWithStats,
  GradeWithStats,
  GradeSubjectWithDetails,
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
      .insert({ label: dto.label })
      .select()
      .single();

    if (error) {
      // Handle unique constraint cleanly
      if (error.code === "23505") {
        throw new Error(`Academic year "${dto.label}" already exists`);
      }
      throw new Error(`Failed to create academic year: ${error.message}`);
    }

    return data;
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

    return data;
  }

  async getAcademicYearById(yearId: string): Promise<AcademicYear | null> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("academic_years")
      .select("*")
      .eq("id", yearId)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to fetch academic year: ${error.message}`);
    }

    return data;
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

    return data ?? [];
  }

  /**
   * SAFE version using transaction via RPC
   */
  async setCurrentAcademicYear(yearId: string): Promise<void> {
    const supabase = await this.getClient();

    const { error } = await supabase.rpc("set_current_academic_year", {
      p_year_id: yearId,
    });

    if (error) {
      throw new Error(`Failed to set current academic year: ${error.message}`);
    }
  }
  
  // ====================== Term ======================

  async createTerm(dto: CreateTermDto): Promise<Term> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("terms")
      .insert({
        academic_year_id: dto.academic_year_id,
        term_number: dto.term_number,
        status: "upcoming",
        start_date: dto.start_date ?? null,
        end_date: dto.end_date ?? null,
      })
      .select()
      .single();

    if (error) throw new Error(`Failed to create term: ${error.message}`);
    if (!data) throw new Error("No term returned");

    return { ...data, status: data.status as TermStatus };
  }

  async getTermById(termId: string): Promise<Term | null> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("terms")
      .select("*")
      .eq("id", termId)
      .single();

    if (error && error.code !== 'PGRST116') {
      throw new Error(`Failed to fetch term: ${error.message}`);
    }

    if (!data) return null;
    return { ...data, status: data.status as TermStatus };
  }

  async getTermsByAcademicYear(academicYearId: string): Promise<Term[]> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("terms")
      .select("*")
      .eq("academic_year_id", academicYearId)
      .order("term_number");

    if (error) throw new Error(`Failed to fetch terms: ${error.message}`);

    return (data ?? []).map(term => ({ ...term, status: term.status as TermStatus }));
  }

  async updateTermStatus(
    termId: string,
    status: Term["status"],
  ): Promise<Term> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("terms")
      .update({ status })
      .eq("id", termId)
      .select()
      .single();

    if (error)
      throw new Error(`Failed to update term status: ${error.message}`);
    if (!data) throw new Error("No term returned");

    return { ...data, status: data.status as TermStatus };
  }

  // ====================== Grades ======================

  async createGrade(dto: CreateGradeDto): Promise<Grade> {
    const supabase = await this.getClient();

    // Get education level and display order from the grade name
    const educationLevel = getEducationLevel(dto.level_name);
    const displayOrder = getDisplayOrder(dto.level_name);

    const { data, error } = await supabase
      .from("grades")
      .insert({ 
        level_name: dto.level_name,
        education_level: educationLevel,
        display_order: displayOrder,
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

    return (data || []) as Grade[];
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

  async getGradesWithStats(): Promise<GradeWithStats[]> {
    const supabase = await this.getClient();

    const { data: grades, error: gradesError } = await supabase
      .from("grades")
      .select("*")
      .order("level_name");

    if (gradesError) throw new Error(`Failed to fetch grades: ${gradesError.message}`);

    const { data: sections, error: sectionsError } = await supabase
      .from("sections")
      .select("grade_id, id");

    if (sectionsError) throw new Error(`Failed to fetch sections: ${sectionsError.message}`);

    const { data: enrollments, error: enrollmentsError } = await supabase
      .from("enrollments")
      .select("id, sections(grade_id)");

    if (enrollmentsError) throw new Error(`Failed to fetch enrollments: ${enrollmentsError.message}`);

    const sectionsCount: Record<string, number> = {};
    const studentsCount: Record<string, number> = {};

    sections?.forEach((s) => {
      sectionsCount[s.grade_id] = (sectionsCount[s.grade_id] || 0) + 1;
    });

    enrollments?.forEach((e: any) => {
      const gradeId = e.sections?.grade_id;
      if (gradeId) {
        studentsCount[gradeId] = (studentsCount[gradeId] || 0) + 1;
      }
    });

    return (grades || []).map((g: any) => ({
      ...g,
      sections_count: sectionsCount[g.id] || 0,
      students_count: studentsCount[g.id] || 0,
      is_configured: (sectionsCount[g.id] || 0) > 0,
    })) as GradeWithStats[];
  }

  async getGradeWithStats(gradeId: string): Promise<GradeWithStats | null> {
    const grades = await this.getGradesWithStats();
    return grades.find(g => g.id === gradeId) || null;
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
    if (!data) throw new Error("No grade returned");

    return data as Grade;
  }

  async toggleGradeStatus(gradeId: string): Promise<Grade> {
    const supabase = await this.getClient();

    const { data: current, error: fetchError } = await supabase
      .from("grades")
      .select("is_active")
      .eq("id", gradeId)
      .single();

    if (fetchError) throw new Error(`Failed to fetch grade: ${fetchError.message}`);

    const { data, error } = await supabase
      .from("grades")
      .update({ is_active: !current.is_active })
      .eq("id", gradeId)
      .select()
      .single();

    if (error) throw new Error(`Failed to toggle grade status: ${error.message}`);
    if (!data) throw new Error("No grade returned");

    return data as Grade;
  }

  async gradeHasAssignments(gradeId: string): Promise<boolean> {
    const supabase = await this.getClient();

    // Check if any section under this grade has assignments
    const { data, error } = await supabase
      .from('sections')
      .select('id')
      .eq('grade_id', gradeId);

    if (error || !data || data.length === 0) {
      return false;
    }

    const sectionIds = data.map((s) => s.id);

    const { data: assignments, error: assignmentError } = await supabase
      .from('assignments')
      .select('id')
      .in('section_id', sectionIds)
      .limit(1);

    if (assignmentError) {
      console.error('Error checking assignments:', assignmentError);
      return false;
    }

    return (assignments?.length ?? 0) > 0;
  }

  // ====================== Section ======================

  async createSection(dto: CreateSectionDto): Promise<Section> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("sections")
      .insert({
        grade_id: dto.grade_id,
        label: dto.label,
        max_capacity: dto.max_capacity ?? 50,
      })
      .select()
      .single();

    if (error) throw new Error(`Failed to create section: ${error.message}`);
    if (!data) throw new Error("No section returned");

    return data;
  }

  async getSectionsByGrade(gradeId: string): Promise<Section[]> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("sections")
      .select("*")
      .eq("grade_id", gradeId)
      .order("label");

    if (error) throw new Error(`Failed to fetch sections: ${error.message}`);

    return data ?? [];
  }

  async getSectionWithStats(
    sectionId: string,
  ): Promise<SectionWithStats | null> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("section_status_summary")
      .select("*")
      .eq("section_id", sectionId)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to fetch section stats: ${error.message}`);
    }

    if (!data) return null;

    return data as unknown as SectionWithStats;
  }

  // ====================== Subjects (Static Structure) ======================

  async createSubject(dto: import('@/modules/academic/types/academic.types').CreateSubjectDto): Promise<import('@/modules/academic/types/academic.types').Subject> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from('subjects')
      .insert({
        name: dto.name,
        code: dto.code ?? null,
        category: dto.category,
        is_core: dto.is_core ?? false,
        is_active: true,
      })
      .select()
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error(`Subject "${dto.name}" already exists`);
      }
      throw new Error(`Failed to create subject: ${error.message}`);
    }

    return data;
  }

  async getAllSubjects(): Promise<import('@/modules/academic/types/academic.types').Subject[]> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from('subjects')
      .select('*')
      .order('name');

    if (error) throw new Error(`Failed to fetch subjects: ${error.message}`);
    return data ?? [];
  }

  async getActiveSubjects(): Promise<import('@/modules/academic/types/academic.types').Subject[]> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from('subjects')
      .select('*')
      .eq('is_active', true)
      .order('name');

    if (error) throw new Error(`Failed to fetch active subjects: ${error.message}`);
    return data ?? [];
  }

  async getSubjectById(subjectId: string): Promise<import('@/modules/academic/types/academic.types').Subject | null> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from('subjects')
      .select('*')
      .eq('id', subjectId)
      .maybeSingle();

    if (error) throw new Error(`Failed to fetch subject: ${error.message}`);
    return data;
  }

  async updateSubject(dto: import('@/modules/academic/types/academic.types').UpdateSubjectDto): Promise<import('@/modules/academic/types/academic.types').Subject> {
    const supabase = await this.getClient();

    const updates: Partial<Pick<import('@/modules/academic/types/academic.types').Subject, 'name' | 'code' | 'category' | 'is_core' | 'is_active'>> = {};
    if (dto.name !== undefined) updates.name = dto.name;
    if (dto.code !== undefined) updates.code = dto.code;
    if (dto.category !== undefined) updates.category = dto.category;
    if (dto.is_core !== undefined) updates.is_core = dto.is_core;
    if (dto.is_active !== undefined) updates.is_active = dto.is_active;

    const { data, error } = await supabase
      .from('subjects')
      .update(updates)
      .eq('id', dto.subject_id)
      .select()
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error(`Subject "${dto.name}" already exists`);
      }
      throw new Error(`Failed to update subject: ${error.message}`);
    }

    return data;
  }

  async toggleSubjectStatus(subjectId: string): Promise<import('@/modules/academic/types/academic.types').Subject> {
    const supabase = await this.getClient();

    const { data: current, error: fetchError } = await supabase
      .from('subjects')
      .select('is_active')
      .eq('id', subjectId)
      .single();

    if (fetchError) throw new Error(`Failed to fetch subject: ${fetchError.message}`);

    const { data, error } = await supabase
      .from('subjects')
      .update({ is_active: !current.is_active })
      .eq('id', subjectId)
      .select()
      .single();

    if (error) throw new Error(`Failed to toggle subject status: ${error.message}`);
    return data;
  }

  async getSubjectsWithStats(): Promise<import('@/modules/academic/types/academic.types').SubjectWithStats[]> {
    const supabase = await this.getClient();

    const { data: subjects, error } = await supabase
      .from('subjects')
      .select('*')
      .order('name');

    if (error) throw new Error(`Failed to fetch subjects: ${error.message}`);

    const { data: assignments, error: assignError } = await supabase
      .from('grade_subject_schemes')
      .select('subject_id');

    if (assignError) throw new Error(`Failed to fetch assignments: ${assignError.message}`);

    const gradesCount: Record<string, number> = {};
    assignments?.forEach((a: any) => {
      gradesCount[a.subject_id] = (gradesCount[a.subject_id] || 0) + 1;
    });

    return (subjects ?? []).map(s => ({
      ...s,
      grades_count: gradesCount[s.id] || 0,
    }));
  }

  // ====================== Grade Subject Assignment (Flexible) ======================

  async getSubjectsForGrade(gradeId: string, streamType?: 'natural' | 'social' | null): Promise<import('@/modules/academic/types/academic.types').SubjectForGrade[]> {
    const supabase = await this.getClient();

    const [subjects, assignments] = await Promise.all([
      this.getActiveSubjects(),
      this.getGradeSubjectAssignments(gradeId),
    ]);

    const assignmentMap = new Map(assignments.map(a => [a.subject_id, a]));

    return subjects.map(subject => {
      const assignment = assignmentMap.get(subject.id);
      const isAssigned = !!assignment;
      const matchesStream = !streamType || !assignment?.stream_type || assignment.stream_type === streamType;

      return {
        subject,
        is_assigned: isAssigned && matchesStream,
        assignment: isAssigned ? assignment : undefined,
      };
    });
  }

  async getGradeSubjectAssignments(gradeId: string): Promise<import('@/modules/academic/types/academic.types').GradeSubjectAssignment[]> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from('grade_subject_schemes')
      .select('*')
      .eq('grade_id', gradeId);

    if (error) throw new Error(`Failed to fetch assignments: ${error.message}`);
    return data ?? [];
  }

  async assignSubjectsToGrade(dto: import('@/modules/academic/types/academic.types').AssignSubjectsToGradeDto): Promise<import('@/modules/academic/types/academic.types').GradeSubjectAssignment[]> {
    const supabase = await this.getClient();

    const assignments = dto.assignments.map(a => ({
      grade_id: dto.grade_id,
      subject_id: a.subject_id,
      scheme_id: a.scheme_id,
      is_optional: a.is_optional ?? false,
      stream_type: a.stream_type,
      is_active: true,
    }));

    const { data, error } = await supabase
      .from('grade_subject_schemes')
      .upsert(assignments, { onConflict: 'grade_id,subject_id' })
      .select();

    if (error) throw new Error(`Failed to assign subjects: ${error.message}`);
    return data ?? [];
  }

  async updateGradeSubject(dto: import('@/modules/academic/types/academic.types').UpdateGradeSubjectDto): Promise<import('@/modules/academic/types/academic.types').GradeSubjectAssignment> {
    const supabase = await this.getClient();

    const updates: Partial<Pick<import('@/modules/academic/types/academic.types').GradeSubjectAssignment, 'scheme_id' | 'is_optional' | 'stream_type' | 'is_active'>> = {};
    if (dto.scheme_id !== undefined) updates.scheme_id = dto.scheme_id;
    if (dto.is_optional !== undefined) updates.is_optional = dto.is_optional;
    if (dto.stream_type !== undefined) updates.stream_type = dto.stream_type;
    if (dto.is_active !== undefined) updates.is_active = dto.is_active;

    const { data, error } = await supabase
      .from('grade_subject_schemes')
      .update(updates)
      .eq('id', dto.assignment_id)
      .select()
      .single();

    if (error) throw new Error(`Failed to update assignment: ${error.message}`);
    return data;
  }

  async removeGradeSubject(assignmentId: string): Promise<void> {
    const supabase = await this.getClient();

    const { error } = await supabase
      .from('grade_subject_schemes')
      .delete()
      .eq('id', assignmentId);

    if (error) throw new Error(`Failed to remove assignment: ${error.message}`);
  }

  async getGradeSubjectsByGrades(gradeIds: string[]): Promise<Record<string, import('@/modules/academic/types/academic.types').GradeSubjectAssignment[]>> {
    if (gradeIds.length === 0) return {};

    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from('grade_subject_schemes')
      .select('*')
      .in('grade_id', gradeIds);

    if (error) throw new Error(`Failed to fetch assignments: ${error.message}`);

    const result: Record<string, import('@/modules/academic/types/academic.types').GradeSubjectAssignment[]> = {};
    for (const id of gradeIds) {
      result[id] = [];
    }
    for (const item of (data ?? [])) {
      if (result[item.grade_id]) {
        result[item.grade_id].push(item);
      }
    }
    return result;
  }

  async getGradeSubjectWithDetails(gradeId: string): Promise<import('@/modules/academic/types/academic.types').GradeSubjectWithDetails[]> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from('grade_subject_schemes')
      .select(`
        *,
        subject:subjects(name, code, category),
        grade:grades(level_name),
        scheme:assessment_schemes(name)
      `)
      .eq('grade_id', gradeId);

    if (error) throw new Error(`Failed to fetch assignments: ${error.message}`);

    return (data ?? []).map((d: any) => ({
      ...d,
      subject_name: d.subject?.name,
      subject_code: d.subject?.code,
      subject_category: d.subject?.category,
      grade_name: d.grade?.level_name,
      scheme_name: d.scheme?.name,
    }));
  }

  async getSectionById(sectionId: string): Promise<Section | null> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from('sections')
      .select('*')
      .eq('id', sectionId)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to fetch section: ${error.message}`);
    }

    return data || null;
  }

  async getGradeSubjectById(gradeSubjectId: string): Promise<GradeSubjectWithDetails | null> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from('grade_subject_schemes')
      .select(`
        *,
        subject:subjects(name, code, category),
        grade:grades(level_name),
        scheme:assessment_schemes(name)
      `)
      .eq('id', gradeSubjectId)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to fetch grade subject: ${error.message}`);
    }

    if (!data) return null;

    return {
      ...data,
      subject_name: (data as any).subject?.name,
      subject_code: (data as any).subject?.code,
      subject_category: (data as any).subject?.category,
      grade_name: (data as any).grade?.level_name,
      scheme_name: (data as any).scheme?.name,
    };
  }

  async getGradeSubjectsWithDetailsByGrades(gradeIds: string[]): Promise<Record<string, GradeSubjectWithDetails[]>> {
    if (gradeIds.length === 0) return {};

    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from('grade_subject_schemes')
      .select(`
        *,
        subject:subjects(name, code, category),
        grade:grades(level_name),
        scheme:assessment_schemes(name)
      `)
      .in('grade_id', gradeIds);

    if (error) throw new Error(`Failed to fetch assignments: ${error.message}`);

    const result: Record<string, GradeSubjectWithDetails[]> = {};
    for (const id of gradeIds) {
      result[id] = [];
    }
    for (const item of (data ?? [])) {
      const gradeId = (item as any).grade_id;
      if (result[gradeId]) {
        result[gradeId].push({
          ...item,
          subject_name: (item as any).subject?.name,
          subject_code: (item as any).subject?.code,
          subject_category: (item as any).subject?.category,
          grade_name: (item as any).grade?.level_name,
          scheme_name: (item as any).scheme?.name,
        });
      }
    }
    return result;
  }
}
