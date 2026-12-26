import calendar from "../../data/events.json" with { type: "json" };
import sources from "../../data/sources.json" with { type: "json" };
import { calendarFor } from "./calendar.ts";
import {
  buildSongs, childrenSongs, forTheme, matchesTheme, newest, popular, ROW_SIZE, searchable, topArtists,
  type ThemeId, type Track,
} from "./library.ts";
import { channels } from "./song-filter.ts";
import { getUploadIds, getVideos, mapLimit, searchIds } from "./youtube.ts";

export type CardSong = { id: string; title: string; artist: string };
export type Row = { id: string; title: string; note?: string; songs: CardSong[] };
/** `text` is what the search looks through besides the title and artist. */
export type SearchSong = CardSong & { key: string; text: string };

const toCard = ({ id, title, artist }: Track): CardSong => ({ id, title, artist });
const themeIds = Object.keys(sources.themeTerms) as ThemeId[];

/** General songs about mothers, shown in December only and never in search or other rows. */
async function decemberSongs(month: number): Promise<CardSong[]> {
  const { decemberOnly } = sources;
  if (month !== decemberOnly.month) return [];
  const videos = await getVideos(decemberOnly.videos.map((video) => video.id));
  const playable = new Set(videos.filter((video) => video.playable).map((video) => video.id));
  return decemberOnly.videos
    .filter((video) => playable.has(video.id))
    .map(({ id, title, artist }) => ({ id, title, artist }));
}

/** Spreads the general songs evenly between the Buddhist ones, which always start the row. */
export function weave(buddhist: CardSong[], general: CardSong[]) {
  const row = buddhist.slice(0, ROW_SIZE - general.length);
  const step = (row.length + general.length) / general.length;
  general.forEach((song, i) => row.splice(Math.ceil((i + 1) * step) - 1, 0, song));
  return row;
}

export async function getCatalog(now = new Date()) {
  const today = calendarFor(now);
  const queries = [...sources.keywords.umum, ...sources.keywords.anak, ...sources.keywords[today.theme]];
  const [uploads, found, december] = await Promise.all([
    mapLimit(channels, 8, (channel) => getUploadIds(channel.id)),
    mapLimit(queries, 4, searchIds),
    decemberSongs(today.month),
  ]);
  const videos = await getVideos([...new Set([...uploads, ...found].flat())]);
  const songs = buildSongs(videos);

  const rows: Row[] = [
    {
      id: "bulan-ini",
      title: "Musik Bulan Ini",
      note: today.title,
      songs: weave(forTheme(songs, today.theme).map(toCard), december),
    },
    { id: "populer", title: "Populer", songs: popular(songs).map(toCard) },
    ...topArtists(songs).map((artist) => ({
      id: `artis-${artist.name.toLowerCase().replace(/\W+/g, "-")}`,
      title: artist.name,
      note: "Artis",
      songs: artist.tracks.map(toCard),
    })),
    { id: "anak", title: "Lagu Anak", songs: childrenSongs(songs).map(toCard) },
    { id: "baru", title: "Baru", songs: newest(songs).map(toCard) },
  ].filter((row) => row.songs.length > 0);

  const search: SearchSong[] = searchable(songs).map(({ key, track }) => ({
    ...toCard(track),
    key,
    text: [
      track.channel,
      ...(track.children ? ["lagu anak"] : []),
      ...themeIds.filter((id) => matchesTheme(track, id)).map((id) => calendar.themes[id].title),
    ].join(" "),
  }));

  return { today, rows, search };
}
