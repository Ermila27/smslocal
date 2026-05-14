"use client";

import React from "react";
import Image from "next/image";

export default function ClinicalWaveSeparator() {
  return (
    <div className="relative -mt-1 w-full bg-white">
      {/* Wave Image */}
      <div className="relative h-[140px] w-full overflow-hidden md:h-[200px] lg:h-[260px]">
        {/* Watermark */}
       
        {/* Wave */}
        <div className="absolute inset-0 h-full w-full">
          <Image
            src="/images/assets/w.png"
            alt="Clinical Flow"
            fill
            className="object-cover"
            style={{
              objectPosition: "center",
              maskImage:
                "linear-gradient(to right, transparent, black 10%, black 90%, transparent)",
              WebkitMaskImage:
                "linear-gradient(to right, transparent, black 10%, black 90%, transparent)",
            }}
            priority
          />
        </div>

        {/* Top gradient - blends with stats card */}
        <div className="absolute inset-x-0 top-0 z-10 h-16 bg-gradient-to-b from-white via-white/20 to-transparent" />

        {/* Bottom gradient - fades into next section */}
        <div className="absolute inset-x-0 bottom-0 z-10 h-16 bg-gradient-to-t from-white via-white/20 to-transparent" />
      </div>
    </div>
  );
}
