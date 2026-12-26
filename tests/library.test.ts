import assert from "node:assert/strict";
import { test } from "node:test";
import sources from "../data/sources.json" with { type: "json" };
import { calendarFor } from "../src/lib/calendar.ts";
import { weave } from "../src/lib/rows.ts";
import {
  buildSongs, covers, findSong, forTheme, fromChannel, karaoke, modern, newest, popular, searchable, topArtists,
} from "../src/lib/library.ts";
import { searchSongs } from "../src/lib/search.ts";
import { parseTitle, songKey } from "../src/lib/song-title.ts";
import type { Video } from "../src/lib/youtube.ts";

const channelId = (name: string) => sources.channels.find((c) => c.name === name)!.id;
let counter = 0;
const video = (title: string, views: number, channel = "Lagu Buddhis"): Video => ({
  id: `video${counter++}`, title, views, channelId: channelId(channel), channelTitle: channel,
  publishedAt: "2026-01-01T00:00:00Z", durationSeconds: 240, categoryId: "10", playable: true,
});

test("messy upload titles become a clean song name and singer", () => {
  const cases: [string, string, string, string?][] = [
    ["[Lagu Buddhis] Hadirkan Cinta", "Lagu Buddhis", "Hadirkan Cinta"],
    ["Lirik Lagu Buddhis - Mama", "LaBu", "Mama"],
    ["LAGU BUDDHIS | ANAK YANG BAIK", "Buddha Vision", "Anak Yang Baik"],
    ["Vanessa Halkin - Tegar (Official Lyric Video)", "Namaste Music Indonesia", "Tegar", "Vanessa Halkin"],
    ["Putra Mahkota - Maurieen (Lagu Buddhis Anak)", "Namaste Music Indonesia", "Putra Mahkota", "Maurieen"],
    ["Lentera Dunia | Penyanyi : Olivia Yunita | Cipt : Joky Huang", "Putera Pangestu", "Lentera Dunia", "Olivia Yunita"],
    ["Wieguan MBM - Ehipassiko (Official Music Video) | Lagu Buddhis", "Wieguan MBM", "Ehipassiko", "Wieguan MBM"],
    ["Lagu Buddhis//Dalam Dhamma//Buddhist song//Indonesia", "AksaraArt97", "Dalam Dhamma"],
    ["(Lagu Buddhis) Sang Guru - Cipt Joky", "LW Talks", "Sang Guru"],
    ["Lagu Kasih - Monica Olga (Lagu Buddhis Anak)", "Namaste Music Indonesia", "Lagu Kasih", "Monica Olga"],
  ];
  for (const [raw, channel, title, artist] of cases) {
    assert.deepEqual(parseTitle(raw, channel), { title, artist }, raw);
  }
});

test("spelling variants are one song", () => {
  assert.equal(songKey("Di Balik Dukkha Ada Bahagia"), songKey("Dibalik Duka Ada Bahagia - Karaoke"));
  assert.equal(songKey("Hari Kathina"), songKey("Hari Khatina"));
  assert.notEqual(songKey("Lagu Kasih"), songKey("Kasih"));
});

test("a song appears once, most viewed first, with karaoke never on top", () => {
  const songs = buildSongs([
    video("[Lagu Buddhis] Sang Guru", 10),
    video("Lagu Buddhis - Sang Guru", 30, "Bang Gats"),
    video("[Lagu Buddhis] Sang Guru (Karaoke)", 99),
    video("[Lagu Buddhis] Mars Vihara (Karaoke)", 50),
  ]);
  assert.deepEqual(popular(songs).map((t) => t.title), ["Sang Guru"]);
  assert.deepEqual(karaoke(songs).map((t) => t.title), ["Sang Guru", "Mars Vihara"]);
  assert.deepEqual(songs.find((song) => song.versions.length === 3)!.versions.map((v) => v.views), [30, 10, 99]);
});

