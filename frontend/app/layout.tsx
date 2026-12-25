import type { Metadata } from "next";
import localFont from "next/font/local";
import { CrtFrame } from "@/components/CrtFrame";
import "./globals.css";

// Self-hosted via @fontsource, so builds work offline.
const pixelFont = localFont({
  src: "../node_modules/@fontsource/press-start-2p/files/press-start-2p-latin-400-normal.woff2",
  weight: "400",
  variable: "--font-pixel-face",
  display: "swap",
});

const bodyFont = localFont({
  src: [
    {
      path: "../node_modules/@fontsource/atkinson-hyperlegible/files/atkinson-hyperlegible-latin-400-normal.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../node_modules/@fontsource/atkinson-hyperlegible/files/atkinson-hyperlegible-latin-700-normal.woff2",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-body-face",
  display: "swap",
});

export const metadata: Metadata = {
  title: "AI Engineering Arcade",
  description: "Learn AI engineering by playing: lessons, quizzes, boss battles and mini-labs.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${pixelFont.variable} ${bodyFont.variable}`}>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:bg-black focus:p-2"
        >
          Skip to main content
        </a>
        <CrtFrame>
          <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">
            {children}
          </main>
        </CrtFrame>
      </body>
    </html>
  );
}
