const VIDEO_ID = /^[\w-]{11}$/;
const PATHS_WITH_ID = ["embed", "v", "e", "shorts", "live"];

export const isYouTubeId = (value: unknown): value is string =>
  typeof value === "string" && VIDEO_ID.test(value);

/** Returns the video ID of a YouTube link, or null if it isn't one. */
export function extractYouTubeID(link: string): string | null {
  const text = link.trim();
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^(www|m|music)\./, "");
  const [first, second] = url.pathname.split("/").filter(Boolean);
  let id: string | null | undefined;
  if (host === "youtu.be") {
    id = first;
  } else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    id = PATHS_WITH_ID.includes(first) ? second : url.searchParams.get("v");
  }
  return isYouTubeId(id) ? id : null;
}