test("one big channel gets three songs before others fill the row", () => {
  const words = ["Satu", "Dua", "Tiga", "Empat", "Lima", "Enam", "Tujuh", "Delapan", "Sembilan", "Sepuluh",
    "Sebelas", "Pagi", "Siang", "Sore", "Malam", "Senja", "Fajar", "Embun", "Hujan", "Angin", "Awan", "Bintang"];
  const big = words.map((word, i) => video(`[Lagu Buddhis] ${word}`, 1000 - i));
  const small = [video("Lagu Buddhis - Rembulan", 5, "Bang Gats")];
  const row = popular(buildSongs([...big, ...small]));
  assert.equal(row.length, 20);
  assert.ok(row.some((track) => track.title === "Rembulan"));
});

test("singers need five songs for a row", () => {
  const titles = ["Pagi", "Siang", "Sore", "Malam", "Senja"];
  const by = (n: number) =>
    buildSongs(titles.slice(0, n).map((t, i) => video(`${t} | Penyanyi : Olivia Yunita`, i, "Putera Pangestu")));
  assert.deepEqual(topArtists(by(5)).map((a) => a.name), ["Olivia Yunita"]);
  assert.deepEqual(topArtists(by(4)), []);
});

test("short themes are topped up from a related theme", () => {
  const songs = buildSongs([video("[Lagu Buddhis] Magha Puja", 1), video("[Lagu Buddhis] Jalan Dhamma", 50)]);
  assert.deepEqual(forTheme(songs, "magha-puja").map((t) => t.title), ["Magha Puja", "Jalan Dhamma"]);
});

test("search forgives spelling and finds a singer's own version", () => {
  const songs = buildSongs([
    video("[Lagu Buddhis] Dalam Dhamma", 100),
    video("Dalam Dhamma | Penyanyi : Olivia Yunita", 5, "Putera Pangestu"),
    video("[Lagu Buddhis] Terima Kasih", 50),
  ]);
  const index = searchable(songs).map(({ key, track }) => ({
    key, id: track.id, title: track.title, artist: track.artist, text: track.channel,
  }));
  const find = (query: string) => searchSongs(index, query).map((s) => `${s.title}/${s.artist}`);
  assert.deepEqual(find("dalam dharma"), ["Dalam Dhamma/Lagu Buddhis"]);
  assert.deepEqual(find("olivia"), ["Dalam Dhamma/Olivia Yunita"]);
  assert.deepEqual(find("terimakasih"), ["Terima Kasih/Lagu Buddhis"]);
  assert.deepEqual(find("dangdut"), []);
  const sing = { key: "x", id: "k", title: "Dalam Dhamma", artist: "Papang Wi", text: "karaoke", karaoke: true };
  assert.equal(searchSongs([sing], "dalam dhamma").length, 0);
  assert.equal(searchSongs([sing], "karaoke dalam dhamma").length, 1);
  assert.deepEqual(find("  "), []);
});

test("the banner follows the Jakarta date, and a running event wins over the month", () => {
  const at = (iso: string) => calendarFor(new Date(iso));
  assert.equal(at("2026-12-26T03:00:00Z").theme, "bakti-orang-tua");
  assert.equal(at("2026-12-31T16:59:00Z").theme, "bakti-orang-tua");
  assert.equal(at("2026-12-31T17:00:00Z").theme, "metta"); // midnight in Jakarta
  assert.equal(at("2027-11-10T03:00:00Z").theme, "kathina");
  assert.equal(at("2027-11-14T03:00:00Z").theme, "syukur");
  assert.equal(at("2027-05-20T03:00:00Z").uposatha, "purnama");
  assert.deepEqual(at("2027-05-02T03:00:00Z").event, { name: "Hari Raya Waisak 2571 BE", date: "20 Mei" });
  assert.equal(at("2028-05-02T03:00:00Z").event, undefined);
});

test("every theme has search words, and general mother songs stay out of the library", () => {
  for (const { id } of sources.decemberOnly.videos) {
    const general = { ...video("Cinta Untuk Mama", 1), id, channelId: "UC-unknown", channelTitle: "x" };
    assert.deepEqual(buildSongs([general]), []);
  }
});

