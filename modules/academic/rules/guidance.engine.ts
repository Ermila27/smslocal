// // ===================== IMPORTS =====================
// import type { AcademicYear } from "../types/academic.types";
// import type { Phase } from "../config/academic.config";
// import { getYearPhase } from "./";
// import { withYear } from "./";

// // ===================== INPUT TYPES =====================

// export interface GlobalStats {
//   gradesCount: number;
//   subjectsCount: number;
//   schemesCount: number;
//   mappingsCount: number;
// }

// export interface SystemState {
//   allYears: AcademicYear[];
//   hasAnyYear: boolean;
//   hasActiveYear: boolean;
// }

// export interface YearSetupFlags {
//   termsCount: number;
//   mappingsCount: number;
//   sectionsCount: number;
//   studentsCount?: number;
// }

// export interface GuidanceInput {
//   year: AcademicYear | null;
//   system: SystemState;
//   global: GlobalStats;
//   yearFlags?: YearSetupFlags;
// }

// // ===================== OUTPUT =====================

// export interface GuidanceStep {
//   id: string;
//   title: string;
//   message: string;
//   action: {
//     label: string;
//     href: string;
//   };
//   priority: number;
// }

// // ===================== MINIMUMS (LIGHTWEIGHT CONFIG) =====================

// const MIN = {
//   grades: 3,
//   subjects: 8,
//   schemes: 1,
//   terms: 2,
//   mappings: 1,
//   sections: 1,
// };

// // ===================== RULE TYPE =====================

// interface SetupRequirement {
//   key: string;
//   dependsOn?: string[];
//   phase?: Phase[];

//   isDone: (input: GuidanceInput) => boolean;

//   ui: {
//     title: string;
//     message: string | ((input: GuidanceInput) => string);
//     label: string;
//     path: string;
//   };
// }

// // ===================== RULES =====================

// const SETUP_REQUIREMENTS: SetupRequirement[] = [
//   // ===== SYSTEM =====
//   {
//     key: "year",
//     isDone: (input) => input.system.hasAnyYear,
//     ui: {
//       title: "Create Academic Year",
//       message: "Start by creating your first academic year.",
//       label: "Create Year",
//       path: "/admin/academic/setup/years",
//     },
//   },

//   // ===== GLOBAL =====
//   {
//     key: "grades",
//     dependsOn: ["year"],
//     isDone: (input) => input.global.gradesCount >= MIN.grades,
//     ui: {
//       title: "Setup Grades",
//       message: (input) =>
//         `You have ${input.global.gradesCount}. Minimum required is ${MIN.grades}.`,
//       label: "Manage Grades",
//       path: "/admin/academic/setup/grades",
//     },
//   },
//   {
//     key: "subjects",
//     dependsOn: ["grades"],
//     isDone: (input) => input.global.subjectsCount >= MIN.subjects,
//     ui: {
//       title: "Setup Subjects",
//       message: (input) =>
//         `You have ${input.global.subjectsCount}. Minimum required is ${MIN.subjects}.`,
//       label: "Manage Subjects",
//       path: "/admin/academic/setup/subjects",
//     },
//   },
//   {
//     key: "schemes",
//     dependsOn: ["subjects"],
//     isDone: (input) => input.global.schemesCount >= MIN.schemes,
//     ui: {
//       title: "Assessment Schemes",
//       message: (input) =>
//         `You have ${input.global.schemesCount}. Minimum required is ${MIN.schemes}.`,
//       label: "Create Scheme",
//       path: "/admin/academic/setup/schemes",
//     },
//   },

//   // ===== YEAR =====
//   {
//     key: "terms",
//     dependsOn: ["schemes"],
//     phase: ["PLANNING"],
//     isDone: (input) => (input.yearFlags?.termsCount ?? 0) >= MIN.terms,
//     ui: {
//       title: "Define Terms",
//       message: (input) =>
//         `You have ${input.yearFlags?.termsCount ?? 0}. Minimum required is ${MIN.terms}.`,
//       label: "Setup Terms",
//       path: "/admin/academic/setup/years",
//     },
//   },
//   {
//     key: "mapping",
//     dependsOn: ["terms"],
//     phase: ["PLANNING"],
//     isDone: (input) => (input.yearFlags?.mappingsCount ?? 0) >= MIN.mappings,
//     ui: {
//       title: "Curriculum Mapping",
//       message: "Link grades, subjects, and schemes.",
//       label: "Start Mapping",
//       path: "/admin/academic/setup/grades",
//     },
//   },
//   {
//     key: "sections",
//     dependsOn: ["mapping"],
//     phase: ["PLANNING", "REGISTRATION"],
//     isDone: (input) => (input.yearFlags?.sectionsCount ?? 0) >= MIN.sections,
//     ui: {
//       title: "Create Sections",
//       message: "Organize classes into sections.",
//       label: "Create Sections",
//       path: "/admin/academic/setup/grades",
//     },
//   },

//   // ===== OPERATIONS =====
//   {
//     key: "students",
//     dependsOn: ["sections"],
//     phase: ["REGISTRATION", "ACTIVE"],
//     isDone: (input) => (input.yearFlags?.studentsCount ?? 0) > 0,
//     ui: {
//       title: "Register Students",
//       message: "Add students to start operations.",
//       label: "Add Students",
//       path: "/admin/academic/students/new",
//     },
//   },
// ];

// // ===================== MAP (FAST LOOKUP) =====================

// const REQUIREMENT_MAP = Object.fromEntries(
//   SETUP_REQUIREMENTS.map((r) => [r.key, r]),
// );

// // ===================== ENGINE =====================

// export function getActiveGuidance(input: GuidanceInput): GuidanceStep | null {
//   const phase = getYearPhase(input.year);

//   for (const rule of SETUP_REQUIREMENTS) {
//     // 1. Phase check
//     if (rule.phase && phase && !rule.phase.includes(phase)) {
//       continue;
//     }

//     // 2. Dependency check
//     const depsMet = rule.dependsOn
//       ? rule.dependsOn.every((depKey) => {
//           const dep = REQUIREMENT_MAP[depKey];
//           return dep?.isDone(input);
//         })
//       : true;

//     // 🔴 FIX: DO NOT skip dependency failures blindly
//     if (!depsMet) {
//       return buildStep(rule, input, "Blocked by previous setup steps");
//     }

//     // 3. Skip if already done
//     if (rule.isDone(input)) continue;

//     // 4. Return next actionable step
//     return buildStep(rule, input);
//   }

//   return null;
// }

// function buildStep(
//   rule: SetupRequirement,
//   input: GuidanceInput,
//   overrideMessage?: string,
// ): GuidanceStep {
//   const message =
//     overrideMessage ??
//     (typeof rule.ui.message === "function"
//       ? rule.ui.message(input)
//       : rule.ui.message);

//   return {
//     id: rule.key,
//     title: rule.ui.title,
//     message,
//     action: {
//       label: rule.ui.label,
//       href: input.year ? withYear(rule.ui.path, input.year.id) : rule.ui.path,
//     },
//     priority: 1,
//   };
// }
