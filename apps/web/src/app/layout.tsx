import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { QueryProvider } from "@/components/providers/query-provider";
import { AuthProvider } from "@/components/providers/auth-provider";
import ClientStateInitializer from "@/components/client-state-initializer";
import AIAssistantWidget from "@/components/ai-assistant/ai-assistant-widget";
import OnboardingWizard from "@/components/onboarding/onboarding-wizard";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: 'swap', // Improve font loading performance
  preload: true,
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: 'swap',
  preload: true,
});

export const metadata: Metadata = {
  title: {
    default: "Language Learning App - Learn Italian & Spanish with AI",
    template: "%s | Language Learning App"
  },
  description: "Master Italian and Spanish through AI-powered interactive lessons, games, and real-world practice. Start your language learning journey today!",
  keywords: ["language learning", "Italian", "Spanish", "AI", "interactive lessons", "language games"],
  authors: [{ name: "Language Learning App Team" }],
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://yourdomain.com",
    siteName: "Language Learning App",
    title: "Learn Italian & Spanish with AI",
    description: "Master languages through interactive AI-powered lessons and games",
  },
  twitter: {
    card: "summary_large_image",
    title: "Language Learning App - Learn Italian & Spanish",
    description: "Master languages through interactive AI-powered lessons",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#000000' }
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <QueryProvider>
          <AuthProvider>
            <ThemeProvider
              attribute="class"
              defaultTheme="system"
              enableSystem
              disableTransitionOnChange
            >
              {children}
              <ClientStateInitializer />
              <AIAssistantWidget />
              <OnboardingWizard />
            </ThemeProvider>
          </AuthProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
