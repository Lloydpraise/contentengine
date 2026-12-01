import { themeFor } from "../lib/look.js";

/** Our version of the idea as an editorial card — the community's text-post look. */
export default function IdeaFace({ idea, compact = false }) {
  const theme = themeFor(idea.theme);
  const long = idea.idea.length > 95;
  return (
    <div className={`ce-face${compact ? " compact" : ""}`} style={{ background: theme.colour }}>
      <span className="ce-face-label">
        {idea.kind === "video" ? "Video idea" : "Image idea"} · {theme.label}
      </span>
      <strong className={long ? "long" : ""}>{idea.idea}</strong>
      {!compact && <span className="ce-face-chip">{idea.format} · {idea.ease}</span>}
    </div>
  );
}
