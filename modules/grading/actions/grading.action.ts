"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/infrastructure/supabase/server";
import { SupabaseGradingRepository } from "@/infrastructure/supabase/repositories/grading/grading.repository";
import { TeachingAssignmentRepository } from "@/infrastructure/supabase/repositories/assignment.repository";
import { AcademicRepository } from "@/infrastructure/supabase/repositories/academic.repository";
import { AssessmentRepository } from "@/infrastructure/supabase/repositories/assessment.repository";
import { EnrollmentRepository } from "@/infrastructure/supabase/repositories/enrollment.repository";
import { GradingService } from "../service/grading.service";
import { AuthService } from "@/modules/auth/service/auth.service";
import { handleError, type AppErrorResult } from "@/core/errors";
import { SaveMarksSchema } from "../validation/grading.schema";
import type { SubjectTotalRow } from "../repository/grading.repository.interface";

/**
 * Helper to instantiate the GradingService with its required repositories.
 */
const getGradingService = () => {
  return new GradingService(
    new SupabaseGradingRepository(),
    new TeachingAssignmentRepository(),
    new AcademicRepository(),
    new AssessmentRepository(),
    new EnrollmentRepository(),
  );
};

/**
 * Helper to get the Auth Service.
 */
const getAuthService = async () => {
  const supabase = await createSupabaseServerClient();
  return new AuthService(supabase);
};

/**
 * ---------------------------------------------------------
 * SERVER ACTION: Save Marks
 * ---------------------------------------------------------
 * Acts as the secure pipeline between the UI and the GradingService.
 * Enforces Zod schema validation and extracts the current teacher's identity.
 */
export async function saveMarksAction(
  payload: unknown,
): Promise<{ success: boolean; error?: AppErrorResult }> {
  try {
    // 1. Authenticate & Authorize User
    const authService = await getAuthService();
    const currentUser = await authService.getCurrentUser();

    // Only teachers are allowed to save marks directly through this pipeline.
    if (!currentUser || currentUser.role !== "teacher") {
      return {
        success: false,
        error: {
          code: "FORBIDDEN",
          message: "You must be logged in as a teacher to save marks.",
        },
      };
    }

    // 2. Validate Input Payload using Zod
    const parsed = SaveMarksSchema.safeParse(payload);
    if (!parsed.success) {
      // Return the first friendly error message from Zod
      return {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0].message,
          details: parsed.error.format(),
        },
      };
    }

    // 3. Execute Core Business Logic via Service
    const gradingService = getGradingService();

    // We pass `currentUser.staffId` into the service to ensure this teacher actually owns the assignment!
    await gradingService.saveMarks(parsed.data, currentUser.staffId);

    // 4. Revalidate UI
    revalidatePath("/teacher/grading", "layout");

    return { success: true };
  } catch (error) {
    // Standardized error handling catches all `createError` instances thrown by the service
    return { success: false, error: handleError(error) };
  }
}

/**
 * ---------------------------------------------------------
 * SERVER ACTION: Get Student Total (Insight Drawer)
 * ---------------------------------------------------------
 * Lazy-fetches a single student's computed subject total.
 * Called only when the teacher opens the insight drawer.
 */
export async function getStudentTotalAction(
  teachingAssignmentId: string,
  termId: string,
  enrollmentId: string,
): Promise<{ success: boolean; data?: SubjectTotalRow; error?: AppErrorResult }> {
  try {
    const authService = await getAuthService();
    const currentUser = await authService.getCurrentUser();

    if (!currentUser || currentUser.role !== "teacher") {
      return { success: false, error: { code: "FORBIDDEN", message: "Unauthorized." } };
    }

    const repo = new SupabaseGradingRepository();
    const rows = await repo.getStudentSubjectTotals(teachingAssignmentId, termId, enrollmentId);

    return { success: true, data: rows[0] ?? null };
  } catch (error) {
    return { success: false, error: handleError(error) };
  }
}
