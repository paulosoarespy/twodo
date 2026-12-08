import type { Metadata, Viewport } from "next";
import { SerwistProvider } from "./serwist-provider";
import { Inter } from "next/font/google";
import "./globals.css";
import { Suspense } from "react";
import { ThemeStyle } from "@/components/theme-style";

// Inter variável: o eixo opsz exige a fonte variável, então sem `weight`.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  axes: ["opsz"],
});

export const metadata: Metadata = {
  title: "TwoDo",
  description: "O que vocês dois querem viver, num lugar só.",
  appleWebApp: { capable: true, title: "TwoDo", statusBarStyle: "default" },
  icons: { apple: "/apple-touch-icon.png" },
};

// Mobile nativo: tela inteira sob o notch, teclado encolhe o layout, barra de status na cor do fundo.
// Nunca user-scalable=no nem maximum-scale=1 (campos com 16 px evitam o zoom).
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: "#F7F5F2", // --bg-page; o app não tem tema escuro
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${inter.variable} h-full antialiased`}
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
