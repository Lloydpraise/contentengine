import { useEffect, useRef, useState } from "react";
import { avatarFor, short, themeFor } from "../lib/look.js";
import { SHOW_OUR_IDEA } from "../lib/flags.js";
import { useWatchSignal } from "../lib/watched.js";
import Icon from "./Icon.jsx";
import IgEmbed from "./IgEmbed.jsx";
import IdeaFace from "./IdeaFace.jsx";
import StatusMenu from "./StatusMenu.jsx";

/**
 * One idea in the feed. The front is the original Instagram post; flip it to see our version.
 * Double-tap our card to heart it, like Instagram.
 */
export default function FeedPost({ idea, mode, liked, saved, status, watched, onWatched, onLike, onSave, onStatus, onOpen, onShare }) {
  const [flipped, setFlipped] = useState(SHOW_OUR_IDEA && mode === "ours");
  const [burst, setBurst] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const tapTimer = useRef(0);
  const avatar = avatarFor(idea.page);
  const theme = themeFor(idea.theme);

  // the global "Originals / Our ideas" switch flips every card
  useEffect(() => setFlipped(SHOW_OUR_IDEA && mode === "ours"), [mode]);

  const media = useRef(null);
  const [ready, setReady] = useState(false);
  useWatchSignal(media, { active: idea.kind === "video" && !flipped, ready, onWatched });

  function heart() {
    if (!liked) onLike(true);
    setBurst(true);
    window.setTimeout(() => setBurst(false), 750);
  }

  // one tap opens the idea, a quick double tap hearts it
  function tapIdea() {
    if (tapTimer.current) {
      window.clearTimeout(tapTimer.current);
      tapTimer.current = 0;
      heart();
      return;
    }
    tapTimer.current = window.setTimeout(() => {
      tapTimer.current = 0;
      onOpen();
    }, 260);
  }

  return (
    <article className="ce-post">
      <header className="ce-post-head">
        <span className="ce-avatar" style={avatar.style} aria-hidden="true">{avatar.initials}</span>
        <div className="ce-post-who">
          <strong>
            {idea.page}
            {(idea.shares ?? 0) >= 10000 && <Icon name="flame" size={15} fill className="ce-hot" title="10K+ shares" />}
          </strong>
          <span>{theme.label} · {idea.format}</span>
        </div>
        <StatusMenu idea={idea} status={status} onChange={onStatus} />
      </header>

      <div ref={media} className={`ce-flip${flipped ? " flipped" : ""}${idea.kind === "video" ? " tall" : ""}`}>
        <div className="ce-flip-inner">
          <div className="ce-flip-face front" aria-hidden={flipped}>
            <IgEmbed shortcode={idea.shortcode} onReady={() => setReady(true)} />
          </div>
          {SHOW_OUR_IDEA && (
            <div
              className="ce-flip-face back"
              aria-hidden={!flipped}
              onClick={tapIdea}
              role="button"
              tabIndex={flipped ? 0 : -1}
              onKeyDown={(e) => e.key === "Enter" && onOpen()}
              aria-label={`Open idea ${idea.n}. Double tap to heart.`}
            >
              <IdeaFace idea={idea} />
              {burst && <span className="ce-burst" aria-hidden="true"><Icon name="heart" size={96} fill /></span>}
            </div>
          )}
        </div>
        {SHOW_OUR_IDEA && (
          <button type="button" className="ce-flip-btn" onClick={() => setFlipped((f) => !f)}>
            <Icon name={flipped ? "image" : "bulb"} size={15} weight="r" />
            {flipped ? "See original" : "Our idea"}
          </button>
        )}
      </div>

      <div className="ce-post-actions">
        <button type="button" className={`ce-act${liked ? " liked" : ""}`} onClick={() => onLike(!liked)} aria-pressed={liked} aria-label={liked ? "Unheart" : "Heart"}>
          <Icon name="heart" size={26} weight="r" fill={liked} />
        </button>
        <button type="button" className="ce-act" onClick={onOpen} aria-label="Open idea"><Icon name="chat" size={26} weight="r" /></button>
        <button type="button" className="ce-act" onClick={onShare} aria-label="Copy brief for WhatsApp"><Icon name="send" size={26} weight="r" /></button>
        {idea.kind === "video" && (
          <button type="button" className="ce-act" onClick={onOpen} aria-label="Play the video"><Icon name="play" size={25} weight="r" /></button>
        )}
        <button type="button" className={`ce-act ce-save${saved ? " on" : ""}`} onClick={() => onSave(!saved)} aria-pressed={saved} aria-label={saved ? "Remove from saved" : "Save"}>
          <Icon name="bookmark" size={26} weight="r" fill={saved} />
        </button>
      </div>

      <div className="ce-post-body">
        <p className="ce-likes">
          {short(idea.likes)} likes
          <span> · {short(idea.comments)} comments · {short(idea.shares)} shares</span>
        </p>
        <p className={`ce-caption${expanded ? " open" : ""}`}>
          <strong>lashesbyshazz</strong> <b>{idea.idea}</b> {idea.why}
        </p>
        {!expanded && <button type="button" className="ce-more" onClick={() => setExpanded(true)}>more</button>}
        <div className="ce-tags">
          <span className={`ce-tag ease-${idea.ease.toLowerCase()}`}>{idea.ease}</span>
          <span className="ce-tag">{idea.funnel}</span>
          <span className="ce-tag">{idea.brand}</span>
        </div>
        <button type="button" className="ce-more" onClick={onOpen}>Open the full brief</button>
        <p className="ce-post-time">{idea.kind === "video" ? "Video" : "Image"} idea #{idea.n}{watched ? " · Watched" : ""}</p>
      </div>
    </article>
  );
}
