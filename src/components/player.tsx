"use client";

import {
  createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode,
} from "react";
import { PlayerBar } from "@/components/player-bar";
import { currentSong, emptyQueue, queueReducer, type Queue, type QueueAction } from "@/lib/queue";
import type { CardSong } from "@/lib/rows";
import { cn } from "@/lib/utils";
import { loadYouTube, PlayerState, type YouTubePlayer } from "@/lib/youtube-player";

type Actions = {
  play: (songs: CardSong[], index?: number) => void;
  dispatch: (action: QueueAction) => void;
  toggle: () => void;
  previous: () => void;
  /** The song page hands over the space where the large video goes. */
  setStage: (element: HTMLElement | null) => void;
};
type Status = { queue: Queue; song?: CardSong; playing: boolean };

const ActionsContext = createContext<Actions | null>(null);
const StatusContext = createContext<Status>({ queue: emptyQueue, playing: false });

export function usePlayer() {
  const actions = useContext(ActionsContext);
  if (!actions) throw new Error("usePlayer needs PlayerProvider");
  return actions;
}
export const usePlayerStatus = () => useContext(StatusContext);

export function PlayerProvider({ children }: { children: ReactNode }) {
  const [queue, dispatch] = useReducer((state: Queue, action: QueueAction) => queueReducer(state, action), emptyQueue);
  const [playing, setPlaying] = useState(false);
  const [notice, setNotice] = useState("");
  const [space, setSpace] = useState<HTMLElement | null>(null);
  const [inView, setInView] = useState(true);
  const [queueOpen, setQueueOpen] = useState(false);
  const player = useRef<YouTubePlayer | null>(null);
  const isPlaying = useRef(false);
  const failures = useRef(0);
  const song = currentSong(queue);
  // Scrolled out of sight or under the open queue, the video goes back to the mini player,
  // so it is always visible and never covered.
  const stage = inView && !queueOpen ? space : null;

  useEffect(() => {
    if (!space) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.intersectionRatio >= 0.5), {
      threshold: 0.5,
      rootMargin: "-64px 0px 0px 0px",
    });
    observer.observe(space);
    return () => {
      observer.disconnect();
      setInView(true);
    };
  }, [space]);

  const updatePlaying = useCallback((value: boolean) => {
    isPlaying.current = value;
    setPlaying(value);
  }, []);

  const actions = useMemo<Actions>(
    () => ({
      play: (songs, index = 0) => {
        failures.current = 0;
        setNotice("");
        dispatch({ type: "play", songs, index });
      },
      dispatch,
      toggle: () => (isPlaying.current ? player.current?.pauseVideo() : player.current?.playVideo()),
      previous: () => {
        // Like most players: well into a song, "previous" goes back to its beginning.
        if ((player.current?.getCurrentTime() ?? 0) > 5) player.current?.seekTo(0, true);
        else dispatch({ type: "previous" });
      },
      setStage: setSpace,
    }),
    [],
  );

  const status = useMemo(() => ({ queue, song, playing }), [queue, song, playing]);

  const handleFailure = (failed: CardSong) => {
    failures.current += 1;
    if (failures.current >= 3) {
      setNotice("YouTube sedang tidak bisa memutar video. Coba lagi nanti.");
      dispatch({ type: "close" });
      return;
    }
    setNotice(`“${failed.title}” tidak bisa diputar, jadi dilewati.`);
    dispatch({ type: "ended", failed: true });
  };

  return (
    <ActionsContext value={actions}>
      <StatusContext value={status}>
        {children}
        {song && (
          <>
            <div aria-hidden className={stage ? "h-32 sm:h-20" : "h-[200px] sm:h-80"} />
            <PlayerBar docked={!stage} open={queueOpen} onOpenChange={setQueueOpen} />
            <Video
              song={song}
              turn={queue.turn}
              stage={stage}
              player={player}
              onPlaying={(value) => {
                if (value) failures.current = 0;
                updatePlaying(value);
              }}
              onEnded={() => {
                updatePlaying(false);
                dispatch({ type: "ended" });
              }}
              onFailed={handleFailure}
              onUnavailable={() => {
                setNotice("YouTube gagal dimuat. Periksa koneksi internet, lalu putar lagi.");
                dispatch({ type: "close" });
              }}
            />
          </>
        )}
        <Notice text={notice} onDone={() => setNotice("")} raised={song !== undefined} />
      </StatusContext>
    </ActionsContext>
  );
}

