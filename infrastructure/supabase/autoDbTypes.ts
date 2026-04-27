export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      academic_years: {
        Row: {
          created_at: string | null
          id: string
          is_current: boolean | null
          label: string
          status: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_current?: boolean | null
          label: string
          status?: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          is_current?: boolean | null
          label?: string
          status?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      assessment_components: {
        Row: {
          created_at: string | null
          id: string
          label: string
          max_mark: number
          scheme_id: string
          updated_at: string | null
          weight_percentage: number
        }
        Insert: {
          created_at?: string | null
          id?: string
          label: string
          max_mark: number
          scheme_id: string
          updated_at?: string | null
          weight_percentage: number
        }
        Update: {
          created_at?: string | null
          id?: string
          label?: string
          max_mark?: number
          scheme_id?: string
          updated_at?: string | null
          weight_percentage?: number
        }
        Relationships: [
          {
            foreignKeyName: "assessment_components_scheme_id_fkey"
            columns: ["scheme_id"]
            isOneToOne: false
            referencedRelation: "assessment_schemes"
            referencedColumns: ["id"]
          },
        ]
      }
      assessment_schemes: {
        Row: {
          created_at: string | null
          id: string
          is_active: boolean | null
          name: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      assignments: {
        Row: {
          created_at: string | null
          created_by: string | null
          grade_subject_id: string
          id: string
          is_active: boolean | null
          section_id: string
          staff_id: string | null
          term_id: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          grade_subject_id: string
          id?: string
          is_active?: boolean | null
          section_id: string
          staff_id?: string | null
          term_id: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          grade_subject_id?: string
          id?: string
          is_active?: boolean | null
          section_id?: string
          staff_id?: string | null
          term_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "assignments_grade_subject_id_fkey"
            columns: ["grade_subject_id"]
            isOneToOne: false
            referencedRelation: "grade_subject_schemes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignments_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "section_status_summary"
            referencedColumns: ["section_id"]
          },
          {
            foreignKeyName: "assignments_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "sections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignments_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignments_term_id_fkey"
            columns: ["term_id"]
            isOneToOne: false
            referencedRelation: "terms"
            referencedColumns: ["id"]
          },
        ]
      }
      enrollments: {
        Row: {
          academic_year_id: string
          conduct_grade: string | null
          created_at: string | null
          final_average: number | null
          id: string
          section_id: string
          status: string
          student_id: string
          updated_at: string | null
        }
        Insert: {
          academic_year_id: string
          conduct_grade?: string | null
          created_at?: string | null
          final_average?: number | null
          id?: string
          section_id: string
          status?: string
          student_id: string
          updated_at?: string | null
        }
        Update: {
          academic_year_id?: string
          conduct_grade?: string | null
          created_at?: string | null
          final_average?: number | null
          id?: string
          section_id?: string
          status?: string
          student_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "enrollments_academic_year_id_fkey"
            columns: ["academic_year_id"]
            isOneToOne: false
            referencedRelation: "academic_years"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_academic_year_id_fkey"
            columns: ["academic_year_id"]
            isOneToOne: false
            referencedRelation: "academic_years_with_stats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "section_status_summary"
            referencedColumns: ["section_id"]
          },
          {
            foreignKeyName: "enrollments_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "sections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      grade_subject_schemes: {
        Row: {
          created_at: string | null
          effective_from: string | null
          effective_until: string | null
          grade_id: string
          id: string
          is_active: boolean | null
          is_optional: boolean | null
          scheme_id: string
          stream_type: string | null
          subject_id: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          effective_from?: string | null
          effective_until?: string | null
          grade_id: string
          id?: string
          is_active?: boolean | null
          is_optional?: boolean | null
          scheme_id: string
          stream_type?: string | null
          subject_id: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          effective_from?: string | null
          effective_until?: string | null
          grade_id?: string
          id?: string
          is_active?: boolean | null
          is_optional?: boolean | null
          scheme_id?: string
          stream_type?: string | null
          subject_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "grade_subject_schemes_grade_id_fkey"
            columns: ["grade_id"]
            isOneToOne: false
            referencedRelation: "grades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grade_subject_schemes_scheme_id_fkey"
            columns: ["scheme_id"]
            isOneToOne: false
            referencedRelation: "assessment_schemes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grade_subject_schemes_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      grades: {
        Row: {
          created_at: string | null
          display_order: number
          education_level: string
          id: string
          is_active: boolean | null
          level_name: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          display_order?: number
          education_level?: string
          id?: string
          is_active?: boolean | null
          level_name: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          display_order?: number
          education_level?: string
          id?: string
          is_active?: boolean | null
          level_name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      guardians: {
        Row: {
          created_at: string | null
          full_name: string
          id: string
          phone: string | null
          relation: string | null
        }
        Insert: {
          created_at?: string | null
          full_name: string
          id?: string
          phone?: string | null
          relation?: string | null
        }
        Update: {
          created_at?: string | null
          full_name?: string
          id?: string
          phone?: string | null
          relation?: string | null
        }
        Relationships: []
      }
      id_counters: {
        Row: {
          staff_seq: number | null
          student_seq: number | null
          year: string
        }
        Insert: {
          staff_seq?: number | null
          student_seq?: number | null
          year: string
        }
        Update: {
          staff_seq?: number | null
          student_seq?: number | null
          year?: string
        }
        Relationships: []
      }
      marks: {
        Row: {
          assignment_id: string
          change_history: Json | null
          component_id: string
          created_at: string | null
          enrollment_id: string
          id: string
          raw_score: number | null
          recorded_by: string | null
          status: string
          updated_at: string | null
        }
        Insert: {
          assignment_id: string
          change_history?: Json | null
          component_id: string
          created_at?: string | null
          enrollment_id: string
          id?: string
          raw_score?: number | null
          recorded_by?: string | null
          status?: string
          updated_at?: string | null
        }
        Update: {
          assignment_id?: string
          change_history?: Json | null
          component_id?: string
          created_at?: string | null
          enrollment_id?: string
          id?: string
          raw_score?: number | null
          recorded_by?: string | null
          status?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "marks_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marks_component_id_fkey"
            columns: ["component_id"]
            isOneToOne: false
            referencedRelation: "assessment_components"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marks_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
        ]
      }
      sections: {
        Row: {
          created_at: string | null
          grade_id: string
          id: string
          is_active: boolean | null
          label: string
          max_capacity: number | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          grade_id: string
          id?: string
          is_active?: boolean | null
          label: string
          max_capacity?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          grade_id?: string
          id?: string
          is_active?: boolean | null
          label?: string
          max_capacity?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sections_grade_id_fkey"
            columns: ["grade_id"]
            isOneToOne: false
            referencedRelation: "grades"
            referencedColumns: ["id"]
          },
        ]
      }
      staff: {
        Row: {
          created_at: string | null
          deleted_at: string | null
          department: string | null
          first_name: string
          id: string
          is_active: boolean | null
          last_name: string
          middle_name: string | null
          must_change_password: boolean | null
          national_id: string | null
          role: string
          staff_id_string: string
          updated_at: string | null
          user_id: string | null
          username: string | null
        }
        Insert: {
          created_at?: string | null
          deleted_at?: string | null
          department?: string | null
          first_name: string
          id?: string
          is_active?: boolean | null
          last_name: string
          middle_name?: string | null
          must_change_password?: boolean | null
          national_id?: string | null
          role: string
          staff_id_string?: string
          updated_at?: string | null
          user_id?: string | null
          username?: string | null
        }
        Update: {
          created_at?: string | null
          deleted_at?: string | null
          department?: string | null
          first_name?: string
          id?: string
          is_active?: boolean | null
          last_name?: string
          middle_name?: string | null
          must_change_password?: boolean | null
          national_id?: string | null
          role?: string
          staff_id_string?: string
          updated_at?: string | null
          user_id?: string | null
          username?: string | null
        }
        Relationships: []
      }
      student_guardians: {
        Row: {
          guardian_id: string
          id: string
          is_primary: boolean | null
          student_id: string
        }
        Insert: {
          guardian_id: string
          id?: string
          is_primary?: boolean | null
          student_id: string
        }
        Update: {
          guardian_id?: string
          id?: string
          is_primary?: boolean | null
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_guardians_guardian_id_fkey"
            columns: ["guardian_id"]
            isOneToOne: false
            referencedRelation: "guardians"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_guardians_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      students: {
        Row: {
          address: string | null
          created_at: string | null
          date_of_birth: string | null
          deleted_at: string | null
          father_name: string
          first_name: string
          gender: string | null
          grand_father_name: string | null
          id: string
          is_active: boolean | null
          phone: string | null
          student_id_string: string
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          address?: string | null
          created_at?: string | null
          date_of_birth?: string | null
          deleted_at?: string | null
          father_name: string
          first_name: string
          gender?: string | null
          grand_father_name?: string | null
          id?: string
          is_active?: boolean | null
          phone?: string | null
          student_id_string: string
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          address?: string | null
          created_at?: string | null
          date_of_birth?: string | null
          deleted_at?: string | null
          father_name?: string
          first_name?: string
          gender?: string | null
          grand_father_name?: string | null
          id?: string
          is_active?: boolean | null
          phone?: string | null
          student_id_string?: string
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      subjects: {
        Row: {
          category: string | null
          code: string | null
          created_at: string | null
          id: string
          is_active: boolean | null
          is_core: boolean | null
          name: string
          updated_at: string | null
        }
        Insert: {
          category?: string | null
          code?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          is_core?: boolean | null
          name: string
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          code?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          is_core?: boolean | null
          name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      terms: {
        Row: {
          academic_year_id: string
          created_at: string | null
          end_date: string | null
          id: string
          is_locked: boolean | null
          start_date: string | null
          status: string
          term_number: number
          updated_at: string | null
        }
        Insert: {
          academic_year_id: string
          created_at?: string | null
          end_date?: string | null
          id?: string
          is_locked?: boolean | null
          start_date?: string | null
          status?: string
          term_number: number
          updated_at?: string | null
        }
        Update: {
          academic_year_id?: string
          created_at?: string | null
          end_date?: string | null
          id?: string
          is_locked?: boolean | null
          start_date?: string | null
          status?: string
          term_number?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "terms_academic_year_id_fkey"
            columns: ["academic_year_id"]
            isOneToOne: false
            referencedRelation: "academic_years"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "terms_academic_year_id_fkey"
            columns: ["academic_year_id"]
            isOneToOne: false
            referencedRelation: "academic_years_with_stats"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      academic_years_with_stats: {
        Row: {
          created_at: string | null
          id: string | null
          is_current: boolean | null
          label: string | null
          status: string | null
          terms_count: number | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string | null
          is_current?: boolean | null
          label?: string | null
          status?: string | null
          terms_count?: never
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string | null
          is_current?: boolean | null
          label?: string | null
          status?: string | null
          terms_count?: never
          updated_at?: string | null
        }
        Relationships: []
      }
      section_status_summary: {
        Row: {
          current_students: number | null
          level_name: string | null
          max_capacity: number | null
          remaining_spots: number | null
          section_id: string | null
          section_name: string | null
          status: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      create_term: {
        Args: { p_academic_year_id: string; p_term_number: number }
        Returns: string
      }
      fn_can_activate_year: { Args: { p_year_id: string }; Returns: boolean }
      fn_can_assign_teachers: { Args: { p_year_id: string }; Returns: boolean }
      fn_can_create_grades: { Args: { p_year_id: string }; Returns: boolean }
      fn_can_create_sections: { Args: { p_year_id: string }; Returns: boolean }
      fn_can_create_terms: { Args: { p_year_id: string }; Returns: boolean }
      fn_can_open_registration: {
        Args: { p_year_id: string }
        Returns: boolean
      }
      fn_can_register_students: {
        Args: { p_year_id: string }
        Returns: boolean
      }
      fn_get_setup_status: { Args: { p_year_id: string }; Returns: Json }
      generate_staff_id: { Args: never; Returns: string }
      generate_student_id: { Args: never; Returns: string }
      seed_default_subjects: { Args: never; Returns: Json }
      seed_grade_level: {
        Args: { p_dry_run?: boolean; p_level: string }
        Returns: Json
      }
      transition_academic_year_status:
        | {
            Args: { p_new_status: string; p_year_id: string }
            Returns: undefined
          }
        | { Args: { pnewstatus: string; pyearid: string }; Returns: undefined }
      transition_term_status: {
        Args: { p_new_status: string; p_term_id: string }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
