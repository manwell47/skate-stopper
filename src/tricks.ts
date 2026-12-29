const ALIASES = [
  ["treflip", "360flip", "3flip", "tre"],
  ["laserflip", "360heelflip", "360heel"],
  ["rickflip", "fakiefsbigspinheelflip"],
  ["hardflip", "fsshuvitkickflip", "fspopshuvitkickflip"],
  ["inwardheelflip", "inwardheel", "bsshuvitheelflip", "bspopshuvitheelflip"],
  ["varialkickflip", "varialflip", "shuvitkickflip", "popshuvitkickflip"],
  ["varialheelflip", "varialheel", "fsshuvitheelflip", "fspopshuvitheelflip"],
  ["caballerial", "fullcab", "fakiefs360", "fakie360", "fakiefs360ollie", "fakie360ollie"],
  ["halfcab", "fakiefs180", "fakie180", "fakiefs180ollie", "fakie180ollie"],
  ["bigspin", "360shuvit180", "360popshuvit180"],
  ["biggerspin", "540shuvit180", "540popshuvit180"]
];

// Words that describe a trick, plus "out" and "mid": people write them before or after it ("BS Kickflip", "Kickflip BS")
const MODIFIERS = new Set([
  "fs", "bs", "switch", "sw", "nollie", "fakie", "normal", "regular", "late", "shifty",
  "180", "360", "540", "720", "half", "cab", "caballerial", "bigspin", "biggerspin", "out", "mid"
]);

const standardize = (trick: string) => trick.toLowerCase().replace(/frontside/g, "fs").replace(/backside/g, "bs");
const compact = (trick: string) => standardize(trick).replace(/[^a-z0-9]/g, "");

// "Kickflip to Crooked" and "Crooked to Kickflip" are different tricks: what matters is which one goes first
const describe = (trick: string) =>
  standardize(trick)
    .replace(/[^a-z0-9\s]/g, "")
    .trim()
    .split(/\s+to\s+/)
    .map(part => {
      const words = part.split(/\s+/);
      const modifiers = words.filter(word => MODIFIERS.has(word)).sort();
      const tricks = words.filter(word => !MODIFIERS.has(word));
      return `${modifiers.join(" ")}|${tricks.join(" ")}`;
    })
    .join(" to ");

export function isSameTrick(input: string | undefined, target: string | undefined): boolean {
  if (!input || !target) return false;

  const compactInput = compact(input);
  const compactTarget = compact(target);
  if (compactInput === compactTarget) return true;
  if (ALIASES.some(group => group.includes(compactInput) && group.includes(compactTarget))) return true;

  return describe(input) === describe(target);
}
