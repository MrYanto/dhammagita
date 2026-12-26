import Image from "next/image";
import type { CardSong } from "@/lib/catalog";
import { cn } from "@/lib/utils";

/** Opens the video on YouTube for now; the site's own player takes this over. */
export function SongCard({ song, className }: { song: CardSong; className?: string }) {
  return (
    <a
      href={`https://www.youtube.com/watch?v=${song.id}`}
      target="_blank"
      rel="noopener"
      className={cn("group block rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/60", className)}
    >
      <Image
        src={`https://i.ytimg.com/vi/${song.id}/mqdefault.jpg`}
        alt=""
        width={320}
        height={180}
        unoptimized
        className="aspect-video w-full rounded-lg bg-muted object-cover transition-opacity group-hover:opacity-80"
      />
      <span className="mt-2 line-clamp-2 text-sm leading-snug font-medium group-hover:text-primary">{song.title}</span>
      <span className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{song.artist}</span>
    </a>
  );
}
