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
  GradeCurriculumDetail,
  StreamType,
} from "@/modules/academic/types/subject.types";

export class SubjectRepository implements ISubjectRepository {
  private async getClient() {
    return createSupabaseServerClient();
  }

private async getOrCreateDefaultSchemeId(): Promise<string> {
    const supabase = await this.getClient();
    
    // Try to get existing scheme
    const { data: existing } = await supabase
      .from("assessment_schemes")
      .select("id")
      .eq("is_active", true)
      .limit(1)
      .maybeSingle();

    if (existing) {
      return existing.id;
    }
    
    // Create default scheme if none exists
    const { data: newScheme, error: createError } = await supabase
      .from("assessment_schemes")
      .insert({
        name: 'Ethiopian National Curriculum',
        is_active: true,
      })
      .select()
      .single();

    if (createError || !newScheme) {
      throw new Error("Please create an assessment scheme first in Academic > Assessments");
    }
    
    return newScheme.id;
  }

  private async validateSchemeComplete(schemeId: string): Promise<void> {
    const supabase = await this.getClient();
    const { data: components, error } = await supabase
      .from("assessment_components")
      .select("weight_percentage")
      .eq("scheme_id", schemeId);

    if (error) {
      throw new Error(`Failed to validate assessment scheme: ${error.message}`);
    }

    if (!components || components.length === 0) {
      throw new Error("Cannot assign this assessment scheme. It has no components defined.");
    }

    const totalWeight = components.reduce((sum: number, c: any) => sum + (c.weight_percentage || 0), 0);
    
    if (totalWeight !== 100) {
      throw new Error(`Cannot assign this assessment scheme. Total weight is ${totalWeight}%, but it must be exactly 100%. Please complete the scheme configuration first.`);
    }
  }

  // ====================== Grade-Subject Linking ======================

