// infrastructure/supabase/repositories/subject.repository.ts
import { createSupabaseServerClient } from "../server";
import { ISubjectRepository } from "@/modules/academic/repository/subject.repository.interface";
import type {
  Subject,
  GradeSubjectScheme,
  SubjectWithStats,
  CreateSubjectDto,
  UpdateSubjectDto,
  LinkGradeSubjectDto,
  GradeWithSubjects,
  SubjectWithGrades,
} from "@/modules/academic/types/subject.types";

export class SubjectRepository implements ISubjectRepository {
  private async getClient() {
    return createSupabaseServerClient();
  }

  private async getDefaultSchemeId(): Promise<string> {
    const supabase = await this.getClient();
    
    const { data, error } = await supabase
      .from("assessment_schemes")
      .select("id")
      .limit(1)
      .single();

    if (error || !data) {
      throw new Error("No assessment scheme found. Please create an assessment scheme first.");
    }

    return data.id;
  }

  // ====================== Subject CRUD ======================

  async createSubject(dto: CreateSubjectDto): Promise<Subject> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("subjects")
      .insert({
        name: dto.name,
        code: dto.code || null,
        category: dto.category || 'other',
        is_core: dto.is_core || false,
      })
      .select()
      .single();

    if (error) throw new Error(`Failed to create subject: ${error.message}`);
    if (!data) throw new Error("No subject returned");

