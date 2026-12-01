import { useEffect, useRef, useState } from "react";
import Icon from "./Icon.jsx";

/**
 * The original Instagram post, through Instagram's own embed.
 * It only loads when the post comes near the screen, so a long feed stays fast.
 * We never copy their media — the iframe is Instagram serving its own post.
 */
export default function IgEmbed({ shortcode, url, eager = false }) {
  const holder = useRef(null);
  const [near, setNear] = useState(eager);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (near) return undefined;
    const el = holder.current;
    if (!el || !("IntersectionObserver" in window)) {
      setNear(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: "900px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [near]);

  return (
    <div className="ce-embed" ref={holder}>
      {!loaded && (
        <div className="ce-embed-wait" aria-hidden={near ? "true" : undefined}>
          <span className="ce-embed-pulse" />
          <p>Loading the original from Instagram…</p>
          <a href={url} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
            Open on Instagram <Icon name="arrowUpRight" size={14} weight="r" />
          </a>
        </div>
      )}
      {near && (
        <iframe
          title={`Instagram post ${shortcode}`}
          src={`https://www.instagram.com/p/${encodeURIComponent(shortcode)}/embed/`}
          loading="lazy"
          scrolling="no"
          allowTransparency
          referrerPolicy="strict-origin-when-cross-origin"
          onLoad={() => setLoaded(true)}
        />
      )}
    </div>
  );
}
