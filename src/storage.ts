import { LineData, TrickMarker } from "./types";
import { isYouTubeId } from "./youtube";

const LINES_KEY = "skate_stopper_lines_v4";
const LINES_BACKUP_KEY = `${LINES_KEY}_backup`;
const SEEN_STARTERS_KEY = "skate_stopper_seen_starters";
export const GLOBAL_RANKING_KEY = "skate_stopper_global_ranking";

// Every stash saved before starter clips were tracked already received these. Don't add new clips here.
const ORIGINAL_STARTERS = [
  "_QEykN3Uj3o_1.0011750019073486",
  "fJhqj5fo35Y_46.71387408964538",
  "CztI5CLgb7k_35.36857609536742",
  "6XzLF39Q55I_82.05230200190735"
];

export interface RankingEntry {
  name: string;
  score: number;
}

const lineKey = (line: LineData) => `${line.videoId}_${line.clipStartTime}`;
export const rankingKey = (line: LineData) => `skate_stopper_ranking_${lineKey(line)}`;

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;
const isNumber = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const toText = (value: unknown) => (typeof value === "string" ? value : "");

// A starter clip shipped with this name, so existing stashes and shared codes still carry it
const fixName = (text: string) => text.replace("yuto puto horigome", "Yuto Horigome");

const readJson = (key: string): unknown => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
};

const write = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch (e) {
    console.error("Couldn't save", key, e); // Storage full or blocked: keep playing without saving
  }
};

const cleanMarker = (raw: unknown, index: number): TrickMarker | null => {
  if (!isObject(raw) || !isNumber(raw.pauseTime) || !toText(raw.correctTrick).trim()) return null;
  return {
    id: toText(raw.id) || `marker-${index}`,
    pauseTime: raw.pauseTime,
    correctTrick: toText(raw.correctTrick),
    falseTricks: Array.isArray(raw.falseTricks) ? raw.falseTricks.filter(t => typeof t === "string" && t) : [],
    isCustomText: raw.isCustomText === true
  };
};

/** Fills in what can be repaired. Returns null when the clip can't be played: no video or no tricks. */
const cleanLine = (raw: unknown): LineData | null => {
  if (!isObject(raw) || !toText(raw.videoId) || !Array.isArray(raw.markers)) return null;
  const markers = raw.markers.map(cleanMarker).filter(m => m !== null);
  if (markers.length === 0) return null;

  const skater = fixName(toText(raw.skater)) || "UNKNOWN";
  const videoPart = toText(raw.videoPart);
  const lineName = toText(raw.lineName);
  return {
    videoId: toText(raw.videoId),
    skater,
    videoPart,
    lineName,
    title: fixName(toText(raw.title)) || [skater, videoPart, lineName].filter(Boolean).join(" - "),
    videoType: raw.videoType === "Single" || raw.videoType === "Ronda" ? raw.videoType : markers.length > 1 ? "Ronda" : "Single",
    trickCount: Math.max(isNumber(raw.trickCount) ? raw.trickCount : 0, markers.length),
    clipStartTime: isNumber(raw.clipStartTime) ? raw.clipStartTime : 0,
    clipEndTime: isNumber(raw.clipEndTime) ? raw.clipEndTime : markers[markers.length - 1].pauseTime + 3,
    markers
  };
};

/** Clips from a pasted code, without the ones that can't be played. */
export const parseImportedLines = (raw: unknown): { lines: LineData[]; skipped: number } => {
  const items = Array.isArray(raw) ? raw : [raw];
  const lines = items.map(cleanLine).filter(line => line !== null && isYouTubeId(line.videoId)) as LineData[];
  return { lines, skipped: items.length - lines.length };
};

export const withoutDuplicates = (imported: LineData[], existing: LineData[]) => {
  const seen = new Set(existing.map(lineKey));
  return imported.filter(line => {
    const key = lineKey(line);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

/** The player's stash plus any starter clip added since their last visit. Deleted starters don't come back. */
export const loadLines = (starters: LineData[]): LineData[] => {
  let text: string | null = null;
  try {
    text = localStorage.getItem(LINES_KEY);
  } catch {
    // Storage blocked
  }
  if (!text) return starters;

  const raw = readJson(LINES_KEY);
  const items = Array.isArray(raw) ? raw : [];
  const saved = items.map(cleanLine).filter(line => line !== null);
  if (!Array.isArray(raw) || saved.length < items.length) write(LINES_BACKUP_KEY, text);
  if (saved.length === 0) return starters;

  const seen = readJson(SEEN_STARTERS_KEY);
  const seenKeys = Array.isArray(seen) ? seen : ORIGINAL_STARTERS;
  const newStarters = starters.filter(line => !seenKeys.includes(lineKey(line)));
  return [...withoutDuplicates(newStarters, saved), ...saved];
};

export const saveLines = (lines: LineData[], starters: LineData[]) => {
  write(LINES_KEY, JSON.stringify(lines));
  write(SEEN_STARTERS_KEY, JSON.stringify(starters.map(lineKey)));
};

export const loadRanking = (key: string): RankingEntry[] => {
  const raw = readJson(key);
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(entry => isObject(entry) && typeof entry.name === "string" && isNumber(entry.score))
    .map(({ name, score }) => ({ name, score }));
};

export const saveRanking = (key: string, ranking: RankingEntry[]) => write(key, JSON.stringify(ranking));
