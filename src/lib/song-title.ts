import sources from "../../data/sources.json" with { type: "json" };
import { commonSpelling, plainText } from "./text.ts";

const artistAliases = sources.artists.flatMap(({ name, aliases }) =>
  [name, ...(aliases ?? [])].map((alias) => ({ name, alias: plainText(alias) })),
);

/** Finds the first known singer named in the text. */
export function findArtist(text: string): string | undefined {
  const haystack = ` ${plainText(text)} `;
  let best: { name: string; at: number; length: number } | undefined;
  for (const { name, alias } of artistAliases) {
    const at = haystack.indexOf(` ${alias} `);
    if (at < 0) continue;
    if (!best || at < best.at || (at === best.at && alias.length > best.length)) {
      best = { name, at, length: alias.length };
    }
  }
  return best?.name;
}

const NOISE_IN_BRACKETS =
  /lagu|song|official|lirik|liri[ck]|lyric|liryc|karaoke|kara\b|audio|video|\bhd\b|konser|concert|acc?oustic|akustik|minus|nyanyi|short|versi|cover|chord|virtual|bahasa|metta voice|\bmv\b|remix|instrumental/i;
const CREDIT = /\b(?:penyanyi|vokal|vocal|voc|vok|singer|cip(?=[.:])|cipt(?:a|aan|akan(?=\.))?|composer|syair|song\s*\.)(?!\p{L})\s*[.:]?\s*/iu;
const SINGER = /\b(?:penyanyi|vokal|vocal|voc|vok|singer)\b\s*[.:]?\s*(.+?)\s*(?=\bcipta?\b|[|#(]|$)/i;

/** Phrases that describe the upload rather than the song. */
const BOILERPLATE = [
  /\bvideo\s*(?:klip|lirik)\b/gi,
  /\blagu\s+anak\s+budd?h?ist?\b(?:\s+karya\b.*$)?/gi,
  /\blagu\s*budd?h?ist?\s+anak\b(?!\s+(?:yang|mandiri)\b)/gi,
  /\blagu\s*budd?h?ist?\s+(?:waisak|kathina|mandarin|jawa|terbaru|indonesia|versi)(?=\s*(?:[-–:|]|$|\d))/gi,
  /\blagu\s*budd?h?ist?\b/gi,
  /(?:\bsiggit dermawan\s+)?\bcover(?:\s+by\b.*)?\W*$/gi,
  /^\s*cover\b/gi,
  /\bversi dengan lirik\b.*$/gi,
  /\bbudd?h?ist?\s+(?:youth\s+)?songs?a?\b/gi,
  /\b(?:lirik|lyrics?)\s+lagu\b(?!\s+kasih)/gi,
  /\b(?:kara?oke\s+lagu\b(?!\s+kasih)|kara?oke(?:\s+version)?|minus[\s-]*one|musik dan lirik|teks(?: dan)? lirik(?: lagu)?|midi)\b/gi,
  /^\s*lirik\b|\blirik\s*$/gi,
  /\bfull\s+hd\b|\+\s*lyrics?\b/gi,
  /(?:\bI\s+)?\bofficial\b.*$/gi,
  /-\s*(?:budd?h?ist?|terpopuler\b.*)\s*$/gi,
];

const trimEdges = (text: string) =>
  text
    .replace(/\s+/g, " ")
    .replace(/^[\s\-–—:|/.,"'“”)]+|[\s\-–—:|/.,"“”(#+]+$/g, "")
    .trim();

function cleanSegment(segment: string) {
  const credit = CREDIT.exec(segment);
  let text = credit ? segment.slice(0, credit.index) : segment;
  for (const pattern of BOILERPLATE) text = text.replace(pattern, " ");
  return trimEdges(text);
}

const isLoud = (text: string) => text === text.toUpperCase() && /\p{Lu}{3}/u.test(text);
const titleCase = (text: string) =>
  text.toLowerCase().replace(/(^|[\s(“"/-])(\p{L})/gu, (_, before, letter) => before + letter.toUpperCase());

/** "KASIH BUDDHA-MEICIE WIDJAJA": a tight hyphen only counts when a known singer follows it. */
function splitSinger(part: string) {
  const at = part.lastIndexOf("-");
  const after = plainText(part.slice(at + 1));
  return at > 0 && artistAliases.some(({ alias }) => alias === after) ? [part.slice(0, at), part.slice(at + 1)] : [part];
}

/** "Indahnya Kasih Lawrence Anzela" names the singer without any separator. */
function dropTrailingSinger(title: string) {
  for (const { alias } of artistAliases) {
    if (!alias.includes(" ") || !plainText(title).endsWith(` ${alias}`)) continue;
    return title.split(" ").slice(0, -alias.split(" ").length).join(" ");
  }
  return title;
}

const fixSpelling = (title: string) =>
  Object.entries(sources.titleFixes).reduce((text, [wrong, right]) => text.replace(wrong, right), title);

const IGNORED_SEGMENTS = new Set(["", "indonesia", "bahasa jawa", "sadhu", "lirik", "terbaru", "live"]);

export type ParsedTitle = { title: string; artist?: string };

/** The title is empty when nothing but tags and channel names was left. */
export function parseTitle(raw: string, channelName: string): ParsedTitle {
  const text = raw
    .replace(/#[^\s#|]+|@\w+/g, " ")
    .replace(/\b(?:lyrics?\s+)?no\s+vocal\b/gi, " ")
    .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{1F3FB}-\u{1F3FF}]/gu, " ")
    .replace(/[[({]([^\])}]*)[\])}]/g, (group, inner) => (NOISE_IN_BRACKETS.test(inner) ? " " : group));

  const credited = SINGER.exec(text)?.[1];
  const channel = plainText(channelName);
  const segments = text
    .split(/\s*(?:\|+|\/\/+)\s*/)
    .map(cleanSegment)
    .filter((segment) => {
      const plain = plainText(segment);
      const isChannelName = plain.startsWith(channel) && !/\s[-–—]\s/.test(segment);
      return !IGNORED_SEGMENTS.has(plain) && !isChannelName;
    });

  const parts = (segments[0] ?? "").split(/\s+[-–—]\s+|\s+by\s+/i).flatMap(splitSinger).map(trimEdges).filter(Boolean);
  // "Singer - Song" and "Song - Singer" both occur, so the known singers decide.
  const songParts = parts.filter((part) => !IGNORED_SEGMENTS.has(plainText(part)) && !findArtist(part) || part.split(" ").length > 8);
  const found = fixSpelling(dropTrailingSinger(songParts[0] ?? parts[0] ?? ""));
  // One quotation mark left over from a removed credit looks like a mistake.
  const title = found.split('"').length === 2 ? found.replace('"', "") : found;
  const singerPart = parts.find((part) => part !== title && findArtist(part));

  return {
    title: isLoud(title) ? titleCase(title) : title,
    artist: findArtist(credited ?? "") ?? (singerPart && findArtist(singerPart)) ?? findArtist(raw),
  };
}

/** Same song, different spelling: "Di Balik Dukkha" and "Dibalik Duka" share one key. */
export function songKey(title: string): string {
  return commonSpelling(title.replace(/\b(?:karaoke|minus one?|acc?oustic|akustik)\b/gi, " "))
    .replace(/^lagu (?!kasih)/, "")
    .replace(/\s+/g, "")
    .replace(/(.)\1+/gu, "$1");
}
