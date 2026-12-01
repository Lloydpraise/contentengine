// The visual personality, borrowed from the Lashtribe Africa community:
// flat jewel tones in the rose / berry / plum family, monogram story faces, initials avatars.

/** The idea themes. Each one is a story bubble and gives its posts their colour. */
export const THEMES = [
  { key: "transform", label: "Glow-ups", mono: "GLOW", colour: "#6b2440", blurb: "Reveals, before & afters, client reactions" },
  { key: "relatable", label: "Relatable", mono: "LOL", colour: "#8c3a57", blurb: "Skits and moments every client knows" },
  { key: "gonewrong", label: "Gone wrong", mono: "OOPS", colour: "#4f2a45", blurb: "Bad sets, rescues, myths and removals" },
  { key: "education", label: "Teach", mono: "EDU", colour: "#7a4a5e", blurb: "Aftercare, styles, prep, policies" },
  { key: "memes", label: "Memes & quotes", mono: "MEME", colour: "#3d2230", blurb: "One-line posts that get shared" },
  { key: "holiday", label: "December", mono: "DEC", colour: "#a35470", blurb: "Festive looks and booking urgency" },
  { key: "local", label: "Nairobi & EA", mono: "254", colour: "#5a2e36", blurb: "What's working close to home" },
  { key: "academy", label: "Academy", mono: "PRO", colour: "#6b2440", blurb: "Technique and business for techs" },
  { key: "satisfying", label: "Satisfying", mono: "ASMR", colour: "#8c3a57", blurb: "Close-ups, calm, ASMR" },
  { key: "brows", label: "Brows & lifts", mono: "BROW", colour: "#4f2a45", blurb: "Lamination, lifts, brow work" },
  { key: "lashtribe", label: "Lashtribe", mono: "LT", colour: "#7a4a5e", blurb: "Product, trays, unboxing" },
  { key: "ai", label: "AI-made", mono: "AI", colour: "#5a2e36", blurb: "Animated and AI-generated formats" },
];

const THEME_BY_KEY = Object.fromEntries(THEMES.map((t) => [t.key, t]));
export const themeFor = (key) => THEME_BY_KEY[key] || THEMES[0];

/** Pipeline statuses. Videos get Scripted/Shot, images get Designed. */
export const STATUSES = ["Idea", "Scripted", "Shot", "Designed", "Posted", "Skip"];
export const statusesFor = (kind) =>
  kind === "video" ? ["Idea", "Scripted", "Shot", "Posted", "Skip"] : ["Idea", "Designed", "Posted", "Skip"];

const AVATAR_COLOURS = ["#6b2440", "#8c3a57", "#4f2a45", "#7a4a5e", "#5a2e36", "#a35470"];

function hash(text) {
  let h = 0;
  for (let i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return h;
}

/** A stable colourful avatar for an Instagram handle (we never copy their profile photos). */
export function avatarFor(handle) {
  const text = String(handle || "ce").replace(/^@/, "");
  const parts = text.split(/[._\-\d]+/).filter(Boolean);
  const initials = (parts.length > 1 ? parts[0][0] + parts[1][0] : text.slice(0, 2)).toUpperCase();
  return { initials, style: { background: AVATAR_COLOURS[hash(text) % AVATAR_COLOURS.length] } };
}

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
/** 1300000 -> "1.3M"; null stays a dash (the number wasn't public). */
export const short = (n) => (n == null ? "–" : compact.format(Math.max(0, Number(n) || 0)));

/** Stable shuffle seed so "Shuffle" doesn't reorder on every render. */
export const seededOrder = (id, seed) => hash(`${id}:${seed}`);
