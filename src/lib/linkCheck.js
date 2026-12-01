// Asks Meta's official oEmbed endpoint whether a post can still be embedded (no login or token).
// Shared by the app (lib/health.js) and the `npm run check-links` script.

const ENDPOINT = "https://graph.facebook.com/v25.0/instagram_oembed";

/** @returns {Promise<"ok"|"broken"|"limited"|"unknown">} */
export async function checkPost(shortcode) {
  try {
    const post = `https://www.instagram.com/p/${shortcode}/`;
    const res = await fetch(`${ENDPOINT}?url=${encodeURIComponent(post)}`, { credentials: "omit" });
    if (res.ok) return "ok";
    const error = (await res.json())?.error || {};
    // 24 = not found, subcode 2207046 = private
    if (error.code === 24 || error.error_subcode === 2207046) return "broken";
    return error.code === 4 ? "limited" : "unknown";
  } catch {
    return "unknown"; // offline or blocked: never hide a post on a guess
  }
}
