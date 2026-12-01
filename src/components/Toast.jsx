import { useCallback, useRef, useState } from "react";

/** A small pill message at the bottom, like the community's. */
export function useToast() {
  const [text, setText] = useState("");
  const timer = useRef(0);
  const show = useCallback((message) => {
    window.clearTimeout(timer.current);
    setText(message);
    timer.current = window.setTimeout(() => setText(""), 1800);
  }, []);
  const node = text ? <div className="ce-toast" role="status">{text}</div> : null;
  return [node, show];
}
