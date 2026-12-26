"use client";

import { usePlayer } from "@/components/player";
import { SongCard } from "@/components/song-card";
import type { CardSong } from "@/lib/rows";
import { cn } from "@/lib/utils";

type SongGridProps = {
  songs: CardSong[];
  /** Show only the songs from `start` up to `end`. */
  start?: number;
  end?: number;
  className?: string;
};

/** Pressing a song plays the whole list from there, also the songs that are not shown. */
export function SongGrid({ songs, start = 0, end, className }: SongGridProps) {
  const { play } = usePlayer();
  return (
    <ul className={cn("grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] sm:gap-x-4", className)}>
      {songs.slice(start, end).map((song, index) => (
        <li key={song.id}>
          <SongCard song={song} onPlay={() => play(songs, start + index)} />
        </li>
      ))}
    </ul>
  );
}
