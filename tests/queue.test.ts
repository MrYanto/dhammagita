import assert from "node:assert/strict";
import { test } from "node:test";
import { currentSong, emptyQueue, queueReducer, type Queue, type QueueAction } from "../src/lib/queue.ts";

const songs = ["a", "b", "c", "d"].map((id) => ({ id, title: id, artist: "" }));
const run = (queue: Queue, ...actions: QueueAction[]) =>
  actions.reduce((state, action) => queueReducer(state, action, () => 0), queue);
const start = (index = 0) => run(emptyQueue, { type: "play", songs, index });
const now = (queue: Queue) => currentSong(queue)?.id;

test("a list plays to the end, then stops", () => {
  let queue = start(2);
  assert.equal(now(queue), "c");
  queue = run(queue, { type: "ended" });
  assert.equal(now(queue), "d");
  const done = run(queue, { type: "ended" });
  assert.equal(done.active, false);
  assert.equal(done.turn, queue.turn);
});

test("repeat all starts over and repeat one plays the same song again", () => {
  const all = run(start(3), { type: "repeat" });
  assert.equal(now(run(all, { type: "ended" })), "a");
  const one = run(all, { type: "repeat" });
  const again = run(one, { type: "ended" });
  assert.equal(now(again), "d");
  assert.equal(again.turn, one.turn + 1);
  assert.equal(now(run(one, { type: "next" })), "a", "the next button still moves on");
});

test("shuffle keeps the playing song and every other song, and can be undone", () => {
  const mixed = run(start(1), { type: "shuffle" });
  assert.equal(now(mixed), "b");
  assert.deepEqual(mixed.songs.map((s) => s.id).sort(), ["a", "b", "c", "d"]);
  assert.equal(mixed.turn, start(1).turn, "the song does not restart");
  const back = run(mixed, { type: "shuffle" });
  assert.deepEqual(back.songs, songs);
  assert.equal(now(back), "b");
});

test("a video that cannot play is dropped and the list keeps going", () => {
  const queue = run(start(1), { type: "ended", failed: true });
  assert.equal(now(queue), "c");
  assert.equal(queue.songs.length, 3);
  const last = run(start(3), { type: "ended", failed: true });
  assert.equal(last.active, false);
  let all = run(start(0), { type: "repeat" });
  for (let i = 0; i < 4; i++) all = run(all, { type: "ended", failed: true });
  assert.equal(now(all), undefined, "a list of broken videos ends instead of looping");
});

test("removing and adding songs keeps the right one playing", () => {
  assert.equal(now(run(start(2), { type: "remove", index: 0 })), "c");
  assert.equal(now(run(start(2), { type: "remove", index: 3 })), "c");
  assert.equal(now(run(start(2), { type: "remove", index: 2 })), "d");
  const extra = { id: "e", title: "e", artist: "" };
  assert.equal(run(start(0), { type: "add", song: extra }).songs.length, 5);
  assert.equal(run(start(0), { type: "add", song: songs[1] }).songs.length, 4);
  assert.equal(run(emptyQueue, { type: "add", song: extra }).active, true);
});