    return {
      ...data,
      category: (data.category || 'other') as any,
      is_core: data.is_core ?? false,
      is_active: data.is_active ?? true,
    };
  }

  async getAllSubjects(): Promise<Subject[]> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("subjects")
      .select("*")
      .order("name");

    if (error) throw new Error(`Failed to fetch subjects: ${error.message}`);
    
    return (data || []).map(d => ({
      ...d,
      category: (d.category || 'other') as any,
      is_core: d.is_core ?? false,
      is_active: d.is_active ?? true,
    }));
  }

  async getActiveSubjects(): Promise<Subject[]> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("subjects")
      .select("*")
      .eq("is_active", true)
      .order("name");

    if (error) throw new Error(`Failed to fetch active subjects: ${error.message}`);
    
    return (data || []).map(d => ({
      ...d,
      category: (d.category || 'other') as any,
      is_core: d.is_core ?? false,
      is_active: true,
    }));
  }

  async getSubjectById(subjectId: string): Promise<Subject | null> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("subjects")
      .select("*")
      .eq("id", subjectId)
      .maybeSingle();

    if (error) throw new Error(`Failed to fetch subject: ${error.message}`);
    if (!data) return null;

    return {
      ...data,
      category: (data.category || 'other') as any,
      is_core: data.is_core ?? false,
      is_active: data.is_active ?? true,
    };
  }

  async getSubjectByName(name: string): Promise<Subject | null> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("subjects")
      .select("*")
      .ilike("name", name)
      .maybeSingle();

    if (error && error.code !== 'PGRST116') {
      throw new Error(`Failed to fetch subject: ${error.message}`);
    }
    if (!data) return null;

    return {
      ...data,
      category: (data.category || 'other') as any,
      is_core: data.is_core ?? false,
      is_active: data.is_active ?? true,
    };
  }

  async updateSubject(subjectId: string, dto: UpdateSubjectDto): Promise<Subject> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("subjects")
      .update({
        name: dto.name,
        code: dto.code || null,
        category: dto.category || undefined,
      })
      .eq("id", subjectId)
      .select()
      .single();

    if (error) throw new Error(`Failed to update subject: ${error.message}`);
    if (!data) throw new Error("No subject returned");

    return {
      ...data,
      category: (data.category || 'other') as any,
      is_core: data.is_core ?? false,
      is_active: data.is_active ?? true,
    };
  }

  async toggleSubjectStatus(subjectId: string): Promise<Subject> {
    const supabase = await this.getClient();

    const { data: current, error: fetchError } = await supabase
      .from("subjects")
      .select("is_active")
      .eq("id", subjectId)
      .single();

    if (fetchError) throw new Error(`Failed to fetch subject: ${fetchError.message}`);

    const { data, error } = await supabase
      .from("subjects")
      .update({ is_active: !current.is_active })
      .eq("id", subjectId)
      .select()
      .single();

    if (error) throw new Error(`Failed to toggle subject status: ${error.message}`);
    if (!data) throw new Error("No subject returned");

    return {
      ...data,
      category: (data.category || 'other') as any,
      is_core: data.is_core ?? false,
      is_active: data.is_active ?? true,
    };
  }

  // ====================== Grade-Subject Linking ======================

  async linkGradeSubject(dto: LinkGradeSubjectDto): Promise<GradeSubjectScheme> {
    const supabase = await this.getClient();
    const schemeId = dto.scheme_id || await this.getDefaultSchemeId();

    const { data, error } = await supabase
      .from("grade_subject_schemes")
      .upsert({
        grade_id: dto.grade_id,
        subject_id: dto.subject_id,
        scheme_id: schemeId,
        is_optional: dto.is_optional ?? false,
        stream_type: dto.stream_type ?? null,
      }, { onConflict: 'grade_id,subject_id' })
      .select()
      .single();

    if (error) throw new Error(`Failed to link subject to grade: ${error.message}`);
    if (!data) throw new Error("No scheme returned");

    return data as unknown as GradeSubjectScheme;
  }

  async unlinkGradeSubject(gradeId: string, subjectId: string): Promise<void> {
    const supabase = await this.getClient();

    const { error } = await supabase
      .from("grade_subject_schemes")
      .delete()
      .eq("grade_id", gradeId)
      .eq("subject_id", subjectId);

    if (error) throw new Error(`Failed to unlink subject: ${error.message}`);
  }

  async getSubjectsByGrade(gradeId: string): Promise<Subject[]> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("grade_subject_schemes")
      .select(`
        subjects (
          id,
          name,
          code,
          category,
          is_active,
          is_core,
          created_at,
          updated_at
        )
      `)
      .eq("grade_id", gradeId);

    if (error) throw new Error(`Failed to fetch grade subjects: ${error.message}`);
    
    return (data || [])
      .map((row: any) => row.subjects)
      .filter(Boolean)
      .map((s: any) => ({
        ...s,
        category: (s.category || 'other') as any,
        is_core: s.is_core ?? false,
        is_active: s.is_active ?? true,
      }));
  }

  async getGradesBySubject(subjectId: string): Promise<any[]> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("grade_subject_schemes")
      .select(`
        *,
        grades (
          id,
          level_name,
          education_level
        )
      `)
      .eq("subject_id", subjectId);

    if (error) throw new Error(`Failed to fetch subject grades: ${error.message}`);
    return data || [];
  }

  async getGradeSubjectScheme(gradeId: string, subjectId: string): Promise<GradeSubjectScheme | null> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("grade_subject_schemes")
      .select("*")
      .eq("grade_id", gradeId)
      .eq("subject_id", subjectId)
      .maybeSingle();

    if (error && error.code !== 'PGRST116') {
      throw new Error(`Failed to fetch scheme: ${error.message}`);
    }
    return data as unknown as GradeSubjectScheme | null;
  }

  // ====================== Stats & Views ======================

  async getGradeWithSubjects(gradeId: string): Promise<GradeWithSubjects | null> {
    const supabase = await this.getClient();

    // Get grade info
    const { data: grade, error: gradeError } = await supabase
      .from("grades")
      .select("*")
      .eq("id", gradeId)
      .single();

    if (gradeError) throw new Error(`Failed to fetch grade: ${gradeError.message}`);
    if (!grade) return null;

    // Get linked subjects
    const { data: links, error: linkError } = await supabase
      .from("grade_subject_schemes")
      .select(`
        is_optional,
        subjects (
          id,
          name,
          code,
          category,
          is_active,
          is_core,
          created_at,
          updated_at
        )
      `)
      .eq("grade_id", gradeId);

    if (linkError) throw new Error(`Failed to fetch links: ${linkError.message}`);

    const subjects = (links || [])
      .map((link: any) => link.subjects)
      .filter((s: any) => s && s.is_active)
      .map((s: any) => ({
        ...s,
        category: (s.category || 'other') as any,
        is_core: s.is_core ?? false,
        is_active: true,
      }));

    const optionalCount = (links || []).filter((l: any) => l.is_optional).length;

    // Add scheme info for UI
    const gradeSubjectSchemes = (links || []).map((l: any) => ({
      subject_id: l.subjects?.id,
      is_optional: l.is_optional,
    }));

    return {
      id: grade.id,
      level_name: grade.level_name,
      education_level: grade.education_level,
      display_order: grade.display_order,
      is_active: grade.is_active ?? true,
      subjects,
      subjects_count: subjects.length,
      optional_subjects_count: optionalCount,
      grade_subject_schemes: gradeSubjectSchemes,
    } as unknown as GradeWithSubjects;
  }

  async getSubjectWithGrades(subjectId: string): Promise<any | null> {
    const supabase = await this.getClient();

    const subject = await this.getSubjectById(subjectId);
    if (!subject) return null;

    const { data: links, error } = await supabase
      .from("grade_subject_schemes")
      .select(`
        grades (
          id,
          level_name,
          education_level
        )
      `)
      .eq("subject_id", subjectId);

    if (error) throw new Error(`Failed to fetch links: ${error.message}`);

    const grades = (links || [])
      .map((l: any) => l.grades)
      .filter(Boolean);

    return {
      ...subject,
      grades,
      grades_count: grades.length,
    };
  }

  async getSubjectsWithStats(): Promise<SubjectWithStats[]> {
    const subjects = await this.getAllSubjects();

    // Get grade counts
    const supabase = await this.getClient();
    const { data: links } = await supabase
      .from("grade_subject_schemes")
      .select("subject_id");

    const gradesCount: Record<string, number> = {};
    (links || []).forEach((l: any) => {
      gradesCount[l.subject_id] = (gradesCount[l.subject_id] || 0) + 1;
    });

    return subjects.map(s => ({
      ...s,
      grades_count: gradesCount[s.id] || 0,
      assignments_count: 0,
    }));
  }

  // ====================== Batch Operations ======================

  async batchLinkSubjects(gradeId: string, subjectIds: string[]): Promise<{ created: number; skipped: number }> {
    const supabase = await this.getClient();
    const schemeId = await this.getDefaultSchemeId();
    let created = 0;
    let skipped = 0;

    // Get existing links
    const { data: existing } = await supabase
      .from("grade_subject_schemes")
      .select("subject_id")
      .eq("grade_id", gradeId);

    const existingIds = new Set((existing || []).map((s: any) => s.subject_id));

    for (const subjectId of subjectIds) {
      if (existingIds.has(subjectId)) {
        skipped++;
        continue;
      }

      const { error } = await supabase
        .from("grade_subject_schemes")
        .insert({
          grade_id: gradeId,
          subject_id: subjectId,
          scheme_id: schemeId,
        });

      if (error) {
        console.error(`Failed to link subject ${subjectId}:`, error);
      } else {
        created++;
        existingIds.add(subjectId);
      }
    }

    return { created, skipped };
  }

  async batchUnlinkSubjects(gradeId: string): Promise<number> {
    const supabase = await this.getClient();

    // Check if grade has assignments
    const { data: sections } = await supabase
      .from("sections")
      .select("id")
      .eq("grade_id", gradeId);

    if (sections && sections.length > 0) {
      const sectionIds = sections.map((s: any) => s.id);
      
      const { data: assignments } = await supabase
        .from("assignments")
        .select("id")
        .in("section_id", sectionIds)
        .limit(1);

      if (assignments && assignments.length > 0) {
        throw new Error("Cannot remove subjects: this grade has existing assignments");
      }
    }

    const { error } = await supabase
      .from("grade_subject_schemes")
      .delete()
      .eq("grade_id", gradeId);

    if (error) throw new Error(`Failed to unlink subjects: ${error.message}`);
    return sections?.length || 0;
  }
}
