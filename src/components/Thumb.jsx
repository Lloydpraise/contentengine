import { useEffect, useRef, useState } from "react";
import { themeFor } from "../lib/look.js";
import Icon from "./Icon.jsx";
import { requestCheck } from "../lib/health.js";

// Instagram no longer hands out thumbnail links, so a tile shows its official embed,
// scaled down and cropped to the picture. Nothing is downloaded or stored.
const EMBED_WIDTH = 400; // the embed lays itself out at this width, then we scale it
const EMBED_HEADER = 54; // the avatar / "View profile" bar above the picture

export default function Thumb({ idea }) {
  const box = useRef(null);
  const [near, setNear] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [scale, setScale] = useState(0);

  // only tiles close to the screen hold an iframe, so 150 of them don't choke a phone
  useEffect(() => {
    const el = box.current;
    if (!("IntersectionObserver" in window)) {
      setNear(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        setNear(entry.isIntersecting);
        if (!entry.isIntersecting) setLoaded(false);
      },
      { rootMargin: "800px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (near) requestCheck(idea.shortcode);
  }, [near, idea.shortcode]);

  useEffect(() => {
    const el = box.current;
    const fit = () => setScale(el.clientWidth / EMBED_WIDTH);
    fit();
    if (!("ResizeObserver" in window)) return undefined;
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <span className="ce-thumb" ref={box} style={{ background: themeFor(idea.theme).colour }} aria-hidden="true">
      {!loaded && <Icon name={idea.kind === "video" ? "play" : "image"} size={26} weight="r" />}
      {near && scale > 0 && (
        <iframe
          title={`Thumbnail ${idea.shortcode}`}
          src={`https://www.instagram.com/p/${encodeURIComponent(idea.shortcode)}/embed/`}
          scrolling="no"
          tabIndex={-1}
          referrerPolicy="strict-origin-when-cross-origin"
          sandbox="allow-scripts allow-same-origin"
          className={loaded ? "on" : ""}
          style={{ width: EMBED_WIDTH, transform: `scale(${scale}) translateY(-${EMBED_HEADER}px)` }}
          onLoad={() => setLoaded(true)}
        />
      )}
    </span>
  );
}
