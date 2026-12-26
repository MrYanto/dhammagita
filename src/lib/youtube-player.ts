/** The parts of YouTube's IFrame Player API this site uses. */
export type YouTubePlayer = {
  loadVideoById(id: string): void;
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  getCurrentTime(): number;
  destroy(): void;
};
type Options = {
  host: string;
  width: string;
  height: string;
  videoId: string;
  playerVars: Record<string, string | number>;
  events: {
    onReady(): void;
    onStateChange(event: { data: number }): void;
    onError(): void;
  };
};
type Api = { Player: new (target: HTMLElement, options: Options) => YouTubePlayer };

declare global {
  interface Window {
    YT?: Api;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export const PlayerState = { ended: 0, playing: 1, paused: 2 } as const;

let loading: Promise<Api> | undefined;

/** Loads YouTube's script once, and only when someone first plays a song. */
export function loadYouTube(): Promise<Api> {
  loading ??= new Promise<Api>((resolve, reject) => {
    window.onYouTubeIframeAPIReady = () => resolve(window.YT!);
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = () => {
      loading = undefined;
      script.remove();
      reject(new Error("YouTube could not be loaded"));
    };
    document.head.append(script);
  });
  return loading;
}
