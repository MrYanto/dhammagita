const API = "https://www.googleapis.com/youtube/v3/";
export const DAY_SECONDS = 86_400;
const MAX_PAGES = 12; // 600 videos per playlist

export type Video = {
  id: string;
  title: string;
  channelId: string;
  channelTitle: string;
  publishedAt: string;
  durationSeconds: number;
  views: number;
  categoryId: string;
  playable: boolean;
  /** The uploader says the song was made with AI. */
  ai?: boolean;
};

type Page<T> = { items?: T[]; nextPageToken?: string };

/** Each response is cached for a day, so the free quota is spent about once daily. */
async function call<T>(path: string, query: Record<string, string>): Promise<Page<T>> {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) throw new Error("YOUTUBE_API_KEY is not set");
  const response = await fetch(`${API}${path}?${new URLSearchParams(query)}`, {
    headers: { "X-Goog-Api-Key": key },
    next: { revalidate: DAY_SECONDS },
  });
  // A deleted channel must not stop the rest of the library from refreshing.
  if (response.status === 404) return {};
  if (!response.ok) throw new Error(`YouTube ${path} failed with ${response.status}`);
  return response.json();
}

/** Runs tasks a few at a time instead of opening a hundred connections at once. */
export async function mapLimit<T, R>(items: T[], limit: number, run: (item: T) => Promise<R>) {
  const results = new Array<R>(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await run(items[index]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

/** Every upload of a channel is also in a playlist whose id starts with UU instead of UC. */
export const uploadsPlaylist = (channelId: string) => channelId.replace(/^UC/, "UU");

export async function getPlaylistIds(playlistId: string): Promise<string[]> {
  const ids: string[] = [];
  let pageToken = "";
  for (let page = 0; page < MAX_PAGES; page++) {
    const result = await call<{ contentDetails: { videoId: string } }>("playlistItems", {
      part: "contentDetails",
      playlistId,
      maxResults: "50",
      fields: "nextPageToken,items/contentDetails/videoId",
      ...(pageToken && { pageToken }),
    });
    ids.push(...(result.items ?? []).map((item) => item.contentDetails.videoId));
    if (!result.nextPageToken) break;
    pageToken = result.nextPageToken;
  }
  return ids;
}

/** Search has its own small quota (100 calls a day), so callers keep the list short. */
export async function searchIds(query: string): Promise<string[]> {
  const result = await call<{ id: { videoId?: string } }>("search", {
    part: "snippet",
    type: "video",
    q: query,
    maxResults: "50",
    regionCode: "ID",
    relevanceLanguage: "id",
    videoCategoryId: "10",
    videoEmbeddable: "true",
    fields: "items/id/videoId",
  });
  return (result.items ?? []).flatMap((item) => item.id.videoId ?? []);
}

type RawVideo = {
  id: string;
  snippet: {
    title: string;
    description?: string;
    channelId: string;
    channelTitle: string;
    publishedAt: string;
    categoryId: string;
    liveBroadcastContent: string;
  };
  contentDetails: {
    duration?: string;
    regionRestriction?: { allowed?: string[]; blocked?: string[] };
  };
  statistics: { viewCount?: string };
  status: { embeddable: boolean; privacyStatus: string };
};

/** Capitals only: "ai" is also the Mandarin word for love in many titles. */
const AI_MADE = /\bA\.?I\b|#ai\w*|\b[Ss]uno\b|[Kk]ecerdasan [Bb]uatan|[Aa]rtificial [Ii]ntelligence/;

export function parseDuration(iso = "") {
  const match = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso);
  if (!match) return 0;
  const [days, hours, minutes, seconds] = match.slice(1).map((part) => Number(part ?? 0));
  return ((days * 24 + hours) * 60 + minutes) * 60 + seconds;
}

function isPlayable({ snippet, contentDetails, status }: RawVideo) {
  const region = contentDetails.regionRestriction;
  return (
    status.embeddable &&
    status.privacyStatus === "public" &&
    snippet.liveBroadcastContent === "none" &&
    !region?.blocked?.includes("ID") &&
    (!region?.allowed || region.allowed.includes("ID"))
  );
}

export async function getVideos(ids: string[]): Promise<Video[]> {
  const chunks: string[][] = [];
  for (let i = 0; i < ids.length; i += 50) chunks.push(ids.slice(i, i + 50));
  const pages = await mapLimit(chunks, 8, (chunk) =>
    call<RawVideo>("videos", {
      part: "snippet,contentDetails,statistics,status",
      id: chunk.join(","),
      maxResults: "50",
      fields:
        "items(id,snippet(title,description,channelId,channelTitle,publishedAt,categoryId,liveBroadcastContent)," +
        "contentDetails(duration,regionRestriction),statistics/viewCount,status(embeddable,privacyStatus))",
    }),
  );
  return pages.flatMap((page) =>
    (page.items ?? []).map((item) => ({
      id: item.id,
      title: item.snippet.title,
      channelId: item.snippet.channelId,
      channelTitle: item.snippet.channelTitle,
      publishedAt: item.snippet.publishedAt,
      durationSeconds: parseDuration(item.contentDetails.duration),
      views: Number(item.statistics.viewCount ?? 0),
      categoryId: item.snippet.categoryId,
      playable: isPlayable(item),
      ...(AI_MADE.test(`${item.snippet.title}\n${item.snippet.description}`) && { ai: true }),
    })),
  );
}
