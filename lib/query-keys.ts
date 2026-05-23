export const queryKeys = {
  staff: {
    all: ['staff'] as const,
    paginated: (params: { page?: number; pageSize?: number; role?: string; search?: string }) =>
      ['staff', 'paginated', params] as const,
    detail: (id: string) => ['staff', 'detail', id] as const,
  },
  assignments: {
    all: ['assignments'] as const,
  },
  academic: {
    years: ['academic', 'years'] as const,
    terms: (yearId: string) => ['academic', 'terms', yearId] as const,
    grades: {
      list: (yearId?: string) =>
        yearId ? ['academic', 'grades', 'list', yearId] as const : ['academic', 'grades', 'list'] as const,
      detail: (id: string) => ['academic', 'grades', 'detail', id] as const,
    },
    sections: (gradeId: string, yearId?: string) => 
      yearId ? ['academic', 'sections', gradeId, yearId] as const : ['academic', 'sections', gradeId] as const,
    subjects: ['academic', 'subjects'] as const,
    students: {
      all: ['academic', 'students'] as const,
      list: (params?: { page?: number; pageSize?: number; search?: string; gender?: string }) =>
        ['academic', 'students', 'list', params] as const,
      detail: (id: string) => ['academic', 'students', 'detail', id] as const,
    },
    schemes: {
      detail: (id: string) => ['academic', 'schemes', 'detail', id] as const,
    },
    gradeSubjects: (gradeId: string, yearId: string) =>
      ['academic', 'gradeSubjects', gradeId, yearId] as const,
    enrollmentSuggestions: (studentId: string, yearId: string) =>
      ['academic', 'enrollmentSuggestions', studentId, yearId] as const,
  },
  enrollments: {
    all: ['enrollments'] as const,
  },
} as const;

