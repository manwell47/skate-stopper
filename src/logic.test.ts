import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { loadLines, loadRanking, parseImportedLines, saveLines, withoutDuplicates } from "./storage";
import { isSameTrick } from "./tricks";
import { LineData } from "./types";
import { extractYouTubeID } from "./youtube";

const store = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  value: {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value)
  }
});
beforeEach(() => store.clear());

const LINES = "skate_stopper_lines_v4";
const line = (videoId: string, clipStartTime = 1): LineData => ({
  videoId, clipStartTime, clipEndTime: 5, skater: "s", videoPart: "p", lineName: "l", title: "t", videoType: "Single", trickCount: 1,
  markers: [{ id: "1", pauseTime: 2, correctTrick: "Ollie", falseTricks: ["a", "b", "c"], isCustomText: false }]
});
const PROD = line("_QEykN3Uj3o", 1.0011750019073486);
const PJ = line("6XzLF39Q55I", 82.05230200190735);
const ids = (lines: LineData[]) => lines.map(l => l.videoId);

test("the order of the tricks matters", () => {
  assert.equal(isSameTrick("Kickflip to Crooked", "Crooked to Kickflip"), false);
  assert.equal(isSameTrick("Fakie Kickflip to 5-0", "Fakie 5-0 to Kickflip"), false);
  assert.equal(isSameTrick("BS Kickflip to Crooked", "Kickflip to BS Crooked"), false);
  assert.equal(isSameTrick("Crooked out Kickflip", "Kickflip out Crooked"), false);
});

test("equivalent ways of writing a trick still count", () => {
  for (const [a, b] of [
    ["kickflip bs", "BS Kickflip"], ["Backside Kickflip", "BS Kickflip"], ["360 flip", "Tre Flip"], ["5-0 kickflip out", "5-0 out Kickflip"],
    ["shove it", "Shove-it"], ["kickflip  TO bs crooked", "Kickflip to Crooked BS"], ["Kickflip Half Cab", "Half Cab Kickflip"]
  ]) assert.equal(isSameTrick(a, b), true, `${a} = ${b}`);
  assert.equal(isSameTrick("", "Ollie"), false);
  assert.equal(isSameTrick("Heelflip", "Kickflip"), false);
});

test("YouTube links", () => {
  const id = "6XzLF39Q55I";
  for (const link of [
    `https://www.youtube.com/watch?v=${id}`, `https://youtube.com/watch?app=desktop&v=${id}&t=3s`, `youtu.be/${id}?si=abc`, `https://m.youtube.com/watch?v=${id}`,
    `https://www.youtube.com/shorts/${id}`, `https://www.youtube.com/live/${id}?feature=share`, `https://www.youtube.com/embed/${id}`, ` https://music.youtube.com/watch?v=${id} `
  ]) assert.equal(extractYouTubeID(link), id, link);
  for (const link of ["", "hola", "hello-world", "https://vimeo.com/12345678901", `https://evil.com/watch?v=${id}`, "https://youtube.com/watch?v=short", "https://youtube.com/@NBNumeric"])
    assert.equal(extractYouTubeID(link), null, link);
});

test("new starters reach existing players, deleted ones stay deleted", () => {
  const extra = line("aaaaaaaaaaa");
  assert.deepEqual(ids(loadLines([PROD, PJ])), ids([PROD, PJ]), "first visit");

  store.set(LINES, JSON.stringify([PJ])); // Stash from before starters were tracked, with one deleted
  assert.deepEqual(ids(loadLines([PROD, PJ])), ids([PJ]));
  assert.deepEqual(ids(loadLines([PROD, PJ, extra])), ids([extra, PJ]));

  saveLines([PJ], [PROD, PJ, extra]); // The player deletes the new one too
  assert.deepEqual(ids(loadLines([PROD, PJ, extra])), ids([PJ]));
});

test("damaged data doesn't break the stash, and is backed up", () => {
  store.set(LINES, "{broken");
  assert.deepEqual(ids(loadLines([PROD])), ids([PROD]));
  assert.equal(store.get(`${LINES}_backup`), "{broken");

  store.set(LINES, JSON.stringify([PJ, { videoId: "bbbbbbbbbbb" }, null, { ...PROD, skater: undefined, clipEndTime: null }]));
  const lines = loadLines([]);
  assert.deepEqual(ids(lines), ids([PJ, PROD]));
  assert.equal(lines[1].clipEndTime, 5);

  store.set("r", '[{"name":"A","score":5},{"name":3},null,{"name":"B","score":"x"}]');
  assert.deepEqual(loadRanking("r"), [{ name: "A", score: 5 }]);
  for (const bad of ["{broken", "{}", "null", "5"]) {
    store.set("r", bad);
    assert.deepEqual(loadRanking("r"), []);
  }
});

test("a valid stash is loaded unchanged", () => {
  store.set(LINES, JSON.stringify([PJ, PROD]));
  assert.deepEqual(loadLines([]), [PJ, PROD]);
  assert.equal(store.has(`${LINES}_backup`), false);
});

test("the old starter name is fixed in saved stashes", () => {
  store.set(LINES, JSON.stringify([{ ...PJ, skater: "yuto puto horigome", title: "yuto puto horigome - Southerly - 3 piece" }]));
  const [saved] = loadLines([]);
  assert.equal(saved.skater, "Yuto Horigome");
  assert.equal(saved.title, "Yuto Horigome - Southerly - 3 piece");
});

test("import keeps playable clips only", () => {
  const { lines, skipped } = parseImportedLines([PJ, PJ, { videoId: "hola", markers: PJ.markers }, { videoId: "ccccccccccc", markers: [] }]);
  assert.equal(skipped, 2);
  assert.deepEqual(ids(withoutDuplicates(lines, [])), ids([PJ]));
  assert.equal(parseImportedLines(PJ).lines.length, 1);
  assert.equal(parseImportedLines("x").lines.length, 0);
});
