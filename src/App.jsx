import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { STATUSES, THEMES, avatarFor, seededOrder, short, themeFor } from "./lib/look.js";
import { copyText, useLibrary, usePersistentState, useTheme } from "./lib/store.js";
import { briefFor, loadIdeas } from "./services/ideas.js";
import { SHOW_OUR_IDEA } from "./lib/flags.js";
import { useWatched } from "./lib/watched.js";
import { useBroken } from "./lib/health.js";
import Icon from "./components/Icon.jsx";
import Stories from "./components/Stories.jsx";
import FeedPost from "./components/FeedPost.jsx";
import Tile from "./components/Tile.jsx";
import IdeaSheet from "./components/IdeaSheet.jsx";
import IdeaFace from "./components/IdeaFace.jsx";
import { useToast } from "./components/Toast.jsx";

const PAGE = 8;
const SORTS = [
  { key: "top", label: "Most shared" },
  { key: "likes", label: "Most liked" },
  { key: "comments", label: "Most comments" },
  { key: "list", label: "Research order" },
  { key: "shuffle", label: "Shuffle" },
];
const KINDS = [
  { key: "all", label: "All" },
  { key: "video", label: "Videos" },
  { key: "image", label: "Images" },
];
const NAV = [
  { key: "home", label: "Home", icon: "home" },
  { key: "explore", label: "Explore", icon: "search" },
  { key: "board", label: "Board", icon: "checks" },
  { key: "saved", label: "Saved", icon: "bookmark" },
];

function sortIdeas(list, sort, seed) {
  const out = [...list];
  const by = (field) => (a, b) => (b[field] ?? -1) - (a[field] ?? -1);
  if (sort === "top") out.sort((a, b) => (b.shares ?? 0) - (a.shares ?? 0) || (b.likes ?? 0) - (a.likes ?? 0));
  else if (sort === "likes") out.sort(by("likes"));
  else if (sort === "comments") out.sort(by("comments"));
  else if (sort === "shuffle") out.sort((a, b) => seededOrder(a.id, seed) - seededOrder(b.id, seed));
  else out.sort((a, b) => (a.kind === b.kind ? a.n - b.n : a.kind === "video" ? -1 : 1));
  return out;
}

function dayOfYear() {
  const now = new Date();
  return Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 86400000);
}

