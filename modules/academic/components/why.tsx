'use client';

import React from 'react';
import { ChevronRight } from 'lucide-react';

export default function WhyEldina() {
  return (
    <section className="bg-white py-16 lg:py-24">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        
        {/* 1. HEADER SECTION - Exact match to your image */}
        <div className="text-center mb-16">
          <h2 className="text-4xl lg:text-5xl font-black text-[#2d3a5a] mb-4">
            Why Eldina?
          </h2>
          <p className="text-xl lg:text-2xl font-bold text-[#15803d] mb-6">
            Healthcare was never meant to feel like a burden.
          </p>
          <p className="max-w-4xl mx-auto text-slate-600 leading-relaxed text-lg">
            Every patient today faces growing complexity—disconnected records, long wait times, 
            and impersonal care. Eldina was built to simplify your health journey without the friction. 
            We believe medicine should support your life, not slow it down.
          </p>
        </div>

        {/* 2. THE COMPARISON CARD - Grey background container */}
        <div className="bg-slate-50 rounded-[32px] p-4 md:p-8 lg:p-12 relative overflow-hidden">
          {/* Subtle background pattern (optional) */}
          <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]" />

          <div className="relative z-10 text-center mb-12">
            <h3 className="text-2xl lg:text-3xl font-black text-[#2d3a5a] mb-3">
              Care Never Stops. Outdated Systems Make It Feel Like It Does.
            </h3>
            <p className="text-slate-500 font-medium">
              Patients today expect more—personalized attention, faster results, and clear communication.
            </p>
          </div>

          {/* THE SPLIT CARD */}
          <div className="relative grid grid-cols-1 md:grid-cols-2 bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-100">
            
            {/* LEFT: What Patients Often Face */}
            <div className="p-8 lg:p-12 border-b md:border-b-0 md:border-r border-slate-100">
              <h4 className="text-xl font-bold text-slate-900 mb-2">What Patients Often Face</h4>
              <p className="text-red-500 text-sm italic font-medium mb-8">Challenges that slow down your recovery</p>
              
              <ul className="space-y-6">
                <ComparisonItem isProblem text="Disconnected specialists and repetitive testing" />
                <ComparisonItem isProblem text="Long waiting rooms and administrative overload" />
                <ComparisonItem isProblem text="Scattered health data and confusing records" />
                <ComparisonItem isProblem text="Impersonal treatment with limited follow-up" />
              </ul>
            </div>

            {/* RIGHT: What Eldina Actually Provides */}
            <div className="p-8 lg:p-12 bg-slate-50/30">
              <h4 className="text-xl font-bold text-slate-900 mb-2">What Eldina Actually Provides</h4>
              <p className="text-[#15803d] text-sm italic font-medium mb-8">Clinical systems designed to move you forward</p>
              
              <ul className="space-y-6">
                <ComparisonItem text="Unified care pathways and centralized visibility" />
                <ComparisonItem text="Digital scheduling that reduces wait times" />
                <ComparisonItem text="Actionable insights instead of endless paperwork" />
                <ComparisonItem text="Continuous monitoring and proactive wellness" />
              </ul>
            </div>

            {/* THE CENTER ARROW - Only visible on desktop */}
            <div className="hidden md:flex absolute inset-0 m-auto size-14 items-center justify-center rounded-full bg-white border border-slate-200 shadow-lg z-20">
               <ChevronRight className="size-6 text-slate-400" />
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}

function ComparisonItem({ text, isProblem = false }: { text: string; isProblem?: boolean }) {
  return (
    <li className="flex items-start gap-4">
      <div className={`mt-1 flex size-5 shrink-0 items-center justify-center rounded-md border ${isProblem ? 'border-slate-300' : 'border-[#15803d] bg-[#15803d]/10'}`}>
        <ChevronRight className={`size-3 ${isProblem ? 'text-slate-400' : 'text-[#15803d]'}`} />
      </div>
      <span className={`text-[15px] font-medium ${isProblem ? 'text-slate-500' : 'text-slate-800'}`}>
        {text}
      </span>
    </li>
  );
}