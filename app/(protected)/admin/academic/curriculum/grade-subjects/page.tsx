import Link from 'next/link';
import { createSupabaseServerClient } from '@/infrastructure/supabase/server';
import { GraduationCap, ChevronRight, LayoutGrid } from 'lucide-react';
import { Card } from '@/shared/components/ui/card';

export const dynamic = 'force-dynamic';

async function getGradesWithSubjects() {
  const supabase = await createSupabaseServerClient();
  
  const { data: grades, error: gradesError } = await supabase
    .from('grades')
    .select('id, level_name, education_level, display_order, is_active')
    .order('display_order');

  if (gradesError || !grades) return [];

  const results = [];
  for (const grade of grades) {
    const { data: links, error: linksError } = await supabase
      .from('grade_subject_schemes')
      .select(`
        id,
        grade_id,
        subject_id,
        stream_type,
        subjects!inner(id, name, code, category, is_core)
      `)
      .eq('grade_id', grade.id);

    if (linksError) continue;

    results.push({
      ...grade,
      subjects: (links || []).map((l: any) => ({
        id: l.subject_id,
        name: l.subjects?.name,
        code: l.subjects?.code,
        category: l.subjects?.category,
        is_core: l.subjects?.is_core,
        stream_type: l.stream_type,
      })),
    });
  }

  return results;
}

export default async function GradeSubjectsPage() {
  const grades = await getGradesWithSubjects();

  return (
    <div className="flex flex-col h-full bg-slate-50 min-h-screen">
      <div className="bg-white border-b px-6 py-3 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-2 text-slate-500 text-sm">
          <LayoutGrid className="h-4 w-4" />
          <span>Academic</span>
          <ChevronRight className="h-3 w-3" />
          <Link href="/admin/academic/curriculum" className="hover:text-slate-700">Curriculum</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-slate-900 font-semibold">Grade Subjects</span>
        </div>
      </div>

      <div className="flex-1 p-6">
        {!grades.length ? (
          <Card className="max-w-md mx-auto">
            <div className="py-12 text-center">
              <GraduationCap className="h-12 w-12 mx-auto text-slate-300 mb-3" />
              <p className="text-slate-500">No grades configured.</p>
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {grades.map((grade: any) => (
              <Card key={grade.id} className="overflow-hidden">
                <div className="px-4 py-3 bg-slate-50 border-b">
                  <h3 className="font-semibold text-slate-800">{grade.level_name}</h3>
                  <p className="text-xs text-slate-500">{grade.subjects?.length || 0} subjects</p>
                </div>
                <div className="p-3">
                  <Link
                    href={`/admin/academic/curriculum/grade-subjects/${grade.id}`}
                    className="text-sm text-indigo-600 hover:text-indigo-800 font-medium"
                  >
                    Manage →
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}