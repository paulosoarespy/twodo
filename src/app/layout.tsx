import type { Metadata, Viewport } from "next";
import { SerwistProvider } from "./serwist-provider";
import { Instrument_Sans, Instrument_Serif } from "next/font/google";
import "./globals.css";
import { Suspense } from "react";
import { ThemeStyle } from "@/components/theme-style";
import { DEFAULT_COLOR } from "@/lib/theme";

const instrumentSans = Instrument_Sans({
  variable: "--font-instrument-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: "TwoDo",
  description: "O que vocês dois querem viver, num lugar só.",
  appleWebApp: { capable: true, title: "TwoDo", statusBarStyle: "default" },
  icons: { apple: "/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: DEFAULT_COLOR,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${instrumentSans.variable} ${instrumentSerif.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Suspense fallback={null}>
          <ThemeStyle />
        </Suspense>
        <SerwistProvider
          swUrl="/serwist/sw.js"
          disable={process.env.NODE_ENV === "development"}
        >
          {children}
        </SerwistProvider>
      </body>
    </html>
  );
}
