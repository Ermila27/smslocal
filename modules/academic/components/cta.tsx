'use client';

import React from 'react';

const coreValues = [
  { 
    id: "academic-excellence",
    title: "Academic Excellence", 
    desc: "Inspiring students to reach their full potential through rigorous learning, critical thinking, and continuous intellectual growth." 
  },
  { 
    id: "character-integrity",
    title: "Character & Integrity", 
    desc: "Fostering honesty, mutual respect, and accountability in everything we do, building a trustworthy school community." 
  },
  { 
    id: "student-centered",
    title: "Student-Centered Innovation", 
    desc: "Adapting modern educational techniques and creative teaching methods to meet the unique learning needs of every child." 
  },
  { 
    id: "inclusive-community",
    title: "Inclusive Community", 
    desc: "Creating a welcoming, collaborative environment where students, teachers, and parents work together as one educational family." 
  }
];

export default function CoreValues() {
  return (
    <section className="bg-white py-12 lg:py-20">
      {/* Full width on mobile, no horizontal constraints */}
      <div className="lg:mx-auto lg:max-w-7xl lg:px-8">
        
        {/* Main Gradient Container - Full width on mobile, rounded on desktop */}
        <div className="relative overflow-hidden lg:rounded-[24px] bg-gradient-to-r from-blue-700 via-indigo-600 to-emerald-500 px-5 py-10 lg:px-12 lg:py-20">
          
          {/* Subtle pattern background */}
          <div className="absolute inset-0 opacity-10 bg-[linear-gradient(30deg,#ffffff_12%,transparent_12.5%,transparent_87%,#ffffff_87.5%,#ffffff),linear-gradient(150deg,#ffffff_12%,transparent_12.5%,transparent_87%,#ffffff_87.5%,#ffffff),linear-gradient(30deg,#ffffff_12%,transparent_12.5%,transparent_87%,#ffffff_87.5%,#ffffff),linear-gradient(150deg,#ffffff_12%,transparent_12.5%,transparent_87%,#ffffff_87.5%,#ffffff),linear-gradient(60deg,#ffffff_25%,transparent_25.5%,transparent_75%,#ffffff_75%,#ffffff),linear-gradient(60deg,#ffffff_25%,transparent_25.5%,transparent_75%,#ffffff_75%,#ffffff)] bg-[length:20px_35px]" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            
            {/* LEFT: Heading */}
            <div className="lg:col-span-5 text-center lg:text-left">
              <h2 className="text-3xl lg:text-5xl font-bold tracking-tight text-white leading-tight">
                Our core values
              </h2>
              <p className="text-white/80 text-lg mt-3 max-w-md mx-auto lg:mx-0">
                Building tomorrow's leaders through Ethiopian excellence
              </p>
              <button className="mt-6 lg:mt-8 inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 lg:px-6 lg:py-3 text-sm font-semibold text-blue-700 shadow-lg hover:scale-105 transition-all cursor-pointer">
                Learn more
                <span className="text-lg">→</span>
              </button>
            </div>

            {/* RIGHT: 4 Cards */}
            <div className="lg:col-span-7">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 lg:gap-5">
                {coreValues.map((value, idx) => (
                  <div
                    key={idx}
                    className="group bg-white/95 backdrop-blur-sm rounded-xl lg:rounded-2xl p-5 lg:p-7 hover:bg-white transition-all duration-300 hover:shadow-xl hover:-translate-y-1"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <p className="text-blue-600 font-bold text-xs lg:text-sm tracking-widest uppercase">
                          0{idx + 1}
                        </p>
                        <div className="mt-2 lg:mt-3">
                          <h3 className="text-xl lg:text-2xl font-bold text-slate-900 leading-tight">
                            {value.title}
                          </h3>
                          <p className="text-xs text-blue-600 font-medium mt-0.5">
                            {value.title}
                          </p>
                        </div>
                      </div>
                    </div>

                    <p className="mt-4 lg:mt-6 text-slate-600 leading-relaxed text-sm lg:text-[15px]">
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