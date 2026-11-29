import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { Toaster } from "@/components/ui/toaster";
import { NavigationProgress } from "@/components/navigation-progress";

const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Innovize AI | Revenue Intelligence Platform",
  description: "AI-powered revenue intelligence and sales research",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Follow the OS light/dark setting before first paint (no stored override yet). */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var m=window.matchMedia("(prefers-color-scheme: dark)");var a=function(){document.documentElement.setAttribute("data-theme",m.matches?"dark":"light")};a();m.addEventListener("change",a)}catch(e){}})()`,
          }}
        />
      </head>
      <body
        className={`${geist.variable} ${geistMono.variable} antialiased font-sans`}
      >
        <Providers>
          <NavigationProgress />
          {children}
          <Toaster />
        </Providers>
      </body>
    </html>
  );
}
