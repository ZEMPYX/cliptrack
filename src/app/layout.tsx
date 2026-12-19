import type { Metadata } from "next";
import { Suspense } from "react";
import { NavLinks, NavLinksFallback } from "@/components/nav-links";
import { geistMono, geistSans } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "ClipTrack", template: "%s · ClipTrack" },
  description: "Track clipping campaigns, views and earnings in one place.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">
        <header className="border-b border-line bg-surface-1">
          <div className="mx-auto flex max-w-6xl items-center gap-8 px-6 py-3">
            <span className="flex items-center gap-2 font-semibold tracking-tight">
              <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
                <rect width="24" height="24" rx="6" fill="var(--accent)" />
                <path d="M7 15.5l3.2-3.4 2.6 2.4L17 9.5" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              ClipTrack
            </span>
            <Suspense fallback={<NavLinksFallback />}>
              <NavLinks />
            </Suspense>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">{children}</main>
      </body>
    </html>
  );
}
