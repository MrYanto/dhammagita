import { Search } from "lucide-react";
import Link from "next/link";
import { DhammaWheel } from "@/components/dhamma-wheel";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-border/60 bg-background/95">
      <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-8">
        <Link href="/" className="flex items-center gap-2 rounded-md font-heading text-2xl text-primary outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          <DhammaWheel className="size-7 shrink-0" />
          Dhammagita
        </Link>
        <Link
          href="/cari"
          className="flex h-11 items-center gap-2 rounded-full border border-input px-4 text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 sm:w-64"
        >
          <Search className="size-4 shrink-0" aria-hidden />
          Cari lagu
        </Link>
      </div>
    </header>
  );
}