  async linkGradeSubject(dto: LinkGradeSubjectDto): Promise<GradeSubjectScheme> {
    const supabase = await this.getClient();
    
    const { data: existing } = await supabase
      .from("grade_subject_schemes")
      .select("id")
      .eq("grade_id", dto.grade_id)
      .eq("subject_id", dto.subject_id)
      .eq("academic_year_id", dto.academic_year_id)
      .maybeSingle();

    if (existing) {
      throw new Error("This subject is already linked to this grade for the selected year");
    }
    
    if (!dto.scheme_id) {
      throw new Error("Assessment scheme is required. Please select one.");
    }

    // Validate the scheme is fully configured before allowing assignment
    await this.validateSchemeComplete(dto.scheme_id);

    const { data, error } = await supabase
      .from("grade_subject_schemes")
      .insert({
        grade_id: dto.grade_id,
        subject_id: dto.subject_id,
        academic_year_id: dto.academic_year_id,
        scheme_id: dto.scheme_id,
        is_optional: dto.is_optional ?? false,
        stream_type: dto.stream_type,
      })
      .select()
      .single();

    if (error) throw new Error(`Failed to link subject to grade: ${error.message}`);
    if (!data) throw new Error("No scheme returned");

    return data as unknown as GradeSubjectScheme;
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

  async unlinkGradeSubject(gradeId: string, subjectId: string, yearId: string): Promise<void> {
    const supabase = await this.getClient();

    const { error } = await supabase
      .from("grade_subject_schemes")
      .delete()
      .eq("grade_id", gradeId)
      .eq("subject_id", subjectId)
      .eq("academic_year_id", yearId);

    if (error) throw new Error(`Failed to unlink subject: ${error.message}`);
  }

  async getSubjectsByGrade(gradeId: string, yearId: string): Promise<Subject[]> {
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
      .eq("grade_id", gradeId)
      .eq("academic_year_id", yearId);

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

  async getGradesBySubject(subjectId: string): Promise<GradeSubjectScheme[]> {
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
    return (data || []) as GradeSubjectScheme[];
  }

  async getGradeSubjectScheme(gradeId: string, subjectId: string, yearId: string): Promise<GradeSubjectScheme | null> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("grade_subject_schemes")
      .select("*")
      .eq("grade_id", gradeId)
      .eq("subject_id", subjectId)
      .eq("academic_year_id", yearId)
      .maybeSingle();

    if (error && error.code !== 'PGRST116') {
      throw new Error(`Failed to fetch scheme: ${error.message}`);
    }
    return data as unknown as GradeSubjectScheme | null;
  }

  async getGradeCurriculumDetails(gradeId: string, yearId: string): Promise<GradeCurriculumDetail[]> {
    const supabase = await this.getClient();

    // Single optimized query with joins
    const { data, error } = await supabase
      .from("grade_subject_schemes")
      .select(`
        id,
        grade_id,
        subject_id,
        is_optional,
        is_active,
        stream_type,
        subjects (
          id,
          name,
          code,
          category,
          is_core
        ),
        assessment_schemes (
          id,
          name
        )
      `)
      .eq("grade_id", gradeId)
      .eq("academic_year_id", yearId);

    if (error) {
      console.error('Repository Error (getGradeCurriculumDetails):', error);
      throw new Error(`DATABASE_ERROR: ${error.message}`);
    }

    if (!data || data.length === 0) return [];

    // Get all assignments for these mappings to check for assignments in one go
    const mappingIds = data.map(d => d.id);
    
    const { data: assignments } = await supabase
      .from("teaching_assignments")
      .select("grade_subject_id")
      .in("grade_subject_id", mappingIds);

    const assignedIds = new Set((assignments || []).map((a: any) => a.grade_subject_id));
    
    return data.map((row: any) => ({
      id: row.id,
      grade_id: row.grade_id,
      subject_id: row.subject_id,
      subject_name: row.subjects?.name,
      subject_code: row.subjects?.code,
      subject_category: row.subjects?.category || 'other',
      is_core: row.subjects?.is_core ?? false,
      is_optional: row.is_optional,
      stream_type: row.stream_type,
      scheme_id: row.assessment_schemes?.id,
      scheme_name: row.assessment_schemes?.name,
      is_active: row.is_active,
      has_assignments: assignedIds.has(row.id),
    }));
  }

  async getAvailableSubjectsForGrade(gradeId: string, yearId: string): Promise<Subject[]> {
    const supabase = await this.getClient();

    // Step 1: Get IDs of already linked subjects for this year
    const { data: linked } = await supabase
      .from("grade_subject_schemes")
      .select("subject_id")
      .eq("grade_id", gradeId)
      .eq("academic_year_id", yearId);

    const linkedIds = (linked || []).map(l => l.subject_id);

    // Step 2: Get all active subjects NOT in that list
    let query = supabase
      .from("subjects")
      .select("*")
      .eq("is_active", true)
      .order("name");

    if (linkedIds.length > 0) {
      query = query.not("id", "in", `(${linkedIds.join(',')})`);
    }

    const { data, error } = await query;

    if (error) throw new Error(`Failed to fetch available subjects: ${error.message}`);
    
    return (data || []).map(d => ({
      ...d,
      category: (d.category || 'other') as any,
      is_core: d.is_core ?? false,
      is_active: true,
    }));
  }

  // ====================== Stats & Views ======================

  async getGradeWithSubjects(gradeId: string, yearId: string): Promise<GradeWithSubjects | null> {
    const supabase = await this.getClient();

    // Get grade info
    const { data: grade, error: gradeError } = await supabase
      .from("grades")
      .select("*")
      .eq("id", gradeId)
      .single();

    if (gradeError) throw new Error(`Failed to fetch grade: ${gradeError.message}`);
    if (!grade) return null;

    // Get linked subjects with schema information
    const { data: links, error: linkError } = await supabase
      .from("grade_subject_schemes")
      .select(`
        id,
        is_optional,
        scheme_id,
        assessment_schemes (
          name
        ),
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
      .eq("grade_id", gradeId)
      .eq("academic_year_id", yearId);

    if (linkError) throw new Error(`Failed to fetch links: ${linkError.message}`);

    // Fetch marks dynamically to enforce UI locks
    const mappingIds = (links || []).map((l: any) => l.id);
    const lockedMappingIds = new Set<string>();
    const assignedMappingIds = new Set<string>();

    if (mappingIds.length > 0) {
      const { data: assignments } = await supabase
        .from("teaching_assignments")
        .select("id, grade_subject_id")
        .in("grade_subject_id", mappingIds);

      const assignIds = (assignments || []).map((a: any) => {
        assignedMappingIds.add(a.grade_subject_id);
        return a.id;
      });

      if (assignIds.length > 0) {
        const { data: marks } = await supabase
          .from("marks")
          .select("teaching_assignment_id")
          .in("teaching_assignment_id", assignIds);

        const assignmentsWithMarks = new Set((marks || []).map((m: any) => m.teaching_assignment_id));
        (assignments || []).forEach((a: any) => {
          if (assignmentsWithMarks.has(a.id)) {
            lockedMappingIds.add(a.grade_subject_id);
          }
        });
      }
    }

    const subjects = (links || [])
      .filter((link: any) => link.subjects && link.subjects.is_active)
      .map((link: any) => {
        const s = link.subjects;
        return {
          ...s,
          category: (s.category || 'other') as any,
          is_core: s.is_core ?? false,
          is_active: true,
          is_optional: link.is_optional,
          scheme_id: link.scheme_id,
          scheme_name: link.assessment_schemes?.name,
          isLocked: lockedMappingIds.has(link.id),
          hasAssignments: assignedMappingIds.has(link.id),
        };
      });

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

  async batchLinkSubjects(gradeId: string, subjectIds: string[], schemeId: string, yearId: string): Promise<{ created: number; skipped: number }> {
    const supabase = await this.getClient();
    let created = 0;
    let skipped = 0;

    // Get existing links
    const { data: existing } = await supabase
      .from("grade_subject_schemes")
      .select("subject_id")
      .eq("grade_id", gradeId)
      .eq("academic_year_id", yearId);

    const existingIds = new Set((existing || []).map((s: any) => s.subject_id));

    // Validate scheme completeness before batch linking
    await this.validateSchemeComplete(schemeId);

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
          academic_year_id: yearId,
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
        .from("teaching_assignments")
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

  async getDefaultScheme(): Promise<{ id: string; name: string } | null> {
    const supabase = await this.getClient();
    
    const { data, error } = await supabase
      .from("assessment_schemes")
      .select("id, name")
      .eq("is_active", true)
      .limit(1)
      .maybeSingle();

    if (error && error.code !== 'PGRST116') {
      throw new Error(`Failed to fetch default scheme: ${error.message}`);
    }

    return data as { id: string; name: string } | null;
  }

  async updateGradeSubjectScheme(
    grade_id: string,
    subject_id: string,
    new_scheme_id: string,
    year_id: string,
    options?: { skipMarksCheck?: boolean }
  ): Promise<{ updated: boolean; warnings?: string[] }> {
    const supabase = await this.getClient();
    const warnings: string[] = [];
    
    // 1. Get the grade_subject_schemes record
    const { data: gsRecord, error: gsError } = await supabase
      .from("grade_subject_schemes")
      .select("*, subjects(stream_type)")
      .eq("grade_id", grade_id)
      .eq("subject_id", subject_id)
      .eq("academic_year_id", year_id)
      .single();

    if (gsError || !gsRecord) {
      throw new Error("Grade subject mapping not found for the selected year");
    }

    // 2. Check if marks exist (Data Entry Lock)
    if (!options?.skipMarksCheck) {
      const { data: relatedAssignments, error: relatedAssignmentsError } =
        await supabase
          .from("teaching_assignments")
          .select("id")
          .eq("grade_subject_id", gsRecord.id);

      if (relatedAssignmentsError) {
        throw new Error(`Failed to check assignments: ${relatedAssignmentsError.message}`);
      }

      const relatedAssignmentIds = (relatedAssignments || []).map((assignment: any) => assignment.id);

      const { count: marksCount, error: marksError } = relatedAssignmentIds.length > 0
        ? await supabase
            .from("marks")
            .select("id", { count: 'exact', head: true })
            .in("teaching_assignment_id", relatedAssignmentIds)
        : { count: 0, error: null };

      if (marksError) {
        throw new Error(`Failed to check marks: ${marksError.message}`);
      }

      if ((marksCount ?? 0) > 0) {
        throw new Error(
          `SCHEMA_LOCKED: This subject already has ${marksCount} mark(s) entered. ` +
          `Changing the schema would invalidate existing data. ` +
          `To proceed, delete all marks for this subject first.`
        );
      }
    }

    // 3. Check term status (only upcoming/active allowed)
    const { data: assignments, error: assignError } = await supabase
      .from("teaching_assignments")
      .select("*, terms(status)")
      .eq("grade_subject_id", gsRecord.id)
      .order("created_at", { ascending: false });

    if (assignError) {
      throw new Error(`Failed to check assignments: ${assignError.message}`);
    }

    // Check each assignment's term status
    for (const assignment of assignments || []) {
      const termStatus = (assignment as any).terms?.status;
      if (termStatus === 'closed') {
        throw new Error(
          `TERM_CLOSED: Cannot change schema. Marks have been recorded for Term ` +
          `${(assignment as any).terms?.term_number || 'unknown'} which is closed. ` +
          `Schema changes are only allowed for upcoming or active terms.`
        );
      }
    }

    // 4. If this is a stream-specific subject, validate schema compatibility
    const subjectStreamType = (gsRecord.subjects as any)?.stream_type;
    if (subjectStreamType) {
      const { data: newScheme, error: schemeError } = await supabase
        .from("assessment_schemes")
        .select("name")
        .eq("id", new_scheme_id)
        .single();

      if (schemeError) {
        throw new Error(`Failed to fetch new scheme: ${schemeError.message}`);
      }

      // Add warning about stream compatibility (informational)
      if (subjectStreamType === 'natural' && !newScheme?.name?.toLowerCase().includes('science')) {
        warnings.push(
          `Note: This subject is tagged as Natural Sciences, ` +
          `but the selected scheme "${newScheme.name}" may not be Science-compatible.`
        );
      }
      if (subjectStreamType === 'social' && !newScheme?.name?.toLowerCase().includes('social')) {
        warnings.push(
          `Note: This subject is tagged as Social Sciences, ` +
          `but the selected scheme "${newScheme.name}" may not be Social-compatible.`
        );
      }
    }

    // Ensure the new scheme is fully complete before allowing the switch
    await this.validateSchemeComplete(new_scheme_id);

    // 5. Perform the update
    const { error: updateError } = await supabase
      .from("grade_subject_schemes")
      .update({ scheme_id: new_scheme_id })
      .eq("grade_id", grade_id)
      .eq("subject_id", subject_id)
      .eq("academic_year_id", year_id);

    if (updateError) {
      throw new Error(`Failed to update scheme: ${updateError.message}`);
    }

    return { updated: true, warnings: warnings.length > 0 ? warnings : undefined };
  }

  async updateGradeSubjectStreamType(
    gradeId: string,
    subjectId: string,
    yearId: string,
    streamType: any
  ): Promise<void> {
    const supabase = await this.getClient();

    const { error } = await supabase
      .from("grade_subject_schemes")
      .update({ stream_type: streamType })
      .eq("grade_id", gradeId)
      .eq("subject_id", subjectId)
      .eq("academic_year_id", yearId);

    if (error) {
      throw new Error(`Failed to update stream type: ${error.message}`);
    }
  }
}
