import type { CardSong } from "./rows.ts";

export type Repeat = "off" | "all" | "one";
export type Queue = {
  songs: CardSong[];
  /** The order before shuffling, so turning shuffle off puts it back. */
  original: CardSong[];
  index: number;
  shuffle: boolean;
  repeat: Repeat;
  /** Goes up every time a song has to start from the beginning, even the same song again. */
  turn: number;
  /** False once the last song has ended. */
  active: boolean;
};

export type QueueAction =
  | { type: "play"; songs: CardSong[]; index: number }
  | { type: "add"; song: CardSong }
  | { type: "jump"; index: number }
  | { type: "remove"; index: number }
  | { type: "next" | "previous" | "shuffle" | "repeat" | "close" }
  /** `failed` is a video YouTube refuses to play: it is dropped so the list keeps going. */
  | { type: "ended"; failed?: boolean };

export const emptyQueue: Queue = {
  songs: [], original: [], index: 0, shuffle: false, repeat: "off", turn: 0, active: false,
};

export const currentSong = (queue: Queue): CardSong | undefined => queue.songs[queue.index];

function shuffled<T>(items: T[], random: () => number) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function shuffleAround(songs: CardSong[], index: number, random: () => number) {
  return [songs[index], ...shuffled(songs.filter((_, i) => i !== index), random)];
}

const goTo = (queue: Queue, index: number): Queue => ({ ...queue, index, turn: queue.turn + 1, active: true });

function remove(queue: Queue, index: number): Queue {
  const gone = queue.songs[index];
  if (!gone) return queue;
  const songs = queue.songs.filter((song) => song !== gone);
  const original = queue.original.filter((song) => song.id !== gone.id);
  if (songs.length === 0) return { ...emptyQueue, repeat: queue.repeat, shuffle: queue.shuffle, turn: queue.turn };
  if (index < queue.index) return { ...queue, songs, original, index: queue.index - 1 };
  if (index > queue.index) return { ...queue, songs, original };
  // The playing song was removed: the one after it takes its place.
  if (index < songs.length) return goTo({ ...queue, songs, original }, index);
  if (queue.repeat === "all") return goTo({ ...queue, songs, original }, 0);
  return { ...queue, songs, original, index: songs.length - 1, active: false };
}

export function queueReducer(queue: Queue, action: QueueAction, random = Math.random): Queue {
  switch (action.type) {
    case "play": {
      const original = [...new Map(action.songs.map((song) => [song.id, song])).values()];
      const index = Math.max(0, original.findIndex((song) => song.id === action.songs[action.index]?.id));
      if (original.length === 0) return queue;
      const songs = queue.shuffle ? shuffleAround(original, index, random) : original;
      return goTo({ ...queue, songs, original }, queue.shuffle ? 0 : index);
    }
    case "add":
      if (queue.songs.some((song) => song.id === action.song.id)) return queue;
      if (queue.songs.length === 0) return goTo({ ...queue, songs: [action.song], original: [action.song] }, 0);
      return { ...queue, songs: [...queue.songs, action.song], original: [...queue.original, action.song] };
    case "jump":
      return queue.songs[action.index] ? goTo(queue, action.index) : queue;
    case "remove":
      return remove(queue, action.index);
    case "next":
      return queue.songs.length === 0 ? queue : goTo(queue, (queue.index + 1) % queue.songs.length);
    case "previous":
      return queue.songs.length === 0 ? queue : goTo(queue, Math.max(0, queue.index - 1));
    case "ended":
      if (action.failed) return remove(queue, queue.index);
      if (queue.repeat === "one") return goTo(queue, queue.index);
      if (queue.index + 1 < queue.songs.length) return goTo(queue, queue.index + 1);
      return queue.repeat === "all" ? goTo(queue, 0) : { ...queue, active: false };
    case "shuffle": {
      const shuffle = !queue.shuffle;
      const current = currentSong(queue);
      if (!current) return { ...queue, shuffle };
      return shuffle
        ? { ...queue, shuffle, songs: shuffleAround(queue.songs, queue.index, random), index: 0 }
        : { ...queue, shuffle, songs: queue.original, index: queue.original.findIndex((song) => song.id === current.id) };
    }
    case "repeat":
      return { ...queue, repeat: ({ off: "all", all: "one", one: "off" } as const)[queue.repeat] };
    case "close":
      return { ...emptyQueue, repeat: queue.repeat, shuffle: queue.shuffle, turn: queue.turn };
  }
}
