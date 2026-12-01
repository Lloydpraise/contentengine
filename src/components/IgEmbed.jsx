import { useEffect, useRef, useState } from "react";
import { requestCheck } from "../lib/health.js";

/**
 * The original Instagram post, through Instagram's own embed.
 * It only loads when the post comes near the screen, so a long feed stays fast.
 * We never copy their media — the iframe is Instagram serving its own post.
 */
export default function IgEmbed({ shortcode, eager = false, onReady }) {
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

  useEffect(() => {
    if (near) requestCheck(shortcode);
  }, [near, shortcode]);

  return (
    <div className="ce-embed" ref={holder}>
      {!loaded && (
        <div className="ce-embed-wait" aria-hidden={near ? "true" : undefined}>
          <span className="ce-embed-pulse" />
          <p>Loading the original from Instagram…</p>
        </div>
      )}
      {near && (
        <iframe
          title={`Instagram post ${shortcode}`}
          src={`https://www.instagram.com/p/${encodeURIComponent(shortcode)}/embed/`}
          loading="lazy"
          scrolling="no"
          allowTransparency
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
          // no popups or top navigation, so tapping the player can't send people off to Instagram
          sandbox="allow-scripts allow-same-origin allow-presentation"
          referrerPolicy="strict-origin-when-cross-origin"
          onLoad={() => {
            setLoaded(true);
            onReady?.();
          }}
        />
      )}
    </div>
  );
}
