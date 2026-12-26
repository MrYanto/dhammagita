import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-start justify-center px-4 py-20 sm:px-8">
      <h1 className="font-heading text-3xl sm:text-4xl">Halaman ini tidak ditemukan</h1>
      <p className="mt-2 max-w-md text-muted-foreground">Lagunya mungkin sudah dihapus dari YouTube. Coba cari judulnya, mungkin ada versi lain.</p>
      <Link href="/cari" className={cn(buttonVariants(), "mt-6 h-11 rounded-full px-5")}>Cari lagu</Link>
    </main>
  );
}
