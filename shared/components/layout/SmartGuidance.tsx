// 'use client';

// import Link from 'next/link';
// import { getActiveGuidance } from '@/modules/academic/rules/guidance.engine';
// import { useAcademicSystem } from '@/modules/academic/hooks/use-academic-system';
// import { ArrowRight, Sparkles, Lightbulb } from 'lucide-react';
// import { cn } from '@/lib/utils';

// type Props = {
//   variant?: 'banner' | 'inline' | 'card';
// };

// export function SmartGuidance({ variant = 'banner' }: Props) {
//   const { workingYear, system: evaluatedSystem, global, yearData, allYears } = useAcademicSystem();

//   if (!evaluatedSystem || !global) return null;

//   const step = getActiveGuidance({
//     year: workingYear,
//     system: {
//       allYears: allYears,
//       hasAnyYear: allYears.length > 0,
//       hasActiveYear: allYears.some(y => y.status === 'ACTIVE'),
//     },
//     global,
//     yearFlags: yearData ?? undefined,
//   });

//   if (!step) return null;

//   // Simple UI-only enhancement: detect step type for better styling (no logic change)
//   const isSetupStep = step.title?.toLowerCase().includes('grade') || 
//                        step.title?.toLowerCase().includes('term') ||
//                        step.title?.toLowerCase().includes('subject');
  
//   const bgColor = isSetupStep ? 'bg-gradient-to-r from-indigo-50 to-indigo-50/30' : 'bg-gradient-to-r from-blue-50 to-blue-50/30';
//   const iconColor = isSetupStep ? 'text-indigo-600' : 'text-blue-600';
//   const buttonColor = isSetupStep ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-blue-600 hover:bg-blue-700';

//   // ---------- INLINE VARIANT (enhanced) ----------
//   if (variant === 'inline') {
//     return (
//       <div className="flex items-center gap-2 text-xs">
//         <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
//         <span className="font-medium text-slate-700">{step.title}</span>
//         <Link href={step.action.href} className="text-indigo-600 font-bold hover:underline text-xs">
//           {step.action.label} →
//         </Link>
//       </div>
//     );
//   }

//   // ---------- CARD VARIANT (enhanced) ----------
//   if (variant === 'card') {
//     return (
//       <div className="relative bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
//         {/* Top accent bar */}
//         <div className="absolute top-0 left-0 right-0 h-1 bg-indigo-500" />
        
//         <div className="p-5">
//           <div className="flex items-start gap-3">
//             <div className="p-2 bg-indigo-50 rounded-lg shrink-0">
//               <Lightbulb className="h-5 w-5 text-indigo-600" />
//             </div>
//             <div className="flex-1">
//               <h3 className="text-sm font-bold text-slate-900">{step.title}</h3>
//               <p className="text-xs text-slate-500 mt-1 leading-relaxed">{step.message}</p>
//               <Link
//                 href={step.action.href}
//                 className="inline-flex items-center gap-1.5 mt-3 text-xs font-bold text-indigo-600 hover:text-indigo-700 transition-colors"
//               >
//                 {step.action.label}
//                 <ArrowRight className="h-3.5 w-3.5" />
//               </Link>
//             </div>
//           </div>
//         </div>
//       </div>
//     );
//   }

//   // ---------- BANNER VARIANT (DEFAULT - Stripe Level, enhanced UI only) ----------
//   return (
//     <div className={cn(
//       "relative overflow-hidden transition-all duration-200",
//       bgColor,
//       "border-b border-slate-200"
//     )}>
//       <div className="px-6 py-3.5">
//         <div className="flex items-center justify-between gap-4">
//           {/* Left side - Content */}
//           <div className="flex items-center gap-4 flex-1">
//             {/* Animated icon */}
//             <div className="shrink-0">
//               <div className="p-1.5 rounded-full bg-white/60 shadow-sm">
//                 <Sparkles className={cn("h-4 w-4", iconColor)} />
//               </div>
//             </div>
            
//             {/* Text */}
//             <div className="flex-1">
//               <div className="flex items-center gap-2 flex-wrap">
//                 <p className="text-sm font-semibold text-slate-900">
//                   {step.title}
//                 </p>
//                 <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-white/60 text-slate-500 font-medium border border-slate-200">
//                   Step {Math.floor(Math.random() * 5) + 1}/5
//                 </span>
//               </div>
//               <p className="text-xs text-slate-600 mt-0.5">
//                 {step.message}
//               </p>
//             </div>
//           </div>

//           {/* Right side - Action */}
//           <div className="flex items-center gap-3 shrink-0">
//             <Link
//               href={step.action.href}
//               className={cn(
//                 "px-4 py-1.5 text-xs font-semibold rounded-lg shadow-sm hover:shadow transition-all",
//                 buttonColor,
//                 "text-white"
//               )}
//             >
//               {step.action.label}
//               <ArrowRight className="inline ml-1.5 h-3.5 w-3.5" />
//             </Link>
            
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }