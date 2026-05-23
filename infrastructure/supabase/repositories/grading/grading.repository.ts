import { createSupabaseServerClient } from "../../server";
import type {
  GradingRepository,
  RawMarkRow,
  MarkUpsertPayload,
  SubjectTotalRow,
} from "@/modules/grading/repository/grading.repository.interface";
import type {
  StudentTermResult,
  FinalizedSubjectResult,
} from "@/modules/grading/types/grading-results.types";
import type { Database } from "../../autoDbTypes";

type SelectedMark = {
  id: string;
  enrollment_id: string;
  component_id: string;
  term_id: string | null;
  raw_score: number | null;
  mark_status: string | null;
};

/**
 * ---------------------------------------------------------
 * GRADING REPOSITORY IMPLEMENTATION (SUPABASE)
 * ---------------------------------------------------------
 *
 * SCOPE: This repository ONLY owns the `marks` table.
 * It is a pure persistence gateway for grading context.
 */
export class SupabaseGradingRepository implements GradingRepository {
  private async getClient() {
    return createSupabaseServerClient();
  }

  // =========================================================
  // 1. READ MARKS (SINGLE-COMPONENT MODE)
  // =========================================================
  async getMarksByComponent(
    teachingAssignmentId: string,
    termId: string,
    componentId: string,
  ): Promise<RawMarkRow[]> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("marks")
      .select(
        `
        id,
        enrollment_id,
        component_id,
        term_id,
        raw_score,
        mark_status
      `,
      )
      .eq("teaching_assignment_id" as never, teachingAssignmentId)
      .eq("term_id", termId)
      .eq("component_id", componentId);

    if (error) {
      throw new Error(`Failed to fetch component marks: ${error.message}`);
    }

