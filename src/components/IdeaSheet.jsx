import { useEffect, useRef, useState } from "react";
import { avatarFor, short, themeFor } from "../lib/look.js";
import { SHOW_OUR_IDEA } from "../lib/flags.js";
import { useWatchSignal } from "../lib/watched.js";
import Icon from "./Icon.jsx";
import IgEmbed from "./IgEmbed.jsx";
import IdeaFace from "./IdeaFace.jsx";
import StatusMenu from "./StatusMenu.jsx";

/**
 * The open idea. Phones get a bottom sheet; wide screens get Instagram's post modal:
 * the original on the left, our brief on the right. ← → move between ideas.
 */
export default function IdeaSheet({ idea, liked, saved, status, note, onWatched, onLike, onSave, onStatus, onNote, onShare, onClose, onPrev, onNext }) {
  const [side, setSide] = useState("original");
  const [draft, setDraft] = useState(note);
  const avatar = avatarFor(idea.page);
  const theme = themeFor(idea.theme);
  const media = useRef(null);
  const [readyId, setReadyId] = useState(null);
  useWatchSignal(media, {
    active: idea.kind === "video" && side === "original",
    ready: readyId === idea.id,
    onWatched: () => onWatched(idea.id),
  });

  useEffect(() => {
    setDraft(note);
    setSide("original");
  }, [idea.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const keys = (e) => {
      if (e.target.tagName === "TEXTAREA") return;
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft" && onPrev) onPrev();
      if (e.key === "ArrowRight" && onNext) onNext();
    };
    document.addEventListener("keydown", keys);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", keys);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose, onPrev, onNext]);

  return (
    <div className="ce-overlay" onClick={onClose}>
      {onPrev && (
        <button type="button" className="ce-nav-arrow left" onClick={(e) => { e.stopPropagation(); onPrev(); }} aria-label="Previous idea">
          <Icon name="arrowLeft" size={20} weight="r" />
        </button>
      )}
      {onNext && (
        <button type="button" className="ce-nav-arrow right" onClick={(e) => { e.stopPropagation(); onNext(); }} aria-label="Next idea">
          <Icon name="arrowRight" size={20} weight="r" />
        </button>
      )}

      <div className="ce-sheet" role="dialog" aria-modal="true" aria-label={`Idea ${idea.n}`} onClick={(e) => e.stopPropagation()}>
        <button type="button" className="ce-close" onClick={onClose} aria-label="Close"><Icon name="close" size={20} weight="r" /></button>
        <span className="ce-grabber" aria-hidden="true" />

        <div className="ce-sheet-media">
          {SHOW_OUR_IDEA && (
            <div className="ce-seg" role="tablist">
              <button type="button" role="tab" aria-selected={side === "original"} className={side === "original" ? "on" : ""} onClick={() => setSide("original")}>Original</button>
              <button type="button" role="tab" aria-selected={side === "ours"} className={side === "ours" ? "on" : ""} onClick={() => setSide("ours")}>Our idea</button>
            </div>
          )}
          <div className="ce-sheet-media-box" ref={media}>
            {side === "original" ? <IgEmbed key={idea.id} shortcode={idea.shortcode} eager onReady={() => setReadyId(idea.id)} /> : <IdeaFace idea={idea} />}
          </div>
        </div>

        <div className="ce-sheet-body">
          <header className="ce-post-head ce-sheet-head">
            <span className="ce-avatar" style={avatar.style} aria-hidden="true">{avatar.initials}</span>
            <div className="ce-post-who">
              <strong>{idea.page}</strong>
              <span>{theme.label} · {idea.category}</span>
            </div>
            <StatusMenu idea={idea} status={status} onChange={onStatus} />
          </header>

          <div className="ce-sheet-scroll">
            <section className="ce-block hook">
              <h4>Our idea</h4>
              <p className="ce-hook">{idea.idea}</p>
            </section>
            <section className="ce-block why">
              <h4>Why it works</h4>
              <p>{idea.why}</p>
            </section>
            <section className="ce-block">
              <h4>What the original shows</h4>
              <p>{idea.original}</p>
            </section>

            <div className="ce-stats">
              <div><strong>{short(idea.likes)}</strong><span>likes</span></div>
              <div><strong>{short(idea.comments)}</strong><span>comments</span></div>
              <div><strong>{short(idea.shares)}</strong><span>shares</span></div>
            </div>

            <div className="ce-tags">
              <span className={`ce-tag ease-${idea.ease.toLowerCase()}`}>{idea.ease} to make</span>
              <span className="ce-tag">{idea.funnel}</span>
              <span className="ce-tag">{idea.brand}</span>
              <span className="ce-tag">{idea.format}</span>
            </div>

            <label className="ce-notes">
              <h4>Team notes</h4>
              <textarea
                rows={3}
                value={draft}
                placeholder="Who's on camera, which client, the sound to use…"
                onChange={(e) => setDraft(e.target.value)}
                onBlur={() => draft !== note && onNote(draft)}
              />
            </label>
          </div>

          <footer className="ce-sheet-foot">
            <div className="ce-post-actions">
              <button type="button" className={`ce-act${liked ? " liked" : ""}`} onClick={() => onLike(!liked)} aria-pressed={liked} aria-label={liked ? "Unheart" : "Heart"}>
                <Icon name="heart" size={26} weight="r" fill={liked} />
              </button>
              <button type="button" className="ce-act" onClick={() => onShare(draft)} aria-label="Copy brief for WhatsApp"><Icon name="send" size={26} weight="r" /></button>
              <button type="button" className={`ce-act ce-save${saved ? " on" : ""}`} onClick={() => onSave(!saved)} aria-pressed={saved} aria-label={saved ? "Remove from saved" : "Save"}>
                <Icon name="bookmark" size={26} weight="r" fill={saved} />
              </button>
            </div>
            <div className="ce-sheet-ctas">
              <button type="button" className="ce-btn" onClick={() => onShare(draft)}><Icon name="whatsapp" size={17} weight="r" /> Copy brief</button>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
