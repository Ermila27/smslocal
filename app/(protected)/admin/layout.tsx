'use client';

import { ReactNode } from 'react';
import { SmartGuidance } from '@/shared/components/layout/SmartGuidance';
import { LaunchCenterProvider } from '@/shared/components/providers/launch-center-provider';

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <LaunchCenterProvider>
      <div className="min-h-screen flex flex-col bg-background">
        
        {/* STICKY GUIDANCE BAR */}
        <div className="sticky top-0 z-50">
          <SmartGuidance variant="banner" />
        </div>

        {/* PAGE CONTENT */}
        <main className="flex-1 px-6 py-4">
          {children}
        </main>
      </div>
    </LaunchCenterProvider>
  );
}