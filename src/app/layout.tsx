import type { Metadata } from "next";
import { Marcellus, Plus_Jakarta_Sans } from "next/font/google";
import { PlayerProvider } from "@/components/player";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });
const marcellus = Marcellus({ variable: "--font-marcellus", subsets: ["latin"], weight: "400" });

export const metadata: Metadata = {
  title: "Dhammagita",
  description: "Lagu-lagu Buddhis Indonesia, mengikuti kalender Buddhis.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${jakarta.variable} ${marcellus.variable} dark h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <PlayerProvider>
          <SiteHeader />
          {children}
          <SiteFooter />
        </PlayerProvider>
      </body>
    </html>
  );
}
