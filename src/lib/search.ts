import { commonSpelling } from "./text.ts";
import type { SearchSong } from "./rows.ts";

/** Every word must appear somewhere; matches in the title come first. Input order (by views) breaks ties. */
export function searchSongs(songs: SearchSong[], query: string): SearchSong[] {
  const wanted = commonSpelling(query);
  if (!wanted) return [];
  const words = wanted.split(" ");
  const joined = wanted.replaceAll(" ", "");

  const wantsKaraoke = words.includes("karaoke");
  const best = new Map<string, { song: SearchSong; score: number }>();
  for (const song of songs) {
    if (song.karaoke && !wantsKaraoke) continue;
    const title = commonSpelling(song.title);
    const artist = commonSpelling(song.artist);
    const everything = ` ${title} ${artist} ${commonSpelling(song.text)}`;
    const compactTitle = title.replaceAll(" ", "");
    // Joined words also match: "terimakasih" finds "Terima Kasih".
    const inTitle = joined.length > 2 && compactTitle.includes(joined);
    if (!inTitle && !words.every((word) => everything.includes(` ${word}`))) continue;
    const score = compactTitle === joined ? 4 : inTitle ? 3 : artist.includes(wanted) ? 2 : 1;
    if (score > (best.get(song.key)?.score ?? 0)) best.set(song.key, { song, score });
  }
  return [...best.values()].sort((a, b) => b.score - a.score).map(({ song }) => song);
}
