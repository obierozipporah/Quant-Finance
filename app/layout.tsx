import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "next-themes";
import { ActiveThemeProvider } from "@/components/active-theme";
import { cn } from "@/lib/utils";
import { Toaster } from "sonner";


import "./globals.css";

import QueryProvider from './QueryProvider';

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Quant Finance Platform",
  description: "Quantitative finance Tools for Smarter Investments",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // You can keep theme logic here if it does NOT use cookies()
  const activeTheme = "green";
  const isScaled = false;

  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}
      suppressHydrationWarning>
      <body
        className={cn(
          "overscroll-none bg-background font-sans antialiased",
          activeTheme ? `theme-${activeTheme}` : "",
          isScaled && "theme-scaled"
        )}
      >
        <Toaster position="top-center" richColors />
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
          enableColorScheme
        >
          <ActiveThemeProvider initialTheme={activeTheme}>
            <QueryProvider>
              {children}
            </QueryProvider>
          </ActiveThemeProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
