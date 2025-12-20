'use client';

import { Suspense } from 'react';
import { ThemeProvider } from '@/components/theme-provider';
import { TimeProvider } from '@/contexts/TimeContext';

function TimeProviderWithSuspense({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <TimeProvider>{children}</TimeProvider>
    </Suspense>
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="light"
      enableSystem={false}
      disableTransitionOnChange
    >
      <TimeProviderWithSuspense>
        {children}
      </TimeProviderWithSuspense>
    </ThemeProvider>
  );
}
