"use client";

import { usePlayer } from "@/components/player";
import { SongCard } from "@/components/song-card";
import type { CardSong } from "@/lib/rows";
import { cn } from "@/lib/utils";

/** Pressing a song plays the whole list from there. */
export function SongGrid({ songs, className }: { songs: CardSong[]; className?: string }) {
  const { play } = usePlayer();
  return (
    <ul className={cn("grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] sm:gap-x-4", className)}>
      {songs.map((song, index) => (
        <li key={song.id}>
          <SongCard song={song} onPlay={() => play(songs, index)} />
        </li>
      ))}
    </ul>
  );
}
