"use client";

import { AudioLines, Play } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePlayerStatus } from "@/components/player";
import type { CardSong } from "@/lib/rows";
import { cn } from "@/lib/utils";

const focus = "outline-none focus-visible:ring-3 focus-visible:ring-ring/60";

/** The picture plays the song here; the title opens its page. */
export function SongCard({ song, onPlay }: { song: CardSong; onPlay: () => void }) {
  const isCurrent = usePlayerStatus().song?.id === song.id;
  return (
    <div className="group">
      <button type="button" onClick={onPlay} aria-label={`Putar ${song.title}, ${song.artist}`} className={cn("relative block w-full rounded-lg", focus)}>
        <Image
          src={`https://i.ytimg.com/vi/${song.id}/mqdefault.jpg`}
          alt=""
          width={320}
          height={180}
          unoptimized
          className={cn("aspect-video w-full rounded-lg bg-muted object-cover transition-opacity group-hover:opacity-80", isCurrent && "ring-2 ring-primary")}
        />
        <span className={cn("absolute right-2 bottom-2 grid size-8 place-items-center rounded-full", isCurrent ? "bg-primary text-primary-foreground" : "bg-background/85 text-foreground")}>
          {isCurrent ? <AudioLines className="size-4" /> : <Play className="size-3.5 translate-x-px fill-current" />}
        </span>
      </button>
      {/* No prefetch: hundreds of cards would each make the server build a page. */}
      <Link href={`/lagu/${song.id}`} prefetch={false} className={cn("mt-1 block rounded-md py-1 hover:text-primary", focus)}>
        <span className={cn("line-clamp-2 text-sm leading-snug font-medium", isCurrent && "text-primary")}>{song.title}</span>
        <span className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{song.artist}</span>
      </Link>
    </div>
  );
}
