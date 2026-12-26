import { unstable_cache } from "next/cache";
import { cache } from "react";
import calendar from "../../data/events.json" with { type: "json" };
import sources from "../../data/sources.json" with { type: "json" };
import { calendarFor } from "./calendar.ts";
import {
  buildSongs, childrenSongs, covers, findSong, forTheme, fromChannel, karaoke, matchesTheme, modern, newest, popular,
  searchable, topArtists, type ThemeId, type Track,
} from "./library.ts";
import { ROW_SIZE, weave, type CardSong, type HomeRow, type Row, type SearchSong } from "./rows.ts";
import { channels } from "./song-filter.ts";
import { DAY_SECONDS, getPlaylistIds, getVideos, mapLimit, searchIds, uploadsPlaylist } from "./youtube.ts";

const themeIds = Object.keys(sources.themeTerms) as ThemeId[];

export function toCard(track: Track): CardSong {
  const label = track.karaoke ? "Karaoke, " : track.cover ? "Cover, " : "";
  return { id: track.id, title: track.title, artist: label + track.artist };
}

const cachedForADay = { revalidate: DAY_SECONDS };

/** The songs of every trusted channel. */
const getChannelIds = unstable_cache(
  async () => {
    const playlists = channels.flatMap((channel) => channel.playlists ?? [uploadsPlaylist(channel.id)]);
    const uploads = await mapLimit(playlists, 8, getPlaylistIds);
    return [...channels.flatMap((channel) => channel.videos ?? []), ...uploads.flat()];
  },
  ["channel-ids", JSON.stringify(sources.channels)],
  cachedForADay,
);

const search = unstable_cache(searchIds, ["search"], cachedForADay);

/**
 * Searching has a small daily quota. When it is used up the channels alone still fill
 * the site, and because the failure is not cached the search is tried again later.
 */
async function trySearch(query: string) {
  try {
    return await search(query);
  } catch (error) {
    console.warn(`Search skipped: ${error}`);
    return [];
  }
}

const getDetails = unstable_cache(
  async (ids: string[]) => (await getVideos(ids)).filter((video) => video.playable),
  ["details"],
  cachedForADay,
);

async function getVideosFor(theme: ThemeId) {
  const { umum, anak, cover, karaoke, modern, [theme]: themed } = sources.keywords;
  const [uploads, found] = await Promise.all([
    getChannelIds(),
    mapLimit([...umum, ...anak, ...cover, ...karaoke, ...modern, ...themed], 4, trySearch),
  ]);
  return getDetails([...new Set([...uploads, ...found.flat()])]);
}

const getSongs = cache(async (theme: ThemeId) => buildSongs(await getVideosFor(theme)));

type DecemberSong = CardSong & { karaoke: boolean };
const decemberSongs: DecemberSong[] = sources.decemberOnly.videos.map(({ id, title, artist, ...video }) => {
  const karaoke = "karaoke" in video;
  return { id, title, artist: karaoke ? `Karaoke, ${artist}` : artist, karaoke };
});

/** General songs about mothers, shown in December only and never in search or other rows. */
const getDecemberSongs = unstable_cache(
  async () => {
    const found = await getVideos(decemberSongs.map((song) => song.id));
    const playable = new Set(found.filter((video) => video.playable).map((video) => video.id));
    return decemberSongs.filter((song) => playable.has(song.id));
  },
  ["december-v2", ...decemberSongs.map((song) => song.id)],
  { revalidate: DAY_SECONDS },
);

const POPULAR_LIMIT = 100;
const slug = (name: string) => name.toLowerCase().replace(/\W+/g, "-");

async function getMonth(now: Date) {
  const today = calendarFor(now);
  const [songs, december] = await Promise.all([
    getSongs(today.theme),
    today.month === sources.decemberOnly.month ? getDecemberSongs() : [],
  ]);
  return { today, songs, december };
}

/** Every row in home page order, cut to `limit` songs each. */
function buildRows({ today, songs, december }: Awaited<ReturnType<typeof getMonth>>, now: Date, limit: number): Row[] {
  const { playlists } = sources;
  const card = ({ id, title, artist }: CardSong): CardSong => ({ id, title, artist });
  const monthSongs = december.filter((song) => !song.karaoke).map(card);
  const monthKaraoke = december.filter((song) => song.karaoke).map(card);
  const row = (id: string, title: string, tracks: Track[], note?: string): Row => ({
    id, title, note, songs: tracks.map(toCard),
  });

  return [
    {
      id: "bulan-ini",
      title: "Musik Bulan Ini",
      note: today.title,
      songs: weave(forTheme(songs, today.theme, limit).map(toCard), monthSongs, limit),
    },
    row("modern", "Lagu Buddhis Modern", modern(songs, limit)),
    row("baru", "Lagu Baru", newest(songs, now, limit), "Dua tahun terakhir"),
    row("populer", "Populer", popular(songs, Math.min(limit, POPULAR_LIMIT))),
    ...playlists.channels.map((name) => row(`channel-${slug(name)}`, name, fromChannel(songs, name, limit), "Channel")),
    row("cover", "Versi Cover", covers(songs, limit)),
    { id: "karaoke", title: "Karaoke", songs: [...monthKaraoke, ...karaoke(songs, limit).map(toCard)].slice(0, limit) },
    ...topArtists(songs, 5, playlists.singers, limit).map(({ name, tracks }) =>
      row(`artis-${slug(name)}`, name, tracks, "Artis"),
    ),
    row("anak", "Lagu Anak", childrenSongs(songs, limit)),
  ].filter(({ songs }) => songs.length > 0);
}

/** Every row with all of its songs. */
export async function getFullRows(now = new Date()) {
  return buildRows(await getMonth(now), now, Infinity);
}

/** The complete list behind a home page row. */
export async function getList(id: string, now = new Date()): Promise<Row | undefined> {
  return (await getFullRows(now)).find((row) => row.id === id);
}

export async function getCatalog(now = new Date()) {
  const month = await getMonth(now);
  const { today, songs } = month;
  const totals = new Map(buildRows(month, now, Infinity).map((row) => [row.id, row.songs.length]));
  const rows: HomeRow[] = buildRows(month, now, ROW_SIZE).map((row) => ({ ...row, total: totals.get(row.id)! }));

  const search: SearchSong[] = searchable(songs).map(({ key, track }) => ({
    ...toCard(track),
    key,
    karaoke: track.karaoke || undefined,
    text: [
      track.channel,
      ...(track.children ? ["lagu anak"] : []),
      ...themeIds.filter((id) => matchesTheme(track, id)).map((id) => calendar.themes[id].title),
    ].join(" "),
  }));

  return { today, rows, search };
}

export type SongPage = { song: CardSong; channel?: string; others: CardSong[]; related: CardSong[] };

export async function getSongPage(id: string, now = new Date()): Promise<SongPage | undefined> {
  const { theme } = calendarFor(now);
  const songs = await getSongs(theme);
  const found = findSong(songs, id);
  if (found) {
    return {
      song: toCard(found.track),
      channel: found.track.channel,
      others: found.others.map(toCard),
      related: found.related.map(toCard),
    };
  }
  const december = decemberSongs.find((song) => song.id === id);
  if (!december) return undefined;
  const others = decemberSongs.filter((song) => song.title === december.title && song !== december);
  return { song: december, others, related: forTheme(songs, "bakti-orang-tua").map(toCard) };
}
