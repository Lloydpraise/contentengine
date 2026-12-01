import seed from "../data/ideas.json";

// Layer 1: the 150 researched ideas ship with the app.
// Layer 2: replace loadIdeas() with a Supabase query (same shape) and nothing else changes.

/**
 * @typedef {Object} Idea
 * @property {string} id         "video-12" / "image-4"
 * @property {"video"|"image"} kind
 * @property {number} n          its number in the research sheet
 * @property {string} theme      one of THEMES keys
 * @property {string} category   the finer label from the research
 * @property {string} idea       our version, written for LBS
 * @property {string} why        why it works, through a client's eyes
 * @property {string} original   what the original post shows
 * @property {string} page       Instagram handle of the original
 * @property {string} url        link to the original post
 * @property {string} shortcode  Instagram post code, used for the embed
 * @property {string} format     Reel, Carousel, Quote graphic…
 * @property {number|null} likes
 * @property {number|null} comments
 * @property {number|null} shares
 * @property {"Easy"|"Medium"|"Hard"} ease
 * @property {string} brand      Salon / Academy / Lashtribe (can be combined)
 * @property {string} funnel     Awareness, Consideration, Trust, Engagement, Retention, Conversion
 */

/** @returns {Promise<Idea[]>} */
export async function loadIdeas() {
  return seed;
}

/** The short brief the team pastes into WhatsApp before a shoot. */
export function briefFor(idea, status, note) {
  const lines = [
    `*${idea.kind === "video" ? "🎬 Video" : "🖼️ Image"} idea #${idea.n}* · ${idea.category}`,
    "",
    `*Our idea:* ${idea.idea}`,
    `*Why it works:* ${idea.why}`,
    `*Original:* ${idea.original}`,
    `*Ease:* ${idea.ease} · *Funnel:* ${idea.funnel} · *For:* ${idea.brand}`,
    `*Status:* ${status}`,
  ];
  if (note) lines.push(`*Notes:* ${note}`);
  lines.push("", `Reference: ${idea.url}`);
  return lines.join("\n");
}
