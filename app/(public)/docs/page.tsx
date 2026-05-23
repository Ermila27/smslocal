import React from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle, AlertCircle, Layers, ArrowRight, BookOpen, Users, ClipboardCheck, FileText, GraduationCap } from "lucide-react";

function Section({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`mb-10 ${className}`}>
      <h2 className="text-lg font-bold text-slate-800 mb-3 flex items-center gap-2">
        <div className="w-1 h-5 bg-blue-500 rounded-full" />
        {title}
      </h2>
      {children}
    </div>
  );
}

function Card({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5">
      <div className="flex items-center gap-3 mb-3">
        <div className="p-2 bg-blue-50 rounded-lg text-blue-600">{icon}</div>
        <h3 className="font-semibold text-slate-800">{title}</h3>
      </div>
      <p className="text-sm text-slate-500 leading-relaxed">{desc}</p>
    </div>
  );
}

function Badge({ label, color }: { label: string; color: 'emerald' | 'amber' | 'slate' })  {
  const colors = {
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    amber: 'bg-amber-50 text-amber-700 border-amber-200',
    slate: 'bg-slate-100 text-slate-600 border-slate-200',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${colors[color]}`}>
      {label}
    </span>
  );
}

export default function DocsPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-6 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-800 transition-colors">
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
          <span className="text-sm font-medium text-slate-400">Project Documentation</span>
        </div>
      </header>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-6 py-12">
        {/* Title */}
        <div className="mb-10">
          <div className="flex items-center gap-2 text-sm text-blue-600 font-medium mb-2">
            <GraduationCap className="w-4 h-4" />
            Eldina Academy
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">School Management System</h1>
          <p className="text-slate-500">
            A web-based platform for managing student records, grading, and academic operations.
          </p>
        </div>

        {/* What it does */}
        <Section title="What It Does">
          <p className="text-sm text-slate-600 leading-relaxed mb-4">
            The system replaces paper-based record keeping with a central digital platform. 
            Teachers enter marks online, administrators monitor progress, and results are 
            automatically calculated and stored.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card
              icon={<BookOpen className="w-5 h-5" />}
              title="Teacher Mark Entry"
              desc="Teachers log in, select their class and subject, and enter marks per assessment component. Scores are saved per student, per component."
            />
            <Card
              icon={<ClipboardCheck className="w-5 h-5" />}
              title="Grading Review"
              desc="Administrators see a live completeness report — which subjects are fully marked and where gaps exist. No more chasing teachers blindly."
            />
            <Card
              icon={<FileText className="w-5 h-5" />}
              title="Result Finalization"
              desc="Once a term closes, admins finalize results in one click. The system computes averages, ranks students, and stores the official record."
            />
            <Card
              icon={<Users className="w-5 h-5" />}
              title="Academic Setup"
              desc="Manage grades, subjects, assessment schemes, sections, and teaching assignments — all from one interface."
            />
          </div>
        </Section>

        {/* How it works */}
        <Section title="How It Works">
          <div className="space-y-4">
            {[
              { step: '1', title: 'Setup', desc: 'The school year is created and activated. Grades, subjects, and assessment components are configured. Sections are created and teachers are assigned to subjects.' },
              { step: '2', title: 'Mark Entry', desc: 'Teachers access their assigned subjects through the grading workspace. They enter scores for each student across all assessment components (tests, assignments, exams).' },
              { step: '3', title: 'Review', desc: 'Administrators monitor completion. The review page shows exactly which subjects and which students have missing marks.' },
              { step: '4', title: 'Finalize', desc: 'The term is closed. An admin finalizes results — the system calculates weighted averages, ranks students, and stores a permanent snapshot.' },
              { step: '5', title: 'View Results', desc: 'Finalized results are available on the results page. Students can be viewed by rank, average score, and subject performance.' },
            ].map(({ step, title, desc }) => (
              <div key={step} className="flex gap-4 bg-white border border-slate-200 rounded-xl p-5">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-sm font-bold">
                  {step}
                </div>
                <div>
                  <h3 className="font-semibold text-slate-800 mb-1">{title}</h3>
                  <p className="text-sm text-slate-500 leading-relaxed">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </Section>

        {/* Strengths */}
        <Section title="Strengths">
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-6">
            <ul className="space-y-3">
              {[
                'Two clean roles: teachers enter marks, admins manage everything else — no confusion.',
                'Results are calculated automatically. No manual averaging or ranking.',
                'Marks are saved immediately per component. No "lost" data on page refresh.',
                'The review page gives admins a single place to see grading completeness.',
                'Finalization is a single click. The system validates everything before allowing it.',
                'Once finalized, results are immutable — a permanent snapshot for the record.',
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-3 text-sm text-emerald-800">
                  <CheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </Section>

        {/* What's Missing / Limitations */}
        <Section title="Current Limitations">
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-6">
            <ul className="space-y-3">
              {[
                'No report card printing or PDF export — results are viewable on screen only.',
                'No CSV/Excel export for government data submission.',
                'Year initialization is manual: subjects and schemes must be re-setup for each new year.',
                'No year-end promotion processing — student advancement must be handled externally.',
                'The grading grid loads all students at once. Schools with 200+ students per section may experience slower load times.',
                'Phone/tablet layout is not fully optimized.',
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-3 text-sm text-amber-800">
                  <AlertCircle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </Section>

        {/* Production Readiness */}
        <Section title="Production Readiness">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="px-5 py-3 w-1/3">Feature</th>
                  <th className="px-5 py-3 w-1/6">Status</th>
                  <th className="px-5 py-3">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[
                  { feature: 'Create academic years & terms', status: 'Ready', color: 'emerald', note: 'Full lifecycle: upcoming → active → grading → closed.' },
                  { feature: 'Grade, subject, and scheme setup', status: 'Ready', color: 'emerald', note: 'Subjects, assessment components, and weight percentages.' },
                  { feature: 'Section creation & teacher assignment', status: 'Ready', color: 'emerald', note: 'Assign subjects to teachers per section.' },
                  { feature: 'Student enrollment', status: 'Ready', color: 'emerald', note: 'Register students and assign to sections.' },
                  { feature: 'Teacher mark entry', status: 'Ready', color: 'emerald', note: 'Enter scores per student, per component with absent/read-only support.' },
                  { feature: 'Grading review & completeness tracking', status: 'Ready', color: 'emerald', note: 'Admin dashboard showing exactly which marks are missing.' },
                  { feature: 'Result finalization', status: 'Ready', color: 'emerald', note: 'Single-click finalize. System computes averages and ranks.' },
                  { feature: 'View finalized results', status: 'Ready', color: 'emerald', note: 'Ranked student list with averages and subject breakdown.' },
                  { feature: 'Year switching', status: 'Ready', color: 'emerald', note: 'Select any academic year from a dropdown. All pages adapt.' },
                  { feature: 'Role-based access', status: 'Ready', color: 'emerald', note: 'Teachers see only grading. Admins see everything else.' },
                  { feature: 'Year initialization from previous year', status: 'Manual', color: 'amber', note: 'Subjects and schemes must be re-created each year. No copy feature yet.' },
                  { feature: 'Report cards / PDF export', status: 'Missing', color: 'slate', note: 'Results are viewable on screen only. No print layout.' },
                  { feature: 'CSV/Excel data export', status: 'Missing', color: 'slate', note: 'Government submission requires manual copy-paste.' },
                  { feature: 'Teacher results view', status: 'Missing', color: 'slate', note: 'Only admins can view finalized results. Teachers enter marks but cannot see the computed outcome.' },
                  { feature: 'Promotion / student advancement', status: 'Missing', color: 'slate', note: 'Year-end promotion/repeat decisions are not supported.' },
                  { feature: 'Password reset', status: 'Missing', color: 'slate', note: 'No forgot-password flow. Admin must reset via database.' },
                ].map((row) => {
                  const colors = { emerald: 'text-emerald-700 bg-emerald-50 border-emerald-200', amber: 'text-amber-700 bg-amber-50 border-amber-200', slate: 'text-slate-500 bg-slate-100 border-slate-200' };
                  return (
                    <tr key={row.feature} className="hover:bg-slate-50/50">
                      <td className="px-5 py-3 font-medium text-slate-800">{row.feature}</td>
                      <td className="px-5 py-3">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${colors[row.color as keyof typeof colors]}`}>
                          {row.status}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-slate-500">{row.note}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-400 mt-3">
            Ready = fully functional and tested. Manual = works but requires extra steps by the admin. Missing = not yet implemented.
          </p>
        </Section>

        {/* Note to stakeholders */}
        <Section title="A Note on Future Development">
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
            <p className="text-sm text-blue-800 leading-relaxed mb-3">
              The remaining features (report cards, promotions, exports, teacher results view, year initialization) are deliberately deferred — not because they are difficult, but because they depend on <strong>the school's internal rules and workflows</strong>, which we will learn once we have a real client.
            </p>
            <p className="text-sm text-blue-800 leading-relaxed mb-3">
              Building them now would mean guessing how the school operates. Report card formats, promotion criteria, and grading policies vary between institutions. The current architecture is designed to absorb these features cleanly when the requirements are known.
            </p>
            <p className="text-sm text-blue-800 leading-relaxed">
              What exists today is a complete, working grading cycle — from setup to finalization. Everything beyond that is a <strong>plug-in</strong> that our structure supports. Once deployed with a real school, the remaining pieces can be built with confidence instead of assumptions.
            </p>
          </div>
        </Section>

        {/* Quick Facts */}
        <Section title="Quick Facts">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Users', value: 'Teachers & Admins' },
              { label: 'Roles', value: '2 (teacher, admin)' },
              { label: 'Tech Stack', value: 'Next.js, PostgreSQL' },
              { label: 'Deployment', value: 'Local server / Cloud' },
            ].map((f) => (
              <div key={f.label} className="bg-white border border-slate-200 rounded-xl p-4 text-center">
                <p className="text-[11px] font-semibold uppercase text-slate-400 tracking-wider mb-1">{f.label}</p>
                <p className="text-sm font-bold text-slate-800">{f.value}</p>
              </div>
            ))}
          </div>
        </Section>
      </div>
    </div>
  );
}
