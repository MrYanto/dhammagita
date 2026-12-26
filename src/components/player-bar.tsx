"use client";

import { ListMusic, Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward, X } from "lucide-react";
import Link from "next/link";
import { useEffect, type ComponentProps } from "react";
import { usePlayer, usePlayerStatus } from "@/components/player";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const repeatLabel = { off: "Ulangi: mati", all: "Ulangi semua", one: "Ulangi satu lagu" };

function Control({ label, on, className, ...props }: ComponentProps<typeof Button> & { label: string; on?: boolean }) {
  return (
    <Button
      variant="ghost"
      aria-label={label}
      title={label}
      className={cn("h-11 w-full min-w-0 px-0 sm:w-11 [&_svg:not([class*='size-'])]:size-5", on ? "text-primary" : "text-foreground/80", className)}
      {...props}
    />
  );
}

type PlayerBarProps = { docked: boolean; open: boolean; onOpenChange: (open: boolean) => void };

/** The mini player. On phones the docked video fills its left side; on larger screens it sits above. */
export function PlayerBar({ docked, open, onOpenChange: setOpen }: PlayerBarProps) {
  const { dispatch, toggle, previous } = usePlayer();
  const { queue, song, playing } = usePlayerStatus();
  // The next time the player appears, the queue starts closed.
  useEffect(() => () => setOpen(false), [setOpen]);
  if (!song) return null;

  return (
    <section
      aria-label="Pemutar musik"
      onKeyDown={(event) => event.key === "Escape" && setOpen(false)}
      className={cn("fixed inset-x-0 bottom-0 z-20 border-t bg-card", docked && "max-sm:h-[200px] max-sm:pl-[200px]")}
    >
      {open && <QueuePanel onClose={() => setOpen(false)} />}
      <div className="flex h-full flex-col justify-between gap-1 p-2 sm:grid sm:h-20 sm:grid-cols-[1fr_auto_1fr] sm:items-center sm:gap-4 sm:px-6">
        <Link href={`/lagu/${song.id}`} prefetch={false} className="min-w-0 rounded-md px-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:px-0">
          <span className={cn("block text-sm font-medium", docked ? "line-clamp-2 sm:line-clamp-1" : "line-clamp-1")}>{song.title}</span>
          <span className="line-clamp-1 text-xs text-muted-foreground">{song.artist}</span>
        </Link>
        <div className={cn("flex items-center sm:contents", docked && "max-sm:flex-col max-sm:items-stretch")}>
          <div className="grid flex-1 grid-cols-3 items-center sm:flex sm:flex-none sm:gap-2">
            <Control label="Lagu sebelumnya" onClick={previous}><SkipBack /></Control>
            <Control
              label={playing ? "Jeda" : "Putar"}
              variant="default"
              onClick={toggle}
              className="mx-auto size-11 w-11 rounded-full text-primary-foreground sm:size-12 sm:w-12"
            >
              {playing ? <Pause className="size-5 fill-current" /> : <Play className="size-5 translate-x-px fill-current" />}
            </Control>
            <Control label="Lagu berikutnya" onClick={() => dispatch({ type: "next" })}><SkipForward /></Control>
          </div>
          <div className="grid flex-1 grid-cols-4 items-center sm:flex sm:flex-none sm:justify-end sm:gap-1">
            <Control label="Acak" aria-pressed={queue.shuffle} on={queue.shuffle} onClick={() => dispatch({ type: "shuffle" })}><Shuffle /></Control>
            <Control label={repeatLabel[queue.repeat]} on={queue.repeat !== "off"} onClick={() => dispatch({ type: "repeat" })}>
              {queue.repeat === "one" ? <Repeat1 /> : <Repeat />}
            </Control>
            <Control label="Antrean" aria-expanded={open} on={open} onClick={() => setOpen(!open)}><ListMusic /></Control>
            <Control label="Tutup pemutar" onClick={() => dispatch({ type: "close" })}><X /></Control>
          </div>
        </div>
      </div>
    </section>
  );
}

function QueuePanel({ onClose }: { onClose: () => void }) {
  const { dispatch } = usePlayer();
  const { queue } = usePlayerStatus();
  return (
    <div className="absolute inset-x-0 bottom-full flex max-h-[50dvh] flex-col border-t bg-popover sm:right-4 sm:left-auto sm:mb-2 sm:w-96 sm:rounded-xl sm:border">
      <div className="flex items-center justify-between py-1 pr-2 pl-4">
        <h2 className="font-heading text-lg">Antrean, {queue.songs.length} lagu</h2>
        <Button variant="ghost" className="size-11" aria-label="Tutup antrean" onClick={onClose}><X /></Button>
      </div>
      <ol className="overflow-y-auto overscroll-contain px-2 pb-2">
        {queue.songs.map((song, index) => {
          const current = index === queue.index;
          return (
            <li key={song.id} ref={current ? scrollIntoPanel : undefined} className="flex items-center rounded-lg hover:bg-muted">
              <button
                type="button"
                aria-current={current || undefined}
                onClick={() => dispatch({ type: "jump", index })}
                className="min-w-0 flex-1 rounded-lg px-2 py-2 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <span className={cn("line-clamp-1 text-sm", current && "font-medium text-primary")}>{song.title}</span>
                <span className="line-clamp-1 text-xs text-muted-foreground">{song.artist}</span>
              </button>
              <Button variant="ghost" className="size-11 text-muted-foreground" aria-label={`Hapus ${song.title} dari antrean`} onClick={() => dispatch({ type: "remove", index })}>
                <X />
              </Button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Scrolls only the list, never the page behind it. */
function scrollIntoPanel(item: HTMLLIElement | null) {
  const list = item?.parentElement;
  if (!item || !list) return;
  const top = item.offsetTop - list.offsetTop;
  if (top < list.scrollTop || top + item.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = top;
}
