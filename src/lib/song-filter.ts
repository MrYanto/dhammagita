import sources from "../../data/sources.json" with { type: "json" };
import { foldText } from "./text.ts";

export type Channel = {
  id: string;
  name: string;
  /** "khusus": the channel only posts Buddhist songs. "campuran": the title must prove it. */
  mode: "khusus" | "campuran";
  wajib?: string[];
  anak?: boolean;
  /** Read these playlists instead of every upload, for channels that also post talks. */
  playlists?: string[];
  /** Single videos to include. YouTube's own "Topic" channels have no upload list to read. */
  videos?: string[];
  /** The performer, for channels whose titles name the original singer. */
  artis?: string;
};

export const channels = sources.channels as Channel[];
const { filter } = sources;

const patterns = new Map<string, RegExp>();
function patternFor(raw: string) {
  const known = patterns.get(raw);
  if (known) return known;
  const term = foldText(raw);
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const isHan = /\p{Script=Han}/u.test(term);
  const pattern = new RegExp(isHan ? escaped : `(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "u");
  patterns.set(raw, pattern);
  return pattern;
}

/** Whole-word match, so "gatha" does not hit "Tathagatha". CJK has no word breaks. */
export function hasTerm(title: string, terms: string[]) {
  const text = foldText(title);
  return terms.some((term) => patternFor(term).test(text));
}

export type Candidate = {
  title: string;
  channelId: string;
  durationSeconds: number;
  /** YouTube category; "10" is Music. Only needed for channels we do not know. */
  categoryId?: string;
};

export function isBuddhistSong(video: Candidate): boolean {
  if (sources.blockedChannels.some((c) => c.id === video.channelId)) return false;
  const { min, max } = filter.durationSeconds;
  if (video.durationSeconds < min || video.durationSeconds > max) return false;
  if (hasTerm(video.title, filter.blockedTerms)) return false;

  const channel = channels.find((c) => c.id === video.channelId);
  if (channel?.mode === "khusus") return true;
  if (channel) return hasTerm(video.title, channel.wajib ?? filter.buddhistTerms);
  return video.categoryId === "10" && hasTerm(video.title, filter.buddhistTerms);
}

/** Children's songs come from trusted channels only. */
export function isChildrenSong(video: Candidate): boolean {
  const channel = channels.find((c) => c.id === video.channelId);
  if (!channel || !isBuddhistSong(video)) return false;
  return channel.anak === true || hasTerm(video.title, filter.childTerms);
}

/** Karaoke and instrumental versions belong under "Versi lain", not in the rows. */
export const isAlternateVersion = (title: string) => hasTerm(title, filter.demotedTerms);
