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
  /** Sung by someone other than the usual singer, according to the upload. */
  cover: boolean;
  karaoke: boolean;
  /** Karaoke, instrumental and contest uploads never stand for the song in the normal rows. */
  alternate: boolean;
};

/** One song with every upload of it; `versions[0]` is the one shown in rows. */
export type Song = { key: string; versions: Track[] };

export type ThemeId = keyof typeof sources.themeTerms;

const ROW_SIZE = 20;

const byViews = (a: Track, b: Track) => b.views - a.views;
const main = (song: Song) => song.versions[0];
/** Songs that exist only as karaoke or instrumental stay out of the normal rows. */
const mains = (songs: Song[]) => songs.map(main).filter((track) => !track.alternate);

function toTrack(video: Video): Track {
  const channel = channels.find((c) => c.id === video.channelId);
  const channelName = channel?.name ?? video.channelTitle.replace(/ - Topic$/, "");
  const parsed = parseTitle(video.title, channelName);
  const artist = channel?.artis ?? parsed.artist;
  const words = video.title.replace(/#\S+/g, " ");
  return {
    id: video.id,
    title: parsed.title,
    artist: artist ?? channelName,
    singerKnown: artist !== undefined,
    channel: channelName,
    views: video.views,
    publishedAt: video.publishedAt,
    durationSeconds: video.durationSeconds,
    children: isChildrenSong(video),
    trusted: channel !== undefined,
    cover: /\bcover\b/i.test(words),
    karaoke: hasTerm(words, ["karaoke", "minus one", "no vocal"]),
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
  const rank = (track: Track) => (track.alternate ? 0 : track.cover ? 1 : track.trusted ? 3 : 2);
  return [...groups]
    .map(([key, versions]) => ({
      key,
      versions: versions.sort((a, b) => rank(b) - rank(a) || byViews(a, b)),
    }))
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

export const popular = (songs: Song[]) => mixedRow(mains(songs));

/** Themes with few songs of their own are topped up from a related theme. */
export function forTheme(songs: Song[], theme: ThemeId): Track[] {
  const tracks = mains(songs);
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
    mains(songs)
      .filter((track) => track.trusted && !track.cover)
      .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
      .slice(0, 80),
  );

/** The most viewed upload of each song that passes the test, one per song. */
const bestOfEach = (songs: Song[], test: (track: Track) => boolean) =>
  songs.flatMap((song) => song.versions.filter(test).sort(byViews)[0] ?? []).sort(byViews);

export const covers = (songs: Song[]) =>
  mixedRow(bestOfEach(songs, (track) => track.cover && !track.alternate));

export const karaoke = (songs: Song[]) => mixedRow(bestOfEach(songs, (track) => track.karaoke));

export const fromChannel = (songs: Song[], channel: string) =>
  bestOfEach(songs, (track) => track.channel === channel && !track.alternate).slice(0, ROW_SIZE);

/** One entry per song and singer, so searching a singer finds their own version, plus one karaoke. */
export const searchable = (songs: Song[]) =>
  songs.flatMap((song) => {
    const seen = new Set<string>();
    const sung = song.versions.filter((track, i) => {
      if (track.alternate || seen.has(track.artist) || (i > 0 && !track.singerKnown && !track.cover)) return false;
      seen.add(track.artist);
      return true;
    });
    const sing = song.versions.filter((track) => track.karaoke).sort(byViews).slice(0, 1);
    return [...sung, ...sing].map((track) => ({ key: song.key, track }));
  });

/** Singers with at least five songs, ranked by total views, each with their own versions. */
export function topArtists(songs: Song[], count = 5, always: string[] = []) {
  const artists = new Map<string, Track[]>();
  for (const song of songs) {
    const seen = new Set<string>();
    for (const track of song.versions) {
      if (track.alternate || !track.singerKnown || seen.has(track.artist)) continue;
      seen.add(track.artist);
      artists.set(track.artist, [...(artists.get(track.artist) ?? []), track]);
    }
  }
  const ranked = [...artists]
    .filter(([name, tracks]) => tracks.length >= 5 && !channels.some((channel) => channel.name === name))
    .map(([name, tracks]) => ({
      name,
      views: tracks.reduce((sum, track) => sum + track.views, 0),
      tracks: tracks.sort(byViews).slice(0, ROW_SIZE),
    }))
    .sort((a, b) => b.views - a.views);
  return ranked.filter((artist, i) => i < count || always.includes(artist.name));
}

export type FoundSong = { track: Track; others: Track[]; related: Track[] };

/** Everything the song page shows: the other versions, then songs by the same singer or theme. */
export function findSong(songs: Song[], id: string): FoundSong | undefined {
  const song = songs.find((candidate) => candidate.versions.some((track) => track.id === id));
  const track = song?.versions.find((candidate) => candidate.id === id);
  if (!song || !track) return undefined;
  const themes = (Object.keys(sources.themeTerms) as ThemeId[]).filter((theme) => matchesTheme(track, theme));
  const rest = songs.filter((candidate) => candidate !== song);
  const bySinger = track.singerKnown
    ? bestOfEach(rest, (other) => other.artist === track.artist && other.alternate === track.alternate)
    : [];
  const pool = track.karaoke
    ? bestOfEach(rest, (other) => other.karaoke)
    : mains(rest).filter((other) => themes.length === 0 || themes.some((theme) => matchesTheme(other, theme)));
  const related = new Map([...bySinger.slice(0, 8), ...mixedRow(pool)].map((other) => [other.id, other]));
  return {
    track,
    others: song.versions.filter((other) => other !== track),
    related: [...related.values()].slice(0, ROW_SIZE),
  };
}
