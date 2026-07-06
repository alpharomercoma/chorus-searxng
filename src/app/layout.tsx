import type { Metadata } from "next";
import { Geist_Mono, Instrument_Sans, Newsreader } from "next/font/google";

import { KeyboardShortcuts } from "@/components/keyboard-shortcuts";
import { APP_NAME, APP_TAGLINE } from "@/lib/brand";

import "./globals.css";

const sans = Instrument_Sans({
  variable: "--font-sans-app",
  subsets: ["latin"],
});

const display = Newsreader({
  variable: "--font-display-app",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

const mono = Geist_Mono({
  variable: "--font-mono-app",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: `${APP_NAME} — private metasearch`,
  description: APP_TAGLINE,
};

// Applies the stored theme before first paint to avoid a flash.
const themeScript = `(function(){try{var t=localStorage.getItem("theme");var d=t?t==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d)}catch(e){}})()`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${sans.variable} ${display.variable} ${mono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh flex flex-col font-sans">
        {children}
        <KeyboardShortcuts />
      </body>
    </html>
  );
}
