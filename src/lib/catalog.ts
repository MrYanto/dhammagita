import { unstable_cache } from "next/cache";
import { cache } from "react";
import calendar from "../../data/events.json" with { type: "json" };
import sources from "../../data/sources.json" with { type: "json" };
import { calendarFor } from "./calendar.ts";
import {
  buildSongs, childrenSongs, covers, findSong, forTheme, fromChannel, karaoke, matchesTheme, newest, popular,
  searchable, topArtists, type ThemeId, type Track,
} from "./library.ts";
import { weave, type CardSong, type Row, type SearchSong } from "./rows.ts";
import { channels } from "./song-filter.ts";
import { DAY_SECONDS, getPlaylistIds, getVideos, mapLimit, searchIds, uploadsPlaylist } from "./youtube.ts";

const themeIds = Object.keys(sources.themeTerms) as ThemeId[];

export function toCard(track: Track): CardSong {
  const label = track.karaoke ? "Karaoke, " : track.cover ? "Cover, " : "";
  return { id: track.id, title: track.title, artist: label + track.artist };
}

/** Everything YouTube is asked for, kept for a day so all pages share one refresh. */
const getVideosFor = unstable_cache(
  async (theme: ThemeId) => {
    const { umum, anak, cover, karaoke, [theme]: themed } = sources.keywords;
    const playlists = channels.flatMap((channel) => channel.playlists ?? [uploadsPlaylist(channel.id)]);
    const [uploads, found] = await Promise.all([
      mapLimit(playlists, 8, getPlaylistIds),
      mapLimit([...umum, ...anak, ...cover, ...karaoke, ...themed], 4, searchIds),
    ]);
    const videos = await getVideos([...new Set([...uploads, ...found].flat())]);
    return videos.filter((video) => video.playable);
  },
  ["videos-v1"],
  { revalidate: DAY_SECONDS },
);

const getSongs = cache(async (theme: ThemeId) => buildSongs(await getVideosFor(theme)));

/** General songs about mothers, shown in December only and never in search or other rows. */
const getDecemberSongs = unstable_cache(
  async (): Promise<CardSong[]> => {
    const { videos } = sources.decemberOnly;
    const found = await getVideos(videos.map((video) => video.id));
    const playable = new Set(found.filter((video) => video.playable).map((video) => video.id));
    return videos.filter((video) => playable.has(video.id)).map(({ id, title, artist }) => ({ id, title, artist }));
  },
  ["december-v1", ...sources.decemberOnly.videos.map((video) => video.id)],
  { revalidate: DAY_SECONDS },
);

export async function getCatalog(now = new Date()) {
  const today = calendarFor(now);
  const [songs, december] = await Promise.all([
    getSongs(today.theme),
    today.month === sources.decemberOnly.month ? getDecemberSongs() : [],
  ]);
  const { playlists } = sources;
  const row = (id: string, title: string, tracks: Track[], note?: string): Row => ({
    id, title, note, songs: tracks.map(toCard),
  });

  const rows: Row[] = [
    {
      id: "bulan-ini",
      title: "Musik Bulan Ini",
      note: today.title,
      songs: weave(forTheme(songs, today.theme).map(toCard), december),
    },
    row("populer", "Populer", popular(songs)),
    ...playlists.channels.map((name) => row(`channel-${name.toLowerCase().replace(/\W+/g, "-")}`, name, fromChannel(songs, name), "Channel")),
    row("cover", "Versi Cover", covers(songs)),
    row("karaoke", "Karaoke", karaoke(songs)),
    ...topArtists(songs, 5, playlists.singers).map(({ name, tracks }) =>
      row(`artis-${name.toLowerCase().replace(/\W+/g, "-")}`, name, tracks, "Artis"),
    ),
    row("anak", "Lagu Anak", childrenSongs(songs)),
    row("baru", "Baru", newest(songs)),
  ].filter(({ songs }) => songs.length > 0);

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
  const december = sources.decemberOnly.videos.find((video) => video.id === id);
  if (!december) return undefined;
  const { title, artist } = december;
  return { song: { id, title, artist }, others: [], related: forTheme(songs, "bakti-orang-tua").map(toCard) };
}
