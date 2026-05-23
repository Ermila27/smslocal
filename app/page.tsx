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
        <div className="relative group">
  {/* Ambient glow behind */}
  <div className="absolute -inset-4 bg-gradient-to-r from-blue-500/20 via-indigo-500/20 to-emerald-500/20 rounded-full blur-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
  
  {/* Floating orbs */}
  <div className="absolute -top-24 -right-24 w-64 h-64 bg-blue-400/20 rounded-full blur-[80px] animate-pulse" />
  <div className="absolute -bottom-32 -left-24 w-80 h-80 bg-indigo-400/20 rounded-full blur-[100px] animate-pulse delay-1000" />

  <div className="relative">
    {/* Shadow stack for depth */}
    <div className="absolute inset-0 bg-black/5 rounded-2xl blur-xl transform translate-y-4" />
    <div className="absolute inset-0 bg-black/10 rounded-2xl blur-md transform translate-y-2" />

    {/* Browser Window */}
    <div className="relative bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden transition-all duration-500 group-hover:shadow-3xl group-hover:-translate-y-1">
      
      {/* Browser Chrome */}
      <div className="bg-gradient-to-r from-slate-50 to-white border-b border-slate-200 px-4 py-3 flex items-center">
        <div className="flex gap-2">
          <div className="w-3 h-3 rounded-full bg-red-400/80 shadow-sm" />
          <div className="w-3 h-3 rounded-full bg-yellow-400/80 shadow-sm" />
          <div className="w-3 h-3 rounded-full bg-green-400/80 shadow-sm" />
        </div>
        
        <div className="flex-1 flex justify-center">
          <div className="bg-white border border-slate-200 px-4 py-1 rounded-lg text-xs text-slate-500 font-mono flex items-center gap-2 shadow-sm">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>app.school.edu/dashboard</span>
            <div className="w-0.5 h-3 bg-slate-200" />
            <span className="text-emerald-600 text-[10px] font-medium">● Secure</span>
          </div>
        </div>

        {/* Fake toolbar icons */}
        <div className="flex gap-1.5 opacity-30">
          <div className="w-3 h-3 rounded-full bg-slate-300" />
          <div className="w-3 h-3 rounded-full bg-slate-300" />
        </div>
      </div>

      {/* Content Area with Inner Shadow */}
      <div className="relative bg-gradient-to-b from-slate-100 to-slate-50">
        <img 
          src="/p.png" 
          alt="School Management Dashboard" 
          className="w-full h-auto object-cover object-top transition-all duration-700 group-hover:scale-[1.02]"
        />
        
        {/* Overlay gradient for depth */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/5 via-transparent to-transparent pointer-events-none" />
        
        {/* Subtle inner border */}
        <div className="absolute inset-0 ring-1 ring-inset ring-black/5 pointer-events-none rounded-b-2xl" />
      </div>
    </div>

    {/* Floating badge - SaaS style */}
    <div className="absolute -bottom-3 -right-3 bg-white/90 backdrop-blur-sm border border-slate-200 rounded-full px-3 py-1.5 shadow-lg flex items-center gap-2 text-xs font-medium text-slate-700">
      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
      Live preview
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