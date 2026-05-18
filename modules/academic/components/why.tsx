'use client';

import React from 'react';
import { ChevronRight } from 'lucide-react';

export default function WhyEldina() {
  return (
    <section className="bg-white py-16 lg:py-24">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        
        {/* HEADER SECTION */}
        <div className="text-center mb-16">
          <h2 className="text-4xl lg:text-5xl font-black text-gray-900 mb-4">
            Why Choose Us?
          </h2>
          <p className="text-xl lg:text-2xl font-semibold text-blue-600 mb-6">
            Education should empower, not overwhelm.
          </p>
          <p className="max-w-4xl mx-auto text-gray-600 leading-relaxed text-lg">
            Every student and parent faces growing complexity—disconnected systems, unclear progress tracking, 
            and limited communication. Our platform was built to simplify the learning journey without the friction. 
            We believe education should support growth, not slow it down.
          </p>
        </div>

        {/* COMPARISON CARD */}
        <div className="bg-gray-50 rounded-2xl p-4 md:p-8 lg:p-12 relative overflow-hidden">
          <div className="absolute inset-0 opacity-[0.02] pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]" />

          <div className="relative z-10 text-center mb-12">
            <h3 className="text-2xl lg:text-3xl font-black text-gray-900 mb-3">
              Learning Never Stops. Outdated Systems Make It Feel Like It Does.
            </h3>
            <p className="text-gray-500 font-medium">
              Parents and students today expect more—real-time updates, clear communication, and personalized attention.
            </p>
          </div>

          {/* SPLIT CARD */}
          <div className="relative grid grid-cols-1 md:grid-cols-2 bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-100">
            
            {/* LEFT: Common Challenges */}
            <div className="p-8 lg:p-12 border-b md:border-b-0 md:border-r border-gray-100">
              <h4 className="text-xl font-semibold text-gray-900 mb-2">Common Challenges</h4>
              <p className="text-rose-500 text-sm font-medium mb-8">What holds students back</p>
              
              <ul className="space-y-5">
                <ComparisonItem isProblem text="Disconnected communication between teachers and parents" />
                <ComparisonItem isProblem text="Delayed grade updates and unclear progress tracking" />
                <ComparisonItem isProblem text="Scattered assignments and missed deadlines" />
                <ComparisonItem isProblem text="Limited visibility into student performance" />
              </ul>
            </div>

            {/* RIGHT: What We Provide */}
            <div className="p-8 lg:p-12 bg-gray-50/30">
              <h4 className="text-xl font-semibold text-gray-900 mb-2">What We Provide</h4>
              <p className="text-blue-600 text-sm font-medium mb-8">Tools designed for student success</p>
              
              <ul className="space-y-5">
                <ComparisonItem text="Unified platform for real-time school-home connection" />
                <ComparisonItem text="Instant grade access and progress analytics" />
                <ComparisonItem text="Centralized assignments with smart reminders" />
                <ComparisonItem text="Comprehensive dashboards for performance insights" />
              </ul>
            </div>

            {/* CENTER ARROW - Desktop only */}
            <div className="hidden md:flex absolute inset-0 m-auto size-12 items-center justify-center rounded-full bg-white border border-gray-200 shadow-md z-20">
               <ChevronRight className="size-5 text-gray-400" />
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}

function ComparisonItem({ text, isProblem = false }: { text: string; isProblem?: boolean }) {
  return (
    <li className="flex items-start gap-3">
      <div className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md border ${
        isProblem ? 'border-gray-200 bg-gray-50' : 'border-blue-200 bg-blue-50'
      }`}>
        <ChevronRight className={`size-3 ${
          isProblem ? 'text-gray-400' : 'text-blue-600'
        }`} />
      </div>
      <span className={`text-sm ${isProblem ? 'text-gray-500' : 'text-gray-800'}`}>
        {text}
      </span>
    </li>
  );
}