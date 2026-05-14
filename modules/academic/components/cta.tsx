'use client';

import React from 'react';

const coreValues = [
  { title: "Compassion", desc: "Patient-first care with empathy and dignity" },
  { title: "Excellence", desc: "Clinical precision and highest medical standards" },
  { title: "Integrity", desc: "Honest diagnosis and transparent communication" },
  { title: "Innovation", desc: "Modern technology with proven expertise" },
];

export default function CoreValues() {
  return (
    <section className="bg-white py-12 lg:py-20">
      <div className="mx-auto max-w-7xl px-4 lg:px-8">
        
        {/* Main Gradient Container - Kept as requested */}
        <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-r from-purple-600 via-violet-500 to-orange-400 px-8 py-12 lg:px-16 lg:py-20">
          
          {/* Subtle wave pattern background */}
          <div className="absolute inset-0 opacity-20 bg-[linear-gradient(30deg,#ffffff_12%,transparent_12.5%,transparent_87%,#ffffff_87.5%,#ffffff),linear-gradient(150deg,#ffffff_12%,transparent_12.5%,transparent_87%,#ffffff_87.5%,#ffffff),linear-gradient(30deg,#ffffff_12%,transparent_12.5%,transparent_87%,#ffffff_87.5%,#ffffff),linear-gradient(150deg,#ffffff_12%,transparent_12.5%,transparent_87%,#ffffff_87.5%,#ffffff),linear-gradient(60deg,#ffffff_25%,transparent_25.5%,transparent_75%,#ffffff_75%,#ffffff),linear-gradient(60deg,#ffffff_25%,transparent_25.5%,transparent_75%,#ffffff_75%,#ffffff)] bg-[length:20px_35px]" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            
            {/* LEFT: Heading */}
            <div className="lg:col-span-5">
              <h2 className="text-3xl lg:text-5xl font-bold tracking-tight text-white leading-tight">
                The values behind <br />
                our clinical care.
              </h2>
              <button className="mt-8 flex items-center gap-2 rounded-lg bg-white px-6 py-3 text-sm font-bold text-violet-600 shadow-lg hover:scale-105 transition-all">
                Learn more
                <span className="text-lg">›</span>
              </button>
            </div>

            {/* RIGHT: 4 Clean Cards - Improved Layout */}
            <div className="lg:col-span-7">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 lg:gap-5">
                {coreValues.map((value, idx) => (
                  <div
                    key={idx}
                    className="group bg-white/95 backdrop-blur-sm rounded-2xl p-7 hover:bg-white transition-all duration-300 hover:shadow-xl hover:-translate-y-1"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-violet-600 font-bold text-sm tracking-widest uppercase">
                          0{idx + 1}
                        </p>
                        <h3 className="text-2xl font-semibold text-slate-900 mt-3 leading-none">
                          {value.title}
                        </h3>
                      </div>
                    </div>

                    <p className="mt-6 text-slate-600 leading-relaxed text-[15px]">
                      {value.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      </div>
    </section>
  );
}