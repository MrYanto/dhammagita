"use client";

import { ExternalLink, ListPlus, Play } from "lucide-react";
import Image from "next/image";
import { usePlayer, usePlayerStatus } from "@/components/player";
import { SongRow } from "@/components/song-row";
import { Button, buttonVariants } from "@/components/ui/button";
import type { SongPage } from "@/lib/catalog";
import { cn } from "@/lib/utils";

export function SongView({ song, channel, others, related }: SongPage) {
  const { play, dispatch, setStage } = usePlayer();
  const { queue, song: current } = usePlayerStatus();
  const isCurrent = current?.id === song.id;
  const isQueued = queue.songs.some((queued) => queued.id === song.id);
  const start = () => play([song, ...related]);

  return (
    <main className="flex-1 pb-16">
      <div className="mx-auto max-w-4xl sm:px-8 sm:pt-8">
        <div ref={isCurrent ? setStage : undefined} className="relative aspect-video w-full overflow-hidden bg-black sm:rounded-xl">
          {!isCurrent && (
            <button type="button" onClick={start} aria-label={`Putar ${song.title}`} className="group size-full outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset">
              <Image src={`https://i.ytimg.com/vi/${song.id}/hqdefault.jpg`} alt="" width={480} height={360} unoptimized priority className="size-full object-cover opacity-80" />
              <span className="absolute inset-0 m-auto grid size-16 place-items-center rounded-full bg-primary text-primary-foreground transition-transform group-hover:scale-105">
                <Play className="size-7 translate-x-0.5 fill-current" />
              </span>
            </button>
          )}
        </div>
        <div className="px-4 pt-5 sm:px-0">
          <h1 className="font-heading text-3xl leading-tight text-balance sm:text-4xl">{song.title}</h1>
          <p className="mt-1 text-foreground/80">{song.artist}</p>
          {channel && !song.artist.endsWith(channel) && <p className="mt-0.5 text-sm text-muted-foreground">Dari channel {channel}</p>}
          <div className="mt-5 flex flex-wrap gap-2">
            {!isCurrent && (
              <Button onClick={start} className="h-11 rounded-full px-5"><Play className="fill-current" />Putar</Button>
            )}
            {!isQueued && (
              <Button variant="secondary" onClick={() => dispatch({ type: "add", song })} className="h-11 rounded-full px-5">
                <ListPlus />Tambah ke antrean
              </Button>
            )}
            <a href={`https://www.youtube.com/watch?v=${song.id}`} target="_blank" rel="noopener" className={cn(buttonVariants({ variant: "secondary" }), "h-11 rounded-full px-5")}>
              <ExternalLink />Buka di YouTube
            </a>
          </div>
        </div>
      </div>
      <div className="mt-12 space-y-10">
        {others.length > 0 && (
          <SongRow row={{ id: "versi-lain", title: "Versi lain", note: `${others.length} versi`, songs: others }} playAll={false} thenPlay={related} />
        )}
        {related.length > 0 && <SongRow row={{ id: "terkait", title: "Lagu terkait", songs: related }} />}
      </div>
    </main>
  );
}
