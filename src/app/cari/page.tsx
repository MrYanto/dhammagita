import type { Metadata } from "next";
import { Suspense } from "react";
import { SongSearch } from "@/components/song-search";

export const metadata: Metadata = { title: "Cari lagu | Dhammagita" };

const suggestions = ["Metta", "Waisak", "Asadha", "Kathina", "Karma", "Mama", "Lagu Anak", "Karaoke"];

export default function SearchPage() {
  return (
    <main className="flex-1 px-4 pt-8 pb-16 sm:px-8 sm:pt-12">
      <h1 className="font-heading text-3xl sm:text-4xl">Cari lagu</h1>
      <Suspense>
        <SongSearch suggestions={suggestions} />
      </Suspense>
    </main>
  );
}
