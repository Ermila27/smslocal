import { cache } from "react";
import { GradingService } from "../service/grading.service";
import { SupabaseGradingRepository } from "@/infrastructure/supabase/repositories/grading/grading.repository";
import { TeachingAssignmentRepository } from "@/infrastructure/supabase/repositories/assignment.repository";
import { AcademicRepository } from "@/infrastructure/supabase/repositories/academic.repository";
import { AssessmentRepository } from "@/infrastructure/supabase/repositories/assessment.repository";
import { EnrollmentRepository } from "@/infrastructure/supabase/repositories/enrollment.repository";
import type { MarkEntryContext, TermOption } from "../types/grading.types";
import type { TermStatus } from "@/modules/academic/types/academic.types";

const getService = () => {
  return new GradingService(
    new SupabaseGradingRepository(),
    new TeachingAssignmentRepository(),
    new AcademicRepository(),
    new AssessmentRepository(),
    new EnrollmentRepository(),
  );
};

export const getMarkEntryContext = cache(
  async (
    teachingAssignmentId: string,
    componentId?: string,
    termId?: string,
  ): Promise<MarkEntryContext> => {
    const service = getService();
    const academicRepo = new AcademicRepository();
    const assignmentRepo = new TeachingAssignmentRepository();

    // 1. Get assignment to find the academic year
    const assignment = await assignmentRepo.findById(teachingAssignmentId);
    if (!assignment) {
      throw new Error("Teaching assignment not found.");
    }

    // 2. Get section to resolve academic year
    const section = await academicRepo.getSectionById(assignment.section_id);
    if (!section) {
      throw new Error("Section not found for this assignment.");
    }

    // 3. Fetch all terms for this academic year
    const allTerms = await academicRepo.getTermsByAcademicYear(
      section.academic_year_id,
    );
    if (allTerms.length === 0) {
      throw new Error(
        "No terms configured for the current academic year. Please ask the administrator to set up terms.",
      );
    }

    // 4. Resolve which term to use
    let selectedTermId = termId;

    if (!selectedTermId || !allTerms.some((t) => t.id === selectedTermId)) {
      const activeTerm = allTerms.find((t) => t.status === "active");
      const gradingTerm = allTerms.find((t) => t.status === "grading");
      selectedTermId = (activeTerm ?? gradingTerm ?? allTerms[0]).id;
    }

    // 5. Build term options for selector
    const terms: TermOption[] = allTerms.map((t) => ({
      id: t.id,
      termNumber: t.term_number,
      status: t.status as TermStatus,
      isLocked: !!t.is_locked,
    }));

    // 6. Fetch grading context
    const context = await service.getMarkEntryContext({
      teachingAssignmentId,
      termId: selectedTermId,
      componentId,
    });

    return {
      ...context,
      terms,
    };
  },
);
