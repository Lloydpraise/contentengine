import { useCallback, useEffect, useState } from "react";

// Layer 1 keeps the team's hearts, saves, statuses and notes in this browser.
// Storage can be blocked (private mode), so every read and write is guarded.
// Layer 2 swaps this for Supabase without the components changing.

function read(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage blocked — the app still works for this visit */
  }
}

/** useState that survives a refresh. */
export function usePersistentState(key, fallback) {
  const [value, setValue] = useState(() => read(key, fallback));
  useEffect(() => write(key, value), [key, value]);
  return [value, setValue];
}

/** The light / dark switch. Dark is the default, like the community. */
export function useTheme() {
  const [theme, setTheme] = usePersistentState("ce-theme", "dark");
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "dark" ? "#110c0e" : "#fbf6f4");
  }, [theme]);
  const toggle = useCallback(() => setTheme((t) => (t === "dark" ? "light" : "dark")), [setTheme]);
  return [theme, toggle];
}

/**
 * Everything the team does to an idea: { liked: {id:true}, saved: {id:true}, status: {id:"Shot"}, notes: {id:"..."} }.
 */
export function useLibrary() {
  const [lib, setLib] = usePersistentState("ce-library-v1", { liked: {}, saved: {}, status: {}, notes: {} });

  const toggle = useCallback(
    (field, id, force) =>
      setLib((prev) => {
        const next = { ...prev[field] };
        const on = force ?? !next[id];
        if (on) next[id] = true;
        else delete next[id];
        return { ...prev, [field]: next };
      }),
    [setLib]
  );

  const setStatus = useCallback(
    (id, status) =>
      setLib((prev) => {
        const next = { ...prev.status };
        if (!status || status === "Idea") delete next[id];
        else next[id] = status;
        return { ...prev, status: next };
      }),
    [setLib]
  );

  const setNote = useCallback(
    (id, text) =>
      setLib((prev) => {
        const next = { ...prev.notes };
        if (text && text.trim()) next[id] = text;
        else delete next[id];
        return { ...prev, notes: next };
      }),
    [setLib]
  );

  return {
    lib,
    isLiked: (id) => Boolean(lib.liked[id]),
    isSaved: (id) => Boolean(lib.saved[id]),
    statusOf: (id) => lib.status[id] || "Idea",
    noteOf: (id) => lib.notes[id] || "",
    toggleLike: (id, force) => toggle("liked", id, force),
    toggleSave: (id, force) => toggle("saved", id, force),
    setStatus,
    setNote,
  };
}

/** Copy text, with a fallback for browsers that block the clipboard API. */
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}
