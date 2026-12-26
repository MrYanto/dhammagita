"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import { PlayAllButton } from "@/components/play-all-button";
import { usePlayer } from "@/components/player";
import { SongCard } from "@/components/song-card";
import { Button } from "@/components/ui/button";
import type { CardSong, Row } from "@/lib/rows";

type Props = {
  /** With a `total` above the songs shown, the row links to its full list. */
  row: Row & { total?: number };
  playAll?: boolean;
  /** Play this list after the chosen song, instead of the rest of the row. */
  thenPlay?: CardSong[];
};

export function SongRow({ row, playAll = true, thenPlay }: Props) {
  const { play } = usePlayer();
  const more = row.total !== undefined && row.total > row.songs.length;
  const list = useRef<HTMLUListElement>(null);
  const scroll = (direction: 1 | -1) =>
    list.current?.scrollBy({ left: direction * list.current.clientWidth * 0.8, behavior: "smooth" });

  return (
    <section aria-labelledby={row.id}>
      <div className="flex items-center gap-3 px-4 sm:px-8">
        <div className="min-w-0 flex-1 sm:flex sm:flex-none sm:items-baseline sm:gap-3">
          <h2 id={row.id} className="font-heading text-xl leading-tight text-balance sm:text-2xl">{row.title}</h2>
          {(row.note || more) && (
            <p className="flex flex-wrap items-center gap-x-3 text-sm text-muted-foreground">
              {row.note}
              {more && (
                <Link
                  href={`/daftar/${row.id}`}
                  prefetch={false}
                  aria-label={`Lihat semua ${row.total} lagu ${row.title}`}
                  className="-my-1.5 rounded-md py-3 text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  Lihat semua ({row.total})
                </Link>
              )}
            </p>
          )}
        </div>
        {playAll && <PlayAllButton songs={row.songs} partial={more} variant="secondary" className="h-10 px-4" />}
        <div className="ml-auto hidden gap-1 md:flex">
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
        {row.songs.map((song, index) => (
          <li key={song.id} className="w-40 shrink-0 snap-start sm:w-56">
            <SongCard song={song} onPlay={() => (thenPlay ? play([song, ...thenPlay]) : play(row.songs, index))} />
          </li>
        ))}
      </ul>
    </section>
  );
}
