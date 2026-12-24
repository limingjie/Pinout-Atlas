// Safe storage (audit #7): the ONE way any code in the app
// touches Web Storage. Browsers and contexts that block storage
// (blocked cookies, some private modes, sandboxed embeds) make
// even READING window.localStorage throw, and several call sites
// run at module/startup time — the splitter's panelW read, the
// Read-Only startup read, the theme picker's first apply — so one
// throw killed the whole module graph and the page sat on
// "Loading…" forever. Every access below is wrapped: a blocked
// store reads as null and writes/removes are silent no-ops, so
// the site loads and works in-session; persistence simply does
// not happen, exactly like a browser with storage full/blocked
// should behave. (The pre-paint inline script in index.html
// cannot import modules; it keeps its own tiny try/catch.)
const area = session => {
  try { return session ? window.sessionStorage : window.localStorage; }
  catch { return null; }
};
export const storeGet = (key, session = false) => {
  try { return area(session)?.getItem(key) ?? null; } catch { return null; }
};
export const storeSet = (key, value, session = false) => {
  try { area(session)?.setItem(key, value); } catch {}
};
export const storeRemove = (key, session = false) => {
  try { area(session)?.removeItem(key); } catch {}
};
