"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef } from "react";
import { SongCard } from "@/components/song-card";
import { Button } from "@/components/ui/button";
import type { Row } from "@/lib/catalog";

export function SongRow({ row }: { row: Row }) {
  const list = useRef<HTMLUListElement>(null);
  const scroll = (direction: 1 | -1) =>
    list.current?.scrollBy({ left: direction * list.current.clientWidth * 0.8, behavior: "smooth" });

  return (
    <section aria-labelledby={row.id}>
      <div className="flex items-end justify-between gap-4 px-4 sm:px-8">
        <h2 id={row.id} className="font-heading text-xl sm:text-2xl">
          {row.title}
          {row.note && <span className="ml-3 font-sans text-sm text-muted-foreground">{row.note}</span>}
        </h2>
        <div className="hidden gap-1 md:flex">
          <Button variant="ghost" size="icon-lg" aria-label={`${row.title}: geser ke kiri`} onClick={() => scroll(-1)}>
            <ChevronLeft />
          </Button>
          <Button variant="ghost" size="icon-lg" aria-label={`${row.title}: geser ke kanan`} onClick={() => scroll(1)}>
            <ChevronRight />
          </Button>
        </div>
      </div>
      <ul
        ref={list}
        className="mt-3 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:scroll-px-8 sm:gap-4 sm:px-8"
      >
        {row.songs.map((song) => (
          <li key={song.id} className="w-40 shrink-0 snap-start sm:w-56">
            <SongCard song={song} />
          </li>
        ))}
      </ul>
    </section>
  );
}
