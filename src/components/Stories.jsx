import { THEMES } from "../lib/look.js";
import Icon from "./Icon.jsx";

/** Theme bubbles across the top of the feed: tap one to see only that kind of idea. */
export default function Stories({ counts, active, onPick }) {
  return (
    <nav className="ce-stories" aria-label="Idea themes">
      <button type="button" className={`ce-story${!active ? " active" : ""}`} onClick={() => onPick("")}>
        <span className="ce-story-ring plain"><span className="ce-story-face all"><Icon name="spark" size={24} weight="r" /></span></span>
        <span className="ce-story-label">All</span>
      </button>
      {THEMES.filter((t) => counts[t.key]).map((t) => (
        <button
          type="button"
          key={t.key}
          className={`ce-story${active === t.key ? " active" : ""}`}
          onClick={() => onPick(active === t.key ? "" : t.key)}
          title={t.blurb}
        >
          <span className="ce-story-ring">
            <span className="ce-story-face" style={{ background: t.colour }}>
              <span className="ce-mono">{t.mono}</span>
            </span>
          </span>
          <span className="ce-story-count">{counts[t.key]}</span>
          <span className="ce-story-label">{t.label}</span>
        </button>
      ))}
    </nav>
  );
}
