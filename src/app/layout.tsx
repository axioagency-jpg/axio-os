import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Background } from "@/components/Background";
import { Sidebar } from "@/components/Sidebar";

const sans = Inter({
  subsets: ["latin"],
  variable: "--font-geist-sans",
  display: "swap",
});
const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

// AXIO is a live, local control plane — every page reads runtime data and
// the Claude engine. There is no SSG value, so render on demand (this is how
// it already runs in dev) and skip static prerendering.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "AXIO OS — Autonomous Business Operating System",
  description:
    "Command an entire company through a single intelligent Brain. AXIO OS turns goals into executed missions across all your projects.",
};

export const viewport: Viewport = {
  themeColor: "#050509",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body className="font-sans antialiased">
        <Background />
        <Sidebar />
        <main className="min-h-screen pt-14 lg:ml-[248px] lg:pt-0">{children}</main>
      </body>
    </html>
  );
}
