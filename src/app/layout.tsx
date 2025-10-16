
'use client';

import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { Inter } from 'next/font/google';
import AppLoader from '@/components/AppLoader';
import { useEffect } from 'react';
import { logEvent } from '@/utils/logEvent';
import { useAppStore } from '@/hooks/useAppStore';
import { ThemeProvider } from '@/components/ThemeProvider';
import Hotkeys from '@/components/Hotkeys';
import AuthProvider from '@/components/AuthProvider';
import Providers from './providers';
import Trainer from '@/components/training/Trainer';
import { useSearchParams } from 'next/navigation';

if (typeof window !== "undefined") {
  require("@/sentry.client");
}


const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

function TrainingWrapper({ children }: { children: React.ReactNode }) {
  const params = useSearchParams();
  const scId = params?.get("train");
  return (
    <>
      {children}
      {scId ? <Trainer scenarioId={scId}/> : null}
    </>
  )
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { uid, role } = useAppStore((s) => s.session);

  useEffect(() => {
    logEvent({
      action: 'app.open',
      details: { userAgent: navigator.userAgent },
      userId: uid,
      severity: 'info',
    });
  }, [uid, role]);


  return (
    <html lang="tr" suppressHydrationWarning>
       <head>
        <meta name="google" content="notranslate" />
        <meta httpEquiv="Content-Security-Policy" content="upgrade-insecure-requests" />
        <link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>🔥</text></svg>" />
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#0b0f14" />
      </head>
      <body className={`${inter.variable} font-sans antialiased`}>
        <Providers>
          <AuthProvider>
            <ThemeProvider>
              <AppLoader>
                <Hotkeys />
                <TrainingWrapper>{children}</TrainingWrapper>
              </AppLoader>
              <Toaster />
            </ThemeProvider>
          </AuthProvider>
        </Providers>
      </body>
    </html>
  );
}
