/** Shapes shared by the server and the browser. */
export type CardSong = { id: string; title: string; artist: string };
export type Row = { id: string; title: string; note?: string; songs: CardSong[] };
/** A row on a page: at most twenty songs, and how many the full list has. */
export type HomeRow = Row & { total: number };
/** `text` is what the search looks through besides the title and artist. */
export type SearchSong = CardSong & { key: string; text: string; karaoke?: boolean };

export const ROW_SIZE = 20;

/** Spreads the general songs evenly between the Buddhist ones, which always start the row. */
export function weave(buddhist: CardSong[], general: CardSong[], limit = ROW_SIZE) {
  const row = buddhist.slice(0, limit - general.length);
  const step = (row.length + general.length) / general.length;
  general.forEach((song, i) => row.splice(Math.ceil((i + 1) * step) - 1, 0, song));
  return row;
}
