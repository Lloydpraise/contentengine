import { useSyncExternalStore } from "react";
import knownBroken from "../data/broken.json";
import { checkPost } from "./linkCheck.js";

// Posts are checked as they come near the screen, one at a time, and the answer is remembered.
const KEY = "ce-links-v1";
const KEEP_MS = { ok: 3 * 86400000, broken: 86400000 };
const PAUSE_MS = 3600000; // Meta limits requests per hour

function read() {
  try {
    return JSON.parse(window.localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
}

const results = read(); // { shortcode: [state, checkedAt] }
const fresh = (code) => results[code] && Date.now() - results[code][1] < KEEP_MS[results[code][0]];
const brokenNow = () =>
  new Set([...knownBroken, ...Object.keys(results).filter((c) => results[c][0] === "broken" && fresh(c))]);

let broken = brokenNow();
const listeners = new Set();
const queue = new Set();
let running = false;
let pausedUntil = 0;

async function run() {
  if (running) return;
  running = true;
  for (const code of queue) {
    if (Date.now() < pausedUntil) break;
    const state = await checkPost(code);
    queue.delete(code);
    if (state === "limited") pausedUntil = Date.now() + PAUSE_MS;
    if (state !== "ok" && state !== "broken") continue;
    results[code] = [state, Date.now()];
    try {
      window.localStorage.setItem(KEY, JSON.stringify(results));
    } catch {
      /* storage blocked: remembered for this visit only */
    }
    if (state === "broken") {
      broken = brokenNow();
      listeners.forEach((tell) => tell());
    }
  }
  running = false;
}

export function requestCheck(code) {
  if (knownBroken.includes(code) || fresh(code) || Date.now() < pausedUntil) return;
  queue.add(code);
  run();
}

const subscribe = (tell) => {
  listeners.add(tell);
  return () => listeners.delete(tell);
};

/** The shortcodes that can't be shown. */
export const useBroken = () => useSyncExternalStore(subscribe, () => broken);
