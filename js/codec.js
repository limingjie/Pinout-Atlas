// Falstad-style URL sharing: #p1.<base64url(deflate-raw(JSON))>
// No persistence — the link is the file.
const b64url = buf => btoa(String.fromCharCode(...new Uint8Array(buf)))
  .replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const unb64url = s => Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")), c => c.charCodeAt(0));

async function pipe(bytes, stream) {
  const out = await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer();
  return out;
}
export async function encodeState(state) {
  const json = new TextEncoder().encode(JSON.stringify(state));
  if (typeof CompressionStream !== "undefined") {
    const packed = await pipe(json, new CompressionStream("deflate-raw"));
    return "p1." + b64url(packed);
  }
  return "p0." + b64url(json);
}
export async function decodeState(fragment) {
  const m = /^#?(p[01])\.([A-Za-z0-9\-_]+)$/.exec(fragment.trim());
  if (!m) throw new Error("not a pinout link");
  const bytes = unb64url(m[2]);
  const json = m[1] === "p1"
    ? await pipe(bytes, new DecompressionStream("deflate-raw"))
    : bytes;
  const state = JSON.parse(new TextDecoder().decode(json));
  if (!state || !Array.isArray(state.pins) || !state.part) throw new Error("bad pinout data");
  return state;
}
