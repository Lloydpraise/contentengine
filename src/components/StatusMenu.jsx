import { useEffect, useRef, useState } from "react";
import { statusesFor } from "../lib/look.js";
import Icon from "./Icon.jsx";

/** The status pill in a post header; tapping opens a small menu, like Instagram's ⋯. */
export default function StatusMenu({ idea, status, onChange }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => {
      if (box.current && !box.current.contains(e.target)) setOpen(false);
    };
    const esc = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <div className="ce-status" ref={box}>
      <button
        type="button"
        className={`ce-status-pill s-${status.toLowerCase()}`}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        {status}
      </button>
      {open && (
        <div className="ce-status-menu" role="menu">
          <p>Move this idea to</p>
          {statusesFor(idea.kind).map((s) => (
            <button
              key={s}
              type="button"
              role="menuitemradio"
              aria-checked={s === status}
              className={s === status ? "on" : ""}
              onClick={() => {
                onChange(s);
                setOpen(false);
              }}
            >
              <span className={`ce-dot s-${s.toLowerCase()}`} />
              {s}
              {s === status && <Icon name="check" size={16} weight="r" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
