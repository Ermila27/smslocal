"use server";

import { createSupabaseServerClient } from "@/infrastructure/supabase/server";
import { SupabaseGradingRepository } from "@/infrastructure/supabase/repositories/grading/grading.repository";
import { TeachingAssignmentRepository } from "@/infrastructure/supabase/repositories/assignment.repository";
import { AcademicRepository } from "@/infrastructure/supabase/repositories/academic.repository";
import { AssessmentRepository } from "@/infrastructure/supabase/repositories/assessment.repository";
import { EnrollmentRepository } from "@/infrastructure/supabase/repositories/enrollment.repository";
import { GradingResultService } from "../service/grading-result.service";
import { AuthService } from "@/modules/auth/service/auth.service";
import { handleError, createError, type AppErrorResult } from "@/core/errors";
import type { StudentTermResult } from "../types/grading-results.types";

const getGradingResultService = () => {
  return new GradingResultService(
    new SupabaseGradingRepository(),
    new TeachingAssignmentRepository(),
    new AcademicRepository(),
    new AssessmentRepository(),
    new EnrollmentRepository(),
  );
};

const getAuthService = async () => {
  const supabase = await createSupabaseServerClient();
  return new AuthService(supabase);
};

export async function finalizeTermResultsAction(
  sectionId: string,
  termId: string,
): Promise<{ success: boolean; data?: StudentTermResult[]; error?: AppErrorResult }> {
  try {
    const authService = await getAuthService();
    const currentUser = await authService.getCurrentUser();

    if (!currentUser) {
      throw createError.unauthorized();
    }
    if (currentUser.role !== "admin") {
      throw createError.forbidden("Admin access required.");
    }

    const gradingResultService = getGradingResultService();
    await gradingResultService.finalizeTermResults(sectionId, termId, currentUser.staffId);

    const results = await gradingResultService.getTermResults(sectionId, termId);

    return { success: true, data: results };
  } catch (error) {
    return { success: false, error: handleError(error) };
  }
}
