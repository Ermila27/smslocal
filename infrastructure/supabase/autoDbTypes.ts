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
      enrollment_results: {
        Row: {
          created_at: string | null
          decided_at: string | null
          decided_by: string | null
          enrollment_id: string
          final_average: number | null
          id: string
          official_outcome: string
          recommended_outcome: string
          remarks: string | null
        }
        Insert: {
          created_at?: string | null
          decided_at?: string | null
          decided_by?: string | null
          enrollment_id: string
          final_average?: number | null
          id?: string
          official_outcome: string
          recommended_outcome: string
          remarks?: string | null
        }
        Update: {
          created_at?: string | null
          decided_at?: string | null
          decided_by?: string | null
          enrollment_id?: string
          final_average?: number | null
          id?: string
          official_outcome?: string
          recommended_outcome?: string
          remarks?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "enrollment_results_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollment_results_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: true
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollment_results_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: true
            referencedRelation: "vw_student_subject_totals"
            referencedColumns: ["enrollment_id"]
          },
        ]
      }
      enrollments: {
        Row: {
          created_at: string | null
          id: string
          section_id: string
          status: string | null
          student_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          section_id: string
          status?: string | null
          student_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          section_id?: string
          status?: string | null
          student_id?: string
        }
        Relationships: [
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
            foreignKeyName: "enrollments_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "vw_student_subject_totals"
            referencedColumns: ["section_id"]
          },
          {
            foreignKeyName: "enrollments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "vw_student_subject_totals"
            referencedColumns: ["student_id"]
          },
        ]
      }
      grade_subject_schemes: {
        Row: {
          academic_year_id: string
          created_at: string | null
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
          academic_year_id: string
          created_at?: string | null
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
          academic_year_id?: string
          created_at?: string | null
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
            foreignKeyName: "grade_subject_schemes_academic_year_id_fkey"
            columns: ["academic_year_id"]
            isOneToOne: false
            referencedRelation: "academic_years"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grade_subject_schemes_academic_year_id_fkey"
            columns: ["academic_year_id"]
            isOneToOne: false
            referencedRelation: "vw_student_subject_totals"
            referencedColumns: ["academic_year_id"]
          },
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
          {
            foreignKeyName: "grade_subject_schemes_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "vw_student_subject_totals"
            referencedColumns: ["subject_id"]
          },
        ]
      }
      grades: {
        Row: {
          created_at: string | null
          display_order: number | null
          education_level: string | null
          id: string
          is_active: boolean | null
          level_name: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          display_order?: number | null
          education_level?: string | null
          id?: string
          is_active?: boolean | null
          level_name: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          display_order?: number | null
          education_level?: string | null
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
          first_name: string
          id: string
          last_name: string
          phone: string | null
          relation_type: string | null
        }
        Insert: {
          created_at?: string | null
          first_name: string
          id?: string
          last_name: string
          phone?: string | null
          relation_type?: string | null
        }
        Update: {
          created_at?: string | null
          first_name?: string
          id?: string
          last_name?: string
          phone?: string | null
          relation_type?: string | null
        }
        Relationships: []
      }
      id_counters: {
        Row: {
          id_type: string
          seq: number | null
          year: number
        }
        Insert: {
          id_type: string
          seq?: number | null
          year: number
        }
        Update: {
          id_type?: string
          seq?: number | null
          year?: number
        }
        Relationships: []
      }
      marks: {
        Row: {
          component_id: string
          created_at: string | null
          created_by: string
          enrollment_id: string
          id: string
          mark_status: string | null
          raw_score: number | null
          teaching_assignment_id: string
          term_id: string
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          component_id: string
          created_at?: string | null
          created_by: string
          enrollment_id: string
          id?: string
          mark_status?: string | null
          raw_score?: number | null
          teaching_assignment_id: string
          term_id: string
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          component_id?: string
          created_at?: string | null
          created_by?: string
          enrollment_id?: string
          id?: string
          mark_status?: string | null
          raw_score?: number | null
          teaching_assignment_id?: string
          term_id?: string
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "marks_component_id_fkey"
            columns: ["component_id"]
            isOneToOne: false
            referencedRelation: "assessment_components"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marks_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marks_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marks_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "vw_student_subject_totals"
            referencedColumns: ["enrollment_id"]
          },
          {
            foreignKeyName: "marks_teaching_assignment_id_fkey"
            columns: ["teaching_assignment_id"]
            isOneToOne: false
            referencedRelation: "teaching_assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marks_teaching_assignment_id_fkey"
            columns: ["teaching_assignment_id"]
            isOneToOne: false
            referencedRelation: "vw_student_subject_totals"
            referencedColumns: ["teaching_assignment_id"]
          },
          {
            foreignKeyName: "marks_term_id_fkey"
            columns: ["term_id"]
            isOneToOne: false
            referencedRelation: "terms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marks_term_id_fkey"
            columns: ["term_id"]
            isOneToOne: false
            referencedRelation: "vw_student_subject_totals"
            referencedColumns: ["term_id"]
          },
          {
            foreignKeyName: "marks_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      sections: {
        Row: {
          academic_year_id: string
          created_at: string | null
          grade_id: string
          id: string
          is_active: boolean | null
          label: string
          max_capacity: number | null
          updated_at: string | null
        }
        Insert: {
          academic_year_id: string
          created_at?: string | null
          grade_id: string
          id?: string
          is_active?: boolean | null
          label: string
          max_capacity?: number | null
          updated_at?: string | null
        }
        Update: {
          academic_year_id?: string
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
            foreignKeyName: "sections_academic_year_id_fkey"
            columns: ["academic_year_id"]
            isOneToOne: false
            referencedRelation: "academic_years"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sections_academic_year_id_fkey"
            columns: ["academic_year_id"]
            isOneToOne: false
            referencedRelation: "vw_student_subject_totals"
            referencedColumns: ["academic_year_id"]
          },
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
          email: string | null
          first_name: string
          gender: string | null
          hire_date: string | null
          id: string
          is_active: boolean | null
          last_name: string
          middle_name: string | null
          must_change_password: boolean | null
          national_id: string | null
          phone: string | null
          photo_url: string | null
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
          email?: string | null
          first_name: string
          gender?: string | null
          hire_date?: string | null
          id?: string
          is_active?: boolean | null
          last_name: string
          middle_name?: string | null
          must_change_password?: boolean | null
          national_id?: string | null
          phone?: string | null
          photo_url?: string | null
          role: string
          staff_id_string: string
          updated_at?: string | null
          user_id?: string | null
          username?: string | null
        }
        Update: {
          created_at?: string | null
          deleted_at?: string | null
          department?: string | null
          email?: string | null
          first_name?: string
          gender?: string | null
          hire_date?: string | null
          id?: string
          is_active?: boolean | null
          last_name?: string
          middle_name?: string | null
          must_change_password?: boolean | null
          national_id?: string | null
          phone?: string | null
          photo_url?: string | null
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
          created_at: string | null
          guardian_id: string
          id: string
          is_primary: boolean | null
          relationship: string | null
          student_id: string
        }
        Insert: {
          created_at?: string | null
          guardian_id: string
          id?: string
          is_primary?: boolean | null
          relationship?: string | null
          student_id: string
        }
        Update: {
          created_at?: string | null
          guardian_id?: string
          id?: string
          is_primary?: boolean | null
          relationship?: string | null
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
          {
            foreignKeyName: "student_guardians_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "vw_student_subject_totals"
            referencedColumns: ["student_id"]
          },
        ]
      }
      student_term_results: {
        Row: {
          academic_year_id: string
          average: number
          enrollment_id: string
          finalized_at: string
          finalized_by: string
          id: string
          rank: number
          section_id: string
          student_id: string
          subjects_snapshot: Json | null
          term_id: string
          total_subjects: number
        }
        Insert: {
          academic_year_id: string
          average: number
          enrollment_id: string
          finalized_at?: string
          finalized_by: string
          id?: string
          rank: number
          section_id: string
          student_id: string
          subjects_snapshot?: Json | null
          term_id: string
          total_subjects: number
        }
        Update: {
          academic_year_id?: string
          average?: number
          enrollment_id?: string
          finalized_at?: string
          finalized_by?: string
          id?: string
          rank?: number
          section_id?: string
          student_id?: string
          subjects_snapshot?: Json | null
          term_id?: string
          total_subjects?: number
        }
        Relationships: [
          {
            foreignKeyName: "student_term_results_academic_year_id_fkey"
            columns: ["academic_year_id"]
            isOneToOne: false
            referencedRelation: "academic_years"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_term_results_academic_year_id_fkey"
            columns: ["academic_year_id"]
            isOneToOne: false
            referencedRelation: "vw_student_subject_totals"
            referencedColumns: ["academic_year_id"]
          },
          {
            foreignKeyName: "student_term_results_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_term_results_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "vw_student_subject_totals"
            referencedColumns: ["enrollment_id"]
          },
          {
            foreignKeyName: "student_term_results_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "section_status_summary"
            referencedColumns: ["section_id"]
          },
          {
            foreignKeyName: "student_term_results_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "sections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_term_results_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "vw_student_subject_totals"
            referencedColumns: ["section_id"]
          },
          {
            foreignKeyName: "student_term_results_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_term_results_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "vw_student_subject_totals"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "student_term_results_term_id_fkey"
            columns: ["term_id"]
            isOneToOne: false
            referencedRelation: "terms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_term_results_term_id_fkey"
            columns: ["term_id"]
            isOneToOne: false
            referencedRelation: "vw_student_subject_totals"
            referencedColumns: ["term_id"]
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
          student_id: string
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
          student_id: string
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
          student_id?: string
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
      teaching_assignments: {
        Row: {
          assigned_at: string
          created_at: string | null
          created_by: string | null
          ended_at: string | null
          grade_subject_id: string
          id: string
          is_active: boolean
          section_id: string
          staff_id: string
          updated_at: string | null
        }
        Insert: {
          assigned_at?: string
          created_at?: string | null
          created_by?: string | null
          ended_at?: string | null
          grade_subject_id: string
          id?: string
          is_active?: boolean
          section_id: string
          staff_id: string
          updated_at?: string | null
        }
        Update: {
          assigned_at?: string
          created_at?: string | null
          created_by?: string | null
          ended_at?: string | null
          grade_subject_id?: string
          id?: string
          is_active?: boolean
          section_id?: string
          staff_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "teaching_assignments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teaching_assignments_grade_subject_id_fkey"
            columns: ["grade_subject_id"]
            isOneToOne: false
            referencedRelation: "grade_subject_schemes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teaching_assignments_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "section_status_summary"
            referencedColumns: ["section_id"]
          },
          {
            foreignKeyName: "teaching_assignments_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "sections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teaching_assignments_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "vw_student_subject_totals"
            referencedColumns: ["section_id"]
          },
          {
            foreignKeyName: "teaching_assignments_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      terms: {
        Row: {
          academic_year_id: string
          created_at: string | null
          end_date: string | null
          id: string
          is_locked: boolean | null
          start_date: string | null
          status: string | null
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
          status?: string | null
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
          status?: string | null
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
            referencedRelation: "vw_student_subject_totals"
            referencedColumns: ["academic_year_id"]
          },
        ]
      }
    }
    Views: {
      section_status_summary: {
        Row: {
          academic_year_id: string | null
          current_students: number | null
          level_name: string | null
          max_capacity: number | null
          remaining_spots: number | null
          section_id: string | null
          section_name: string | null
          status: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sections_academic_year_id_fkey"
            columns: ["academic_year_id"]
            isOneToOne: false
            referencedRelation: "academic_years"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sections_academic_year_id_fkey"
            columns: ["academic_year_id"]
            isOneToOne: false
            referencedRelation: "vw_student_subject_totals"
            referencedColumns: ["academic_year_id"]
          },
        ]
      }
      vw_student_subject_totals: {
        Row: {
          academic_year_id: string | null
          enrollment_id: string | null
          final_score: number | null
          section_id: string | null
          section_label: string | null
          student_full_name: string | null
          student_id: string | null
          subject_id: string | null
          subject_name: string | null
          teaching_assignment_id: string | null
          term_id: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      create_term: {
        Args: { p_academic_year_id: string; p_term_number: number }
        Returns: string
      }
      finalize_term_results: {
        Args: {
          p_finalized_by: string
          p_section_id: string
          p_term_id: string
        }
        Returns: undefined
      }
      fn_can_activate_year: { Args: { p_year_id: string }; Returns: boolean }
      fn_can_open_registration: {
        Args: { p_year_id: string }
        Returns: boolean
      }
      fn_get_grades_stats: {
        Args: { p_year_id: string }
        Returns: {
          created_at: string
          display_order: number
          education_level: string
          id: string
          is_active: boolean
          is_configured: boolean
          level_name: string
          sections_count: number
          students_count: number
          updated_at: string
        }[]
      }
      generate_staff_id: { Args: never; Returns: string }
      generate_student_id: { Args: never; Returns: string }
      seed_grade_level: {
        Args: { p_dry_run?: boolean; p_level: string }
        Returns: Json
      }
      transition_academic_year_status: {
        Args: { p_new_status: string; p_year_id: string }
        Returns: undefined
      }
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
