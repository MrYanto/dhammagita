import sources from "../../data/sources.json" with { type: "json" };
import { channels, hasTerm, isAlternateVersion, isBuddhistSong, isChildrenSong } from "./song-filter.ts";
import { parseTitle, songKey } from "./song-title.ts";
import type { Video } from "./youtube.ts";

export type Track = {
  id: string;
  title: string;
  /** The singer when the title names one, otherwise the channel. */
  artist: string;
  singerKnown: boolean;
  channel: string;
  views: number;
  publishedAt: string;
  durationSeconds: number;
  children: boolean;
  trusted: boolean;
  alternate: boolean;
};

/** One song with every upload of it; `versions[0]` is the one shown in rows. */
export type Song = { key: string; versions: Track[] };

export type ThemeId = keyof typeof sources.themeTerms;

export const ROW_SIZE = 20;

const byViews = (a: Track, b: Track) => b.views - a.views;
const main = (song: Song) => song.versions[0];

function toTrack(video: Video): Track {
  const channel = channels.find((c) => c.id === video.channelId);
  const channelName = channel?.name ?? video.channelTitle.replace(/ - Topic$/, "");
  const { title, artist } = parseTitle(video.title, channelName);
  return {
    id: video.id,
    title,
    artist: artist ?? channelName,
    singerKnown: artist !== undefined,
    channel: channelName,
    views: video.views,
    publishedAt: video.publishedAt,
    durationSeconds: video.durationSeconds,
    children: isChildrenSong(video),
    trusted: channel !== undefined,
    alternate: isAlternateVersion(video.title),
  };
}

export function buildSongs(videos: Video[]): Song[] {
  const groups = new Map<string, Track[]>();
  for (const video of videos) {
    if (!video.playable || !isBuddhistSong(video)) continue;
    const track = toTrack(video);
    const key = songKey(track.title);
    if (!key) continue;
    groups.set(key, [...(groups.get(key) ?? []), track]);
  }
  const rank = (track: Track) => (track.alternate ? 0 : track.trusted ? 2 : 1);
  return [...groups]
    .map(([key, versions]) => ({
      key,
      versions: versions.sort((a, b) => rank(b) - rank(a) || byViews(a, b)),
    }))
    .filter((song) => !main(song).alternate)
    .sort((a, b) => main(b).views - main(a).views);
}

/**
 * Fills a row of twenty. Three songs per channel come first so one big channel
 * cannot take over; the rest of its songs are used only if the row is still short.
 */
function mixedRow(tracks: Track[]): Track[] {
  const perChannel = new Map<string, number>();
  const first: Track[] = [];
  const spare: Track[] = [];
  for (const track of tracks) {
    const count = perChannel.get(track.channel) ?? 0;
    perChannel.set(track.channel, count + 1);
    (count < 3 ? first : spare).push(track);
  }
  const chosen = new Set([...first, ...spare].slice(0, ROW_SIZE));
  return tracks.filter((track) => chosen.has(track));
}

export const matchesTheme = (track: Track, theme: ThemeId) =>
  hasTerm(track.title, sources.themeTerms[theme]);

export const popular = (songs: Song[]) => mixedRow(songs.map(main));

/** Themes with few songs of their own are topped up from a related theme. */
export function forTheme(songs: Song[], theme: ThemeId): Track[] {
  const tracks = songs.map(main);
  const own = mixedRow(tracks.filter((track) => matchesTheme(track, theme)));
  const related = (sources.themeFallback as Partial<Record<ThemeId, ThemeId>>)[theme];
  if (!related) return own;
  const extra = tracks.filter((track) => matchesTheme(track, related) && !own.includes(track));
  return [...own, ...mixedRow(extra)].slice(0, ROW_SIZE);
}

export const childrenSongs = (songs: Song[]) =>
  mixedRow(
    songs
      .flatMap((song) => song.versions.find((track) => track.children && !track.alternate) ?? [])
      .sort(byViews),
  );

export const newest = (songs: Song[]) =>
  mixedRow(
    songs
      .map(main)
      .filter((track) => track.trusted)
      .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
      .slice(0, 80),
  );

/** One entry per song and singer, so searching a singer finds their own version. */
export const searchable = (songs: Song[]) =>
  songs.flatMap((song) => {
    const singers = new Set([main(song).artist]);
    const others = song.versions.filter((track) => {
      if (track.alternate || !track.singerKnown || singers.has(track.artist)) return false;
      singers.add(track.artist);
      return true;
    });
    return [main(song), ...others].map((track) => ({ key: song.key, track }));
  });

/** Singers with at least five songs, ranked by total views, each with their own versions. */
export function topArtists(songs: Song[], count = 5) {
  const artists = new Map<string, Track[]>();
  for (const song of songs) {
    const seen = new Set<string>();
    for (const track of song.versions) {
      if (track.alternate || !track.singerKnown || seen.has(track.artist)) continue;
      seen.add(track.artist);
      artists.set(track.artist, [...(artists.get(track.artist) ?? []), track]);
    }
  }
  return [...artists]
    .filter(([, tracks]) => tracks.length >= 5)
    .map(([name, tracks]) => ({
      name,
      views: tracks.reduce((sum, track) => sum + track.views, 0),
      tracks: tracks.sort(byViews).slice(0, ROW_SIZE),
    }))
    .sort((a, b) => b.views - a.views)
    .slice(0, count);
}