type VideoProps = {
  song: CardSong;
  turn: number;
  stage: HTMLElement | null;
  player: { current: YouTubePlayer | null };
  onPlaying: (playing: boolean) => void;
  onEnded: () => void;
  onFailed: (song: CardSong) => void;
  onUnavailable: () => void;
};

/**
 * One YouTube player that lives as long as something is in the queue, so the song keeps
 * going between pages. It is never moved in the document (that would restart the video):
 * it is docked at the bottom, or laid exactly over the space the song page reserves.
 */
function Video(props: VideoProps) {
  const { song, turn, stage, player } = props;
  const host = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  const loadedTurn = useRef(-1);
  const [box, setBox] = useState({ top: 0, left: 0, width: 0, height: 0 });

  useEffect(() => {
    latest.current = props;
  });

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let cancelled = false;
    let created: YouTubePlayer | undefined;
    const target = document.createElement("div");
    element.append(target);

    loadYouTube()
      .then((YT) => {
        if (cancelled) return;
        const first = latest.current;
        created = new YT.Player(target, {
          host: "https://www.youtube-nocookie.com",
          width: "100%",
          height: "100%",
          videoId: first.song.id,
          playerVars: { autoplay: 1, playsinline: 1, rel: 0, hl: "id" },
          events: {
            onReady: () => {
              if (cancelled || !created) return;
              player.current = created;
              const now = latest.current;
              loadedTurn.current = now.turn;
              if (now.song.id === first.song.id) created.playVideo();
              else created.loadVideoById(now.song.id);
            },
            onStateChange: ({ data }) => {
              if (cancelled) return;
              if (data === PlayerState.playing) latest.current.onPlaying(true);
              if (data === PlayerState.paused) latest.current.onPlaying(false);
              if (data === PlayerState.ended) latest.current.onEnded();
            },
            onError: () => {
              if (!cancelled) latest.current.onFailed(latest.current.song);
            },
          },
        });
      })
      .catch(() => {
        if (!cancelled) latest.current.onUnavailable();
      });

    return () => {
      cancelled = true;
      latest.current.onPlaying(false);
      player.current = null;
      loadedTurn.current = -1;
      created?.destroy();
      element.replaceChildren();
    };
  }, [player]);

  useEffect(() => {
    if (!player.current || loadedTurn.current === turn) return;
    loadedTurn.current = turn;
    player.current.loadVideoById(song.id);
  }, [turn, song.id, player]);

  useEffect(() => {
    if (!stage) return;
    const measure = () => {
      const { top, left, width, height } = stage.getBoundingClientRect();
      setBox({ top: top + window.scrollY, left: left + window.scrollX, width, height });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    observer.observe(document.body);
    return () => observer.disconnect();
  }, [stage]);

  return (
    <div
      ref={host}
      style={stage ? box : undefined}
      className={cn(
        "overflow-hidden bg-black [&>iframe]:block [&>iframe]:size-full",
        stage
          ? "absolute z-10 sm:rounded-xl"
          : "fixed bottom-0 left-0 z-30 h-[200px] w-[200px] sm:bottom-24 sm:left-4 sm:w-[356px] sm:rounded-lg sm:ring-1 sm:ring-border",
      )}
    />
  );
}

function Notice({ text, onDone, raised }: { text: string; onDone: () => void; raised: boolean }) {
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });
  useEffect(() => {
    if (!text) return;
    const timer = setTimeout(() => done.current(), 7000);
    return () => clearTimeout(timer);
  }, [text]);
  return (
    <div role="status" className={cn("pointer-events-none fixed inset-x-4 z-40 flex justify-center", raised ? "bottom-[216px] sm:bottom-24" : "bottom-6")}>
      {text && <p className="rounded-lg border bg-popover px-4 py-3 text-sm shadow-lg">{text}</p>}
    </div>
  );
}