export default function App() {
  const [allIdeas, setIdeas] = useState([]);
  const broken = useBroken();
  // posts that are gone or private are hidden everywhere
  const ideas = useMemo(() => allIdeas.filter((i) => !broken.has(i.shortcode)), [allIdeas, broken]);
  const [theme, toggleTheme] = useTheme();
  const library = useLibrary();
  const { mark, watchedLast, wasWatched } = useWatched();
  const [toast, showToast] = useToast();

  const [view, setView] = usePersistentState("ce-view", "home");
  const [kind, setKind] = usePersistentState("ce-kind", "all");
  const [sort, setSort] = usePersistentState("ce-sort", "top");
  const [mode, setMode] = usePersistentState("ce-mode", "original");
  const [themeKey, setThemeKey] = useState("");
  const [seed, setSeed] = useState(() => Math.random());
  const [shown, setShown] = useState(PAGE);
  const [query, setQuery] = useState("");
  const [ease, setEase] = useState("");
  const [funnel, setFunnel] = useState("");
  const [brand, setBrand] = useState("");
  const [savedKind, setSavedKind] = useState("all");
  const [openId, setOpenId] = useState(null);
  const [openList, setOpenList] = useState([]);
  const sentinel = useRef(null);
  const mainRef = useRef(null);

  useEffect(() => {
    loadIdeas().then(setIdeas);
  }, []);

  const byId = useMemo(() => Object.fromEntries(ideas.map((i) => [i.id, i])), [ideas]);

  // ---------- home feed ----------
  const kindPool = useMemo(() => ideas.filter((i) => kind === "all" || i.kind === kind), [ideas, kind]);
  const themeCounts = useMemo(() => {
    const c = {};
    kindPool.forEach((i) => { c[i.theme] = (c[i.theme] || 0) + 1; });
    return c;
  }, [kindPool]);
  const feed = useMemo(
    () => watchedLast(sortIdeas(kindPool.filter((i) => !themeKey || i.theme === themeKey), sort, seed)),
    [kindPool, themeKey, sort, seed, watchedLast]
  );

  // ---------- explore ----------
  const funnels = useMemo(() => [...new Set(ideas.map((i) => i.funnel))], [ideas]);
  const explore = useMemo(() => {
    const q = query.trim().toLowerCase();
    return watchedLast(sortIdeas(
      ideas.filter(
        (i) =>
          (kind === "all" || i.kind === kind) &&
          (!themeKey || i.theme === themeKey) &&
          (!ease || i.ease === ease) &&
          (!funnel || i.funnel === funnel) &&
          (!brand || i.brand.includes(brand)) &&
          (!q || [i.idea, i.why, i.original, i.page, i.category, i.format].join(" ").toLowerCase().includes(q))
      ),
      sort,
      seed
    ));
  }, [ideas, kind, themeKey, ease, funnel, brand, query, sort, seed, watchedLast]);

  // ---------- saved & board ----------
  const saved = useMemo(
    () => ideas.filter((i) => library.isSaved(i.id) && (savedKind === "all" || i.kind === savedKind)),
    [ideas, library, savedKind]
  );
  const board = useMemo(() => {
    const cols = { Hearted: [], Scripted: [], Shot: [], Designed: [], Posted: [], Skip: [] };
    ideas.forEach((i) => {
      const s = library.statusOf(i.id);
      if (s !== "Idea" && cols[s]) cols[s].push(i);
      else if (s === "Idea" && library.isLiked(i.id)) cols.Hearted.push(i);
    });
    return cols;
  }, [ideas, library]);
  const pipeline = useMemo(() => {
    const c = Object.fromEntries(STATUSES.map((s) => [s, 0]));
    ideas.forEach((i) => { c[library.statusOf(i.id)] += 1; });
    return c;
  }, [ideas, library]);

  // ---------- right rail ----------
  const pick = useMemo(() => {
    const top = sortIdeas(ideas, "top", 0).slice(0, 30);
    return top.length ? top[dayOfYear() % top.length] : null;
  }, [ideas]);
  const topPages = useMemo(() => {
    const m = {};
    ideas.forEach((i) => {
      if (!m[i.page]) m[i.page] = { page: i.page, likes: 0, count: 0 };
      m[i.page].likes += i.likes || 0;
      m[i.page].count += 1;
    });
    return Object.values(m).sort((a, b) => b.likes - a.likes).slice(0, 5);
  }, [ideas]);

  // reset paging when the feed changes; load more as the sentinel nears the screen
  useEffect(() => setShown(PAGE), [kind, themeKey, sort, seed, view]);
  useEffect(() => {
    const el = sentinel.current;
    if (!el || view !== "home") return undefined;
    const io = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && setShown((n) => Math.min(n + PAGE, feed.length)),
      { rootMargin: "1200px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [feed.length, view, shown]);

  const scrollTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    mainRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  function go(next) {
    if (next === view) scrollTop();
    else {
      window.scrollTo({ top: 0 });
      mainRef.current?.scrollTo({ top: 0 });
    }
    setView(next);
  }

  function open(id, list) {
    setOpenList(list.map((i) => i.id));
    setOpenId(id);
  }

  async function share(idea, note) {
    const ok = await copyText(briefFor(idea, library.statusOf(idea.id), note ?? library.noteOf(idea.id)));
    showToast(ok ? "Brief copied — paste it in WhatsApp" : "Couldn't copy from this browser");
  }

  function setStatus(idea, s) {
    library.setStatus(idea.id, s);
    showToast(`Moved to ${s}`);
  }

  const openIdea = openId ? byId[openId] : null;
  const openIndex = openList.indexOf(openId);
  const prevId = openIndex > 0 ? openList[openIndex - 1] : null;
  const nextId = openIndex >= 0 && openIndex < openList.length - 1 ? openList[openIndex + 1] : null;
  const savedCount = Object.keys(library.lib.saved).length;

  const kindTabs = (value, onChange) => (
    <div className="ce-pills" role="tablist">
      {KINDS.map((k) => (
        <button key={k.key} type="button" role="tab" aria-selected={value === k.key} className={value === k.key ? "on" : ""} onClick={() => onChange(k.key)}>
          {k.label}
        </button>
      ))}
    </div>
  );

  const sortSelect = (
    <label className="ce-select">
      <Icon name="flame" size={15} weight="r" />
      <select
        value={sort}
        onChange={(e) => {
          setSort(e.target.value);
          if (e.target.value === "shuffle") setSeed(Math.random());
        }}
        aria-label="Sort ideas"
      >
        {SORTS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
      </select>
    </label>
  );

  return (
    <div className="ce-app">
      <div className="ce-layout">
        {/* ---------- left rail (desktop) ---------- */}
        <aside className="ce-left">
          <button type="button" className="ce-wordmark" onClick={() => go("home")}>
            <span className="ce-wm-main">Content</span>
            <span className="ce-wm-sub">Engine</span>
          </button>
          <div className="ce-member-card">
            <div className="ce-mc-top"><span>Lashes by Shazz</span><Icon name="crown" size={14} fill /></div>
            <strong>Content team</strong>
            <div className="ce-mc-row"><span>{ideas.length} ideas · {pipeline.Posted} posted</span><em>Layer 1</em></div>
          </div>
          <nav className="ce-side-nav">
            {NAV.map((n) => (
              <button key={n.key} type="button" className={view === n.key ? "on" : ""} onClick={() => go(n.key)}>
                <Icon name={n.icon} size={24} active={view === n.key} />
                {n.label}
                {n.key === "saved" && savedCount > 0 && <em>{savedCount}</em>}
              </button>
            ))}
            <button type="button" onClick={toggleTheme}>
              <Icon name={theme === "dark" ? "sun" : "moon"} size={24} />
              {theme === "dark" ? "Light mode" : "Dark mode"}
            </button>
          </nav>
          <p className="ce-side-tip">Heart a post to shortlist it. Hearted ideas land on the Board. Videos you've watched move to the bottom next time.</p>
        </aside>

        {/* ---------- centre ---------- */}
        <main className="ce-main" ref={mainRef}>
          <header className="ce-top">
            <button type="button" className="ce-wordmark" onClick={() => go("home")}>
              <span className="ce-wm-main">Content</span>
              <span className="ce-wm-sub">Engine</span>
            </button>
            <div className="ce-top-icons">
              <button type="button" className="ce-top-btn" onClick={toggleTheme} aria-label="Switch light / dark">
                <Icon name={theme === "dark" ? "sun" : "moon"} size={20} />
              </button>
              <button type="button" className="ce-top-btn" onClick={() => go("saved")} aria-label="Saved ideas">
                <Icon name="bookmark" size={20} />
                {savedCount > 0 && <span className="ce-badge">{savedCount}</span>}
              </button>
            </div>
          </header>

          {view === "home" && (
            <div className="ce-feed-wrap">
              <Stories counts={themeCounts} active={themeKey} onPick={(k) => { setThemeKey(k); scrollTop(); }} />
              <div className="ce-toolbar">
                {kindTabs(kind, setKind)}
                {sortSelect}
              </div>
              <div className="ce-modebar">
                {SHOW_OUR_IDEA && (
                  <div className="ce-seg wide" role="tablist" aria-label="What the cards show">
                    <button type="button" role="tab" aria-selected={mode === "original"} className={mode === "original" ? "on" : ""} onClick={() => setMode("original")}>
                      <Icon name="image" size={15} weight="r" /> Originals
                    </button>
                    <button type="button" role="tab" aria-selected={mode === "ours"} className={mode === "ours" ? "on" : ""} onClick={() => setMode("ours")}>
                      <Icon name="bulb" size={15} weight="r" /> Our ideas
                    </button>
                  </div>
                )}
                <span className="ce-count">
                  {feed.length} {themeKey ? themeFor(themeKey).label.toLowerCase() : ""} ideas
                </span>
              </div>

              <div className="ce-feed">
                {feed.slice(0, shown).map((i) => (
                  <FeedPost
                    key={i.id}
                    idea={i}
                    mode={mode}
                    liked={library.isLiked(i.id)}
                    saved={library.isSaved(i.id)}
                    status={library.statusOf(i.id)}
                    watched={wasWatched(i.id)}
                    onWatched={() => mark(i.id)}
                    onLike={(on) => library.toggleLike(i.id, on)}
                    onSave={(on) => { library.toggleSave(i.id, on); showToast(on ? "Saved" : "Removed from saved"); }}
                    onStatus={(s) => setStatus(i, s)}
                    onOpen={() => open(i.id, feed)}
                    onShare={() => share(i)}
                  />
                ))}
                {shown < feed.length && <div ref={sentinel} className="ce-loading"><span className="ce-spin" /> Loading more ideas</div>}
                {shown >= feed.length && feed.length > 0 && (
                  <div className="ce-end">
                    <Icon name="checks" size={28} weight="r" />
                    <strong>You're all caught up</strong>
                    <span>That's all {feed.length} ideas here.</span>
                    <button type="button" className="ce-btn ghost small" onClick={scrollTop}>Back to top</button>
                  </div>
                )}
              </div>
            </div>
          )}

          {view === "explore" && (
            <div className="ce-explore">
              <label className="ce-search">
                <Icon name="search" size={18} weight="r" />
                <input type="search" placeholder="Search hooks, pages, formats…" value={query} onChange={(e) => setQuery(e.target.value)} />
                {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search"><Icon name="close" size={16} weight="r" /></button>}
              </label>
              <div className="ce-chips">
                {THEMES.map((t) => (
                  <button key={t.key} type="button" className={themeKey === t.key ? "on" : ""} onClick={() => setThemeKey(themeKey === t.key ? "" : t.key)}>
                    {t.label}
                  </button>
                ))}
              </div>
              <div className="ce-toolbar wrap">
                {kindTabs(kind, setKind)}
                <label className="ce-select"><select value={ease} onChange={(e) => setEase(e.target.value)} aria-label="Ease"><option value="">Any ease</option><option>Easy</option><option>Medium</option><option>Hard</option></select></label>
                <label className="ce-select"><select value={funnel} onChange={(e) => setFunnel(e.target.value)} aria-label="Funnel stage"><option value="">Any funnel</option>{funnels.map((f) => <option key={f}>{f}</option>)}</select></label>
                <label className="ce-select"><select value={brand} onChange={(e) => setBrand(e.target.value)} aria-label="Brand"><option value="">Any brand</option><option>Salon</option><option>Academy</option><option>Lashtribe</option></select></label>
                {sortSelect}
              </div>
              <p className="ce-count">{explore.length} ideas</p>
              {explore.length ? (
                <div className="ce-grid">
                  {explore.map((i) => <Tile key={i.id} idea={i} status={library.statusOf(i.id)} watched={wasWatched(i.id)} onOpen={() => open(i.id, explore)} />)}
                </div>
              ) : (
                <div className="ce-empty">
                  <Icon name="search" size={30} weight="r" />
                  <strong>No ideas match</strong>
                  <button type="button" className="ce-btn ghost small" onClick={() => { setQuery(""); setThemeKey(""); setEase(""); setFunnel(""); setBrand(""); setKind("all"); }}>Clear filters</button>
                </div>
              )}
            </div>
          )}

          {view === "board" && (
            <div className="ce-board-wrap">
              <div className="ce-page-head">
                <h1>Board</h1>
                <p>Heart an idea to shortlist it, then move it along with the status pill.</p>
              </div>
              <div className="ce-board">
                {Object.entries(board).map(([col, list]) => (
                  <section key={col} className={`ce-col s-${col.toLowerCase()}`}>
                    <header>
                      <span className={`ce-dot s-${col.toLowerCase()}`} />
                      <h3>{col}</h3>
                      <em>{list.length}</em>
                    </header>
                    {list.length ? (
                      list.map((i) => (
                        <button key={i.id} type="button" className="ce-card-row" onClick={() => open(i.id, list)}>
                          <span className="ce-card-thumb"><IdeaFace idea={i} compact /></span>
                          <span className="ce-card-text">
                            <strong>{i.idea}</strong>
                            <small>{i.kind === "video" ? "Video" : "Image"} · {i.ease} · {i.funnel}</small>
                          </span>
                        </button>
                      ))
                    ) : (
                      <p className="ce-col-empty">{col === "Hearted" ? "Heart ideas in the feed to shortlist them." : "Nothing here yet."}</p>
                    )}
                  </section>
                ))}
              </div>
            </div>
          )}

          {view === "saved" && (
            <div className="ce-saved">
              <div className="ce-page-head">
                <h1>Saved</h1>
                <p>{savedCount ? `${savedCount} ideas you bookmarked` : "Tap the bookmark on any idea to keep it here."}</p>
              </div>
              {kindTabs(savedKind, setSavedKind)}
              {saved.length ? (
                <div className="ce-grid">
                  {saved.map((i) => <Tile key={i.id} idea={i} status={library.statusOf(i.id)} onOpen={() => open(i.id, saved)} />)}
                </div>
              ) : (
                <div className="ce-empty">
                  <Icon name="bookmark" size={30} weight="r" />
                  <strong>Nothing saved{savedKind !== "all" ? ` in ${savedKind}s` : ""} yet</strong>
                  <button type="button" className="ce-btn small" onClick={() => go("home")}>Browse the feed</button>
                </div>
              )}
            </div>
          )}
        </main>

        {/* ---------- right rail (desktop) ---------- */}
        <aside className="ce-right">
          {pick && (
            <div className="ce-today-card" style={{ background: themeFor(pick.theme).colour }}>
              <p>Today's pick</p>
              <h3>{pick.idea}</h3>
              <span>{short(pick.shares)} shares · {short(pick.likes)} likes on the original</span>
              <div className="ce-today-row">
                <button type="button" onClick={() => open(pick.id, [pick])}>Open brief</button>
                <button type="button" className="ghost" onClick={() => share(pick)}>Copy</button>
              </div>
            </div>
          )}

          <div className="ce-side-box">
            <div className="ce-side-head"><h3>Pipeline</h3><button type="button" className="ce-link" onClick={() => go("board")}>Board</button></div>
            <ul className="ce-pipe">
              {STATUSES.map((s) => (
                <li key={s}>
                  <span className={`ce-dot s-${s.toLowerCase()}`} />
                  <span>{s}</span>
                  <strong>{pipeline[s] || 0}</strong>
                </li>
              ))}
            </ul>
          </div>

          <div className="ce-side-box">
            <div className="ce-side-head"><h3>Top pages</h3></div>
            <ol className="ce-creators">
              {topPages.map((p, idx) => {
                const a = avatarFor(p.page);
                return (
                  <li key={p.page}>
                    <span className="ce-rank">{idx + 1}</span>
                    <span className="ce-avatar sm" style={a.style}>{a.initials}</span>
                    <span className="ce-creator-name"><strong>{p.page}</strong><small>{short(p.likes)} likes · {p.count} idea{p.count > 1 ? "s" : ""}</small></span>
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="ce-side-box">
            <div className="ce-side-head"><h3>Jump to</h3></div>
            <div className="ce-side-tags">
              {THEMES.slice(0, 8).map((t) => (
                <button key={t.key} type="button" onClick={() => { setThemeKey(t.key); setView("home"); scrollTop(); }}>{t.label}</button>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* ---------- bottom bar (phones) ---------- */}
      <nav className="ce-bottom" aria-label="Main">
        {NAV.map((n) => (
          <button key={n.key} type="button" className={view === n.key ? "on" : ""} onClick={() => go(n.key)} aria-current={view === n.key ? "page" : undefined}>
            <Icon name={n.icon} size={24} active={view === n.key} />
            <small>{n.label}</small>
          </button>
        ))}
      </nav>

      {openIdea && (
        <IdeaSheet
          idea={openIdea}
          liked={library.isLiked(openIdea.id)}
          saved={library.isSaved(openIdea.id)}
          status={library.statusOf(openIdea.id)}
          note={library.noteOf(openIdea.id)}
          onWatched={mark}
          onLike={(on) => library.toggleLike(openIdea.id, on)}
          onSave={(on) => { library.toggleSave(openIdea.id, on); showToast(on ? "Saved" : "Removed from saved"); }}
          onStatus={(s) => setStatus(openIdea, s)}
          onNote={(t) => { library.setNote(openIdea.id, t); showToast("Note saved"); }}
          onShare={(note) => share(openIdea, note)}
          onClose={() => setOpenId(null)}
          onPrev={prevId ? () => setOpenId(prevId) : null}
          onNext={nextId ? () => setOpenId(nextId) : null}
        />
      )}
      {toast}
    </div>
  );
}
