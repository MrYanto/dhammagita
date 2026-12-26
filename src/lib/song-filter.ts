import sources from "../../data/sources.json" with { type: "json" };

export type Channel = {
  id: string;
  name: string;
  /** "khusus": the channel only posts Buddhist songs. "campuran": the title must prove it. */
  mode: "khusus" | "campuran";
  wajib?: string[];
  anak?: boolean;
};

export const channels = sources.channels as Channel[];
const { filter } = sources;

const normalize = (text: string) =>
  text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();

/** Whole-word match, so "gatha" does not hit "Tathagatha". CJK has no word breaks. */
function hasTerm(title: string, terms: string[]) {
  const text = normalize(title);
  return terms.some((raw) => {
    const term = normalize(raw);
    if (/\p{Script=Han}/u.test(term)) return text.includes(term);
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "u").test(text);
  });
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
