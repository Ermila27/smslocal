export const queryKeys = {
  staff: {
    all: ['staff'] as const,
    paginated: (params: { page?: number; pageSize?: number; role?: string; search?: string }) =>
      ['staff', 'paginated', params] as const,
    detail: (id: string) => ['staff', 'detail', id] as const,
  },
  assignments: {
    all: ['assignments'] as const,
    bySectionAndTerm: (sectionId: string, termId: string) =>
      ['assignments', 'section', sectionId, 'term', termId] as const,
    bySectionsAndTerm: (sectionIds: string[], termId: string) =>
      ['assignments', 'sections', sectionIds.sort(), 'term', termId] as const,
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
  },
} as const;

