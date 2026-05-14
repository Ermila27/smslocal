import React from "react";
import { GraduationCap, ArrowRight, ShieldCheck, Layout, Zap, FileText, Lock } from "lucide-react";
import Link from "next/link";
import Image from 'next/image';
import CoreValues from "@/modules/academic/components/cta";
import WhyEldina from "@/modules/academic/components/why";
import ClinicalWaveSeparator from "@/modules/academic/components/wave";

const SchoolHero = () => {
  return (
    <div className="min-h-screen bg-white">
      {/* HEADER - Clean & Visible Logo */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-white border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="relative w-16 h-16">
              <Image 
                src="/sms.png" 
                alt="Eldina Academy Logo" 
                width={64} 
                height={64} 
                className="object-contain"
                priority
              />
            </div>
            <span className="font-bold text-slate-900 text-base tracking-tight">
              Eldina Academy
            </span>
          </Link>
          
          <nav className="flex items-center gap-6">
            <Link 
              href="/docs" 
              className="text-sm font-medium text-slate-500 hover:text-blue-600 transition-colors"
            >
              Documentation
            </Link>
            <Link 
              href="/login" 
              className="px-4 py-1.5 text-sm font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Login
            </Link>
          </nav>
        </div>
      </header>

      {/* HERO SECTION */}
      <section className="relative w-full pt-36 pb-20 overflow-hidden bg-white">
        {/* Grid Background */}
        <div className="absolute inset-0 z-0 opacity-[0.02] pointer-events-none" 
             style={{ backgroundImage: `radial-gradient(#000 1px, transparent 1px)`, backgroundSize: '32px 32px' }} />

        <div className="relative z-10 max-w-5xl mx-auto px-6 text-center">
          
          {/* Title with line accent */}
          <div className="relative inline-block">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900 leading-[1.1]">
              The Operating System for
              <br />
              <span className="text-blue-600">Modern Education</span>
            </h1>
            
            {/* Line accent - your original design */}
            <div className="absolute -bottom-4 left-0 w-full h-10 pointer-events-none">
              <img 
                src="/line.png" 
                alt="" 
                className="w-full h-full object-contain object-center" 
              />
            </div>
          </div>

          <p className="text-base md:text-lg text-slate-500 max-w-2xl mx-auto mt-8 leading-relaxed">
            A unified administrative suite designed for Ethiopian schools. 
            Manage your entire academic lifecycle from grades to staff in one secure dashboard.
          </p>

          <p className="text-slate-400 text-sm mt-3 font-medium">
            የተሻለ ነገን ዛሬ እንገነባለን
          </p>

          <div className="flex justify-center mt-10 mb-24">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 px-8 py-3 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 transition-colors"
            >
              Get Started for Free
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Browser Frame */}
          <div className="relative">
            <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-full h-64 bg-blue-50/30 rounded-full blur-[100px] -z-10" />

            <div className="relative bg-white rounded-xl shadow-xl border border-slate-200 overflow-hidden">
              
              {/* Browser Bar */}
              <div className="bg-slate-50 border-b border-slate-200 px-4 py-2.5 flex items-center">
                <div className="flex gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                  <div className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                  <div className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                </div>
                <div className="mx-auto bg-white border border-slate-200 px-3 py-0.5 rounded text-[9px] text-slate-400 font-mono">
                  app.eldina.edu/dashboard
                </div>
              </div>

              {/* Screenshot */}
              <div className="bg-slate-100 aspect-video w-full relative">
                <img 
                  src="/p.png" 
                  alt="Eldina Academy Dashboard" 
                  className="w-full h-full object-cover object-top"
                />
                <div className="absolute inset-0 ring-1 ring-inset ring-black/5 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Trust Badges */}
          <div className="mt-16 flex flex-wrap justify-center gap-8 border-t border-slate-100 pt-10">
            {[
              { icon: <ShieldCheck className="w-3.5 h-3.5" />, text: "Registry Verified" },
              { icon: <Layout className="w-3.5 h-3.5" />, text: "Unified Interface" },
              { icon: <Zap className="w-3.5 h-3.5" />, text: "Ethiopia Optimized" }
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-2 text-slate-400">
                <span className="text-blue-500">{item.icon}</span>
                <span className="text-[9px] font-semibold uppercase tracking-wider">{item.text}</span>
              </div>
            ))}
          </div>
        </div>
        <ClinicalWaveSeparator />
        <WhyEldina />
                <CoreValues />

      </section>
    </div>
  );
};

export default SchoolHero;