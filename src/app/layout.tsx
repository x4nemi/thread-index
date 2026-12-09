import type { Metadata } from "next";
import { DM_Serif_Display, IBM_Plex_Mono, Inter } from "next/font/google";
import { Masthead, SiteFooter } from "@/components/Masthead";
import "./globals.css";

const serif = DM_Serif_Display({ variable: "--font-serif", weight: "400", style: ["normal", "italic"], subsets: ["latin"] });
const sans = Inter({ variable: "--font-sans", subsets: ["latin"] });
const mono = IBM_Plex_Mono({ variable: "--font-mono", weight: ["500"], subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Thread Index · DMC and Anchor floss converter",
  description: "Compare DMC and Anchor embroidery floss shades, save colors and build palettes.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable} ${mono.variable}`}>
      <body>
        <Masthead />
        <main className="page-body">
          {children}
          <SiteFooter />
        </main>
      </body>
    </html>
  );
}
