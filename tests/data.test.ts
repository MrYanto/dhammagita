import assert from "node:assert/strict";
import { test } from "node:test";
import events from "../data/events.json" with { type: "json" };
import sources from "../data/sources.json" with { type: "json" };
import { isAlternateVersion, isBuddhistSong, isChildrenSong } from "../src/lib/song-filter.ts";

const id = (name: string) => {
  const channel = sources.channels.find((c) => c.name === name);
  assert.ok(channel, `unknown channel ${name}`);
  return channel.id;
};
const song = (title: string, channelId: string, durationSeconds = 240, categoryId = "10") => ({
  title, channelId, durationSeconds, categoryId,
});
const DAY = 86_400_000;

test("channel and video ids are well formed and unique", () => {
  const ids = sources.channels.map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const value of ids) assert.match(value, /^UC[\w-]{22}$/);
  const videos = sources.decemberOnly.videos.map((v) => v.id);
  assert.equal(new Set(videos).size, videos.length);
  for (const value of videos) assert.match(value, /^[\w-]{11}$/);
});

test("every month has a theme with text and search keywords", () => {
  for (let month = 1; month <= 12; month++) {
    const theme = events.monthlyThemes[String(month) as keyof typeof events.monthlyThemes];
    assert.ok(theme in events.themes, `month ${month}`);
    assert.ok(theme in sources.keywords, `keywords for ${theme}`);
  }
});

test("events are valid dates, name a known source, and only the decree is official", () => {
  for (const event of events.events) {
    for (const date of [event.start, event.end]) {
      assert.equal(new Date(date).toISOString().slice(0, 10), date);
    }
    assert.ok(event.start <= event.end);
    assert.ok(event.theme in events.themes);
    const source = events.sources[event.source as keyof typeof events.sources];
    assert.equal(event.provisional, !source.official, event.name);
  }
});

test("uposatha days alternate every 14 to 16 days", () => {
  const days = [...events.uposatha.fullMoon, ...events.uposatha.newMoon].sort();
  assert.equal(days.length, 25);
  for (let i = 1; i < days.length; i++) {
    const gap = (Date.parse(days[i]) - Date.parse(days[i - 1])) / DAY;
    assert.ok(gap >= 14 && gap <= 16, `${days[i - 1]} to ${days[i]} is ${gap} days`);
  }
});

test("accepts Buddhist songs", () => {
  assert.ok(isBuddhistSong(song("[Lagu Buddhis] Bila Mengenal Sang Buddha", id("Lagu Buddhis"))));
  assert.ok(isBuddhistSong(song("Permainan Dunia", id("Huniyady"))));
  assert.ok(isBuddhistSong(song("Tathagatha", id("Huniyady"))));
  assert.ok(isBuddhistSong(song("LAGU BUDDHIS | ANAK YANG BAIK", id("Buddha Vision"))));
  assert.ok(isBuddhistSong(song("Lagu Buddhis - Bila Cinta Kasih Ada", "UCunknown")));
});

test("rejects talks, chanting, compilations and unrelated videos", () => {
  assert.ok(!isBuddhistSong(song("Power Supply 'KDM' 12V 30A", id("LW Talks"))));
  assert.ok(!isBuddhistSong(song("CERITA BUDDHIS | SI CACING", id("Buddha Vision"))));
  assert.ok(!isBuddhistSong(song("KARANIYA METTA SUTTA (Sutta Cinta Kasih)", id("Bang Gats"))));
  assert.ok(!isBuddhistSong(song("[Lagu Buddhis] Om Mani Padme Hum", id("Lagu Buddhis"))));
  assert.ok(!isBuddhistSong(song("新年歌 【安宁新年】 An Ning Xin Nian", id("Huniyady"))));
  assert.ok(!isBuddhistSong(song("[Lagu Buddhis] Puji Trinabi", id("Lagu Buddhis"))));
  assert.ok(!isBuddhistSong(song("[Lagu Buddhis] Persembahan Mandala", id("Lagu Buddhis"))));
  assert.ok(!isBuddhistSong(song("Buddha Bukan Tuhan? Banyak yang Salah Paham!", id("Buddhis Media"))));
  assert.ok(!isBuddhistSong(song("Lagu Buddhis Pilihan", id("Lagu Buddhis"), 2516)));
  assert.ok(!isBuddhistSong(song("Cinta Untuk Mama - Kenny", "UCunknown")));
  assert.ok(!isBuddhistSong(song("Lagu Buddhis Mama", "UCunknown", 240, "22")));
});

test("blocked channels never appear, even through keyword search", () => {
  for (const blocked of sources.blockedChannels) {
    assert.ok(!sources.channels.some((c) => c.id === blocked.id));
    assert.ok(!isBuddhistSong(song("Lagu Buddhis Hari Kathina", blocked.id)));
  }
});

test("children's songs come from trusted channels only", () => {
  assert.ok(isChildrenSong(song("Hari Waisak (Lagu Buddhis Anak)", id("Namaste Music Indonesia"))));
  assert.ok(isChildrenSong(song("Menghadapi Mara", id("Cici Metta"))));
  assert.ok(!isChildrenSong(song("Lagu Buddhis Anak", "UCunknown")));
});

test("karaoke is an alternate version, karaoke lyrics on screen are not", () => {
  assert.ok(isAlternateVersion("Selamat Hari Waisak (Plus Karaoke)"));
  assert.ok(!isAlternateVersion("[Lagu Buddhist] Sujudku (HD+Kara Lyrics)"));
});
