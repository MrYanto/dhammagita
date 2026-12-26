"use client";

import { Play } from "lucide-react";
import { usePlayer } from "@/components/player";
import { Button } from "@/components/ui/button";
import type { CardSong } from "@/lib/rows";
import { cn } from "@/lib/utils";

/** `partial` is for a row that shows only part of its list. */
export function PlayAllButton({ songs, partial, className, variant }: { songs: CardSong[]; partial?: boolean; className?: string; variant?: "default" | "secondary" }) {
  const { play } = usePlayer();
  return (
    <Button variant={variant} onClick={() => play(songs)} className={cn("rounded-full", className)}>
      <Play className="fill-current" />
      {partial ? `Putar ${songs.length} lagu` : `Putar semua (${songs.length} lagu)`}
    </Button>
  );
}