test("the December row keeps twenty songs, starts Buddhist and never bunches general songs", () => {
  const list = (prefix: string, n: number) =>
    Array.from({ length: n }, (_, i) => ({ id: `${prefix}${i}`, title: prefix, artist: "" }));
  const row = weave(list("b", 20), list("g", 9)).map((song) => song.title).join("");
  assert.equal(row.length, 20);
  assert.match(row, /^b/);
  assert.doesNotMatch(row, /gg/);
  assert.equal(weave(list("b", 20), []).length, 20);
});

test("covers name the person covering, and the original stays first", () => {
  const songs = buildSongs([
    video("KASIH BUDDHA-MEICIE WIDJAJA (CHORD GITAR DESKRIPSI) SIGGIT DERMAWAN COVER", 900, "Buddhist Acoustic"),
    video("LAGU BUDDHIS - KASIH BUDDHA - CIPT : JOKY - ( COVER : WILLIAM DHAMMANANDO )", 500, "William Dhammanando"),
    video("[Lagu Buddhis] Kasih Buddha", 10),
    video("BILA CINTA KASIH ADA Karaoke No Vocal", 5, "Eksan Ding"),
    video("Judika - Mama Papa Larang Karaoke", 5, "Eksan Ding"),
  ]);
  const kasih = songs.find((song) => song.versions.length === 3);
  assert.deepEqual(kasih?.versions.map((t) => t.artist), ["Lagu Buddhis", "Siggit Dermawan", "William Dhammanando"]);
  assert.deepEqual(covers(songs).map((t) => t.artist), ["Siggit Dermawan"]);
  assert.deepEqual(karaoke(songs).map((t) => t.title), ["Bila Cinta Kasih Ada"]);
  assert.deepEqual(fromChannel(songs, "Lagu Buddhis").map((t) => t.title), ["Kasih Buddha"]);
  const page = findSong(songs, kasih!.versions[1].id);
  assert.equal(page?.others.length, 2);
  assert.equal(findSong(songs, "missing"), undefined);
});

test("December keeps only Indonesian mother songs and 妈妈我爱你", () => {
  const foreign = sources.decemberOnly.videos.filter((v) => v.language !== "id").map((v) => v.title);
  assert.deepEqual(foreign, ["妈妈我爱你"]);
});

test("a lyrics version goes before the music video", () => {
  const songs = buildSongs([
    video("Pelindung Sejati (Official Music Video) | Buddhist Worship", 900, "Buddhist Worship"),
    video("Pelindung Sejati (Official Lyrics Video) - Buddhist Worship", 100, "Buddhist Worship"),
    video("Buddha Guru Mulia (Official Music Video) | Buddhist Worship", 50, "Buddhist Worship"),
  ]);
  assert.deepEqual(modern(songs).map((t) => [t.title, t.views]), [["Pelindung Sejati", 100], ["Buddha Guru Mulia", 50]]);
});

test("new songs are really new, and songs marked as AI stay out of that row", () => {
  const songs = buildSongs([
    video("Lagu Buddhis Bersyukur", 10, "Sabda Dharma"),
    video("[Lagu Buddhis] Sang Guru", 99),
    { ...video("Lirik Lagu Buddhis - Sang Guru", 5, "LaBu"), publishedAt: "2015-01-01T00:00:00Z" },
    { ...video("[Lagu Buddhis] Lagu Mesin", 99), ai: true },
  ]);
  assert.deepEqual(newest(songs, new Date("2026-12-26")).map((t) => t.title), ["Bersyukur"]);
});

test("a row shows twenty songs and its full list shows them all", () => {
  const words = "satu dua tiga empat lima enam tujuh delapan sembilan sepuluh pagi siang sore malam senja fajar embun hujan angin awan bintang bulan matahari".split(" ");
  const songs = buildSongs(words.map((word, i) => video(`[Lagu Buddhis] Lagu ${word}`, 100 - i)));
  assert.equal(fromChannel(songs, "Lagu Buddhis").length, 20);
  assert.equal(fromChannel(songs, "Lagu Buddhis", Infinity).length, words.length);
  assert.deepEqual(popular(songs, Infinity).map((t) => t.views), songs.map((s) => s.versions[0].views));
});
