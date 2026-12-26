"use client";

import { Play } from "lucide-react";
import { usePlayer } from "@/components/player";
import { Button } from "@/components/ui/button";
import type { CardSong } from "@/lib/rows";
import { cn } from "@/lib/utils";

export function PlayAllButton({ songs, className, variant }: { songs: CardSong[]; className?: string; variant?: "default" | "secondary" }) {
  const { play } = usePlayer();
  return (
    <Button variant={variant} onClick={() => play(songs)} className={cn("rounded-full", className)}>
      <Play className="fill-current" />
      Putar semua ({songs.length} lagu)
    </Button>
  );
}