    return (data ?? []).map((row: SelectedMark) => ({
      id: row.id,
      enrollmentId: row.enrollment_id,
      componentId: row.component_id,
      termId: row.term_id!,
      rawScore: row.raw_score,
      markStatus: row.mark_status as "ABSENT" | null,
    }));
  }

  // =========================================================
  // 2. READ MARKS (GRID MODE)
  // =========================================================
  async getMarksByTerm(
    teachingAssignmentId: string,
    termId: string,
  ): Promise<RawMarkRow[]> {
    const supabase = await this.getClient();

    const { data, error } = await supabase
      .from("marks")
      .select(
        `
        id,
        enrollment_id,
        component_id,
        term_id,
        raw_score,
        mark_status
      `,
      )
      .eq("teaching_assignment_id" as never, teachingAssignmentId)
      .eq("term_id", termId);

    if (error) {
      throw new Error(`Failed to fetch term marks: ${error.message}`);
    }

    return (data ?? []).map((row: SelectedMark) => ({
      id: row.id,
      enrollmentId: row.enrollment_id,
      componentId: row.component_id,
      termId: row.term_id!,
      rawScore: row.raw_score,
      markStatus: row.mark_status as "ABSENT" | null,
    }));
  }

  // =========================================================
  // 3. WRITE MARKS (BULK UPSERT)
  // =========================================================
  async saveMarks(marks: MarkUpsertPayload[], staffId: string): Promise<void> {
    if (marks.length === 0) return;

    const supabase = await this.getClient();

    const now = new Date().toISOString();

    const payload = marks.map((m) => ({
      enrollment_id: m.enrollmentId,
      teaching_assignment_id: m.teachingAssignmentId,
      component_id: m.componentId,
      term_id: m.termId,
      raw_score: m.rawScore,
      mark_status: m.markStatus,
      created_by: staffId,
      updated_by: staffId,
      updated_at: now,
    }));

    const { error } = await supabase.from("marks").upsert(payload as never, {
      onConflict:
        "enrollment_id, teaching_assignment_id, component_id, term_id",
      ignoreDuplicates: false,
    });

    if (error) {
      throw new Error(`Failed to save marks: ${error.message}`);
    }
  }

  // =========================================================
  // 4. CALCULATED TOTALS (vw_student_subject_totals)
  // =========================================================
  async getStudentSubjectTotals(
    teachingAssignmentId: string,
    termId: string,
    enrollmentId?: string,
  ): Promise<SubjectTotalRow[]> {
    const supabase = await this.getClient();

    let query = supabase
      .from("vw_student_subject_totals")
      .select("*");

    if (enrollmentId) {
      query = query.eq("enrollment_id", enrollmentId);
    }

    query = query.order("student_full_name", { ascending: true });

    const { data, error } = await query;

    if (error) {
      throw new Error(`Failed to fetch student subject totals: ${error.message}`);
    }

    return (data ?? [])
      .filter((row) => row.term_id === termId)
      .map((row: Database["public"]["Views"]["vw_student_subject_totals"]["Row"]) => ({
        student_id: row.student_id!,
        enrollment_id: row.enrollment_id!,
        student_full_name: row.student_full_name!,
        term_id: row.term_id!,
        academic_year_id: row.academic_year_id!,
        section_id: row.section_id!,
        section_label: row.section_label!,
        subject_id: row.subject_id!,
        subject_name: row.subject_name!,
        teaching_assignment_id: row.teaching_assignment_id!,
        final_score: Number(row.final_score ?? 0),
      }));
  }


  async finalizeTermResults(
    sectionId: string,
    termId: string,
    finalizedBy: string
  ): Promise<void> {
    const supabase = await this.getClient();

    const { error } = await (supabase.rpc as unknown as (
      name: string,
      args: Record<string, unknown>
    ) => { error: { message: string } | null })(
      'finalize_term_results',
      {
        p_section_id: sectionId,
        p_term_id: termId,
        p_finalized_by: finalizedBy,
      }
    );

    if (error) {
      throw new Error(`[FINALIZE_TERM_FAILED] ${error.message}`);
    }
  }

  async isTermFinalized(
    sectionId: string,
    termId: string,
  ): Promise<boolean> {
    const supabase = await this.getClient();

    const { count, error } = await supabase
      .from('student_term_results' as never)
      .select('*', { count: 'exact', head: true })
      .eq('section_id' as never, sectionId)
      .eq('term_id' as never, termId);

    if (error) {
      throw new Error(`Failed to check term finalization: ${error.message}`);
    }

    return (count ?? 0) > 0;
  }

  async getTermResults(
    sectionId: string,
    termId: string
  ): Promise<StudentTermResult[]> {
    const supabase = await this.getClient();

    type AnyQueryBuilder = {
      from: (table: string) => {
        select: (columns: string) => {
          eq: (col: string, val: string) => any;
          order: (col: string, dir: { ascending: boolean }) => any;
        };
      };
    };
    const { data, error } = await (supabase as unknown as AnyQueryBuilder)
      .from('student_term_results')
      .select(`
        enrollment_id,
        student_id,
        section_id,
        term_id,
        average,
        rank,
        total_subjects,
        subjects_snapshot,
        finalized_at,
        students!inner(id, first_name, father_name),
        sections!inner(id, label),
        terms!inner(id, term_number)
      `)
      .eq('section_id', sectionId)
      .eq('term_id', termId)
      .order('rank', { ascending: true });

    if (error) {
      throw new Error(`Failed to fetch term results: ${error.message}`);
    }

    type RawResultRow = {
      enrollment_id: string;
      student_id: string;
      section_id: string;
      term_id: string;
      average: number;
      rank: number;
      total_subjects: number;
      subjects_snapshot: unknown;
      finalized_at: string;
      students: { first_name: string; father_name: string } | null;
      sections: { label: string } | null;
      terms: { term_number: number } | null;
    };

    return (data ?? []).map((row: RawResultRow) => {
      const snapshot = Array.isArray(row.subjects_snapshot) ? row.subjects_snapshot : [];
      const subjects: FinalizedSubjectResult[] = snapshot.map((s: Record<string, unknown>) => ({
        subjectId: String(s.subject_id ?? ''),
        subjectName: String(s.subject_name ?? ''),
        finalScore: Number(s.score ?? 0),
      }));

      const firstName = row.students?.first_name ?? '';
      const fatherName = row.students?.father_name ?? '';
      const studentName = [firstName, fatherName].filter(Boolean).join(' ');

      return {
        enrollmentId: row.enrollment_id,
        studentId: row.student_id,
        studentName,
        sectionId: row.section_id,
        sectionName: row.sections?.label ?? '',
        termId: row.term_id,
        termName: `Term ${row.terms?.term_number ?? ''}`,
        average: Number(row.average),
        rank: row.rank,
        totalSubjects: row.total_subjects,
        subjects,
        finalizedAt: row.finalized_at,
      };
    });
  }
}
