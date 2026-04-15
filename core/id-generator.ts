// core/id-generator.ts

// `. The Anatomy of your ID
// The final output follows a standard institutional format used in most Ethiopian schools:

// Format: [PREFIX]/[SEQUENCE]/[YEAR]
// Student ID Example: NSR/0001/2026, NSR/0002/2026, ..., NSR/9999/2026
// Staff ID Example: STF/0001/2026`

import { createSupabaseServerClient } from "@/infrastructure/supabase/server";
import type { Database } from "@/infrastructure/supabase/database.types";

export class IdGenerator {
  static async generateStudentId(year?: string): Promise<string> {
    const supabase = await createSupabaseServerClient();

    // We use a cast to (any) because the auto-generated types in autoDbTypes.ts
    // don't yet know about the new function signature from the migration.
    const { data, error } = (await (supabase as any).rpc(
      "generate_student_id",
      {
        p_year: year || null,
      },
    )) as { data: string | null; error: any };

    if (error) {
      throw new Error(`Student ID generation failed: ${error.message}`);
    }
    if (!data) {
      throw new Error("Failed to generate student ID - no data returned");
    }

    return data;
  }

  static async generateStaffId(year?: string): Promise<string> {
    const supabase = await createSupabaseServerClient();

    const { data, error } = (await (supabase as any).rpc("generate_staff_id", {
      p_year: year || null,
    })) as { data: string | null; error: any };

    if (error) {
      throw new Error(`Staff ID generation failed: ${error.message}`);
    }
    if (!data) {
      throw new Error("Failed to generate staff ID - no data returned");
    }

    return data;
  }
}
