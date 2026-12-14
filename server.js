// State 2466 Community Portal — backend proxy
// Requires Node.js 18+ and a Whiteout Stats API key.
// Keep the API key on the server: never put it in index.html or browser JavaScript.
const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = Number(process.env.PORT || 8080);
const API_KEY = process.env.WHITEOUT_STATS_API_KEY || "";
const API_BASE = "https://api.whiteoutstats.com/v1";
const STATE_ID = 2466;
const ALLIANCES = {
  AIX: "Apex",
  NRT: "The North",
  RFA: "Risen from Ashes",
  IMT: "MisfitToys"
};
const cache = new Map();
const TTL = 5 * 60 * 1000;

function send(res, status, data, type="application/json; charset=utf-8") {
  res.writeHead(status, {"Content-Type": type, "Cache-Control":"no-store", "Access-Control-Allow-Origin":"*"});
  res.end(type.startsWith("application/json") ? JSON.stringify(data) : data);
}
async function api(url) {
  if (!API_KEY) throw Object.assign(new Error("API_KEY_MISSING"), {status:503});
  const now = Date.now(), old = cache.get(url);
  if (old && now-old.time < TTL) return old.data;
  const r = await fetch(API_BASE + url, {
    headers: {"Authorization": "Bearer " + API_KEY, "Accept":"application/json"},
    signal: AbortSignal.timeout(70000)
  });
  const body = await r.text();
  let data; try { data = JSON.parse(body); } catch { data = {message:body}; }
  if (!r.ok) throw Object.assign(new Error(data.message || data.error || ("API_HTTP_"+r.status)), {status:r.status, data});
  cache.set(url, {time:now, data});
  return data;
}
function routeError(err) {
  if (err.message === "API_KEY_MISSING") return {status:503, body:{ok:false, code:"API_KEY_MISSING", message:"Collegamento dati non configurato. Inserisci WHITEOUT_STATS_API_KEY sul server."}};
  return {status:err.status || 502, body:{ok:false, code:err.data?.error || err.message || "UPSTREAM_ERROR", message:err.message || "Errore nella fonte dati", details:err.data || null}};
}
const mime = {".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".png":"image/png",".jpg":"image/jpeg",".svg":"image/svg+xml",".ico":"image/x-icon"};
const root = __dirname;

http.createServer(async (req,res) => {
  const u = new URL(req.url, "http://localhost");
  try {
    if (u.pathname === "/api/health") return send(res,200,{ok:true,apiConfigured:!!API_KEY,state:STATE_ID,alliances:Object.keys(ALLIANCES)});
    if (u.pathname === "/api/state") return send(res,200,await api(`/states/${STATE_ID}`));
    if (u.pathname === "/api/ranks") {
      const board = u.searchParams.get("board") || "personal_power";
      const limit = Math.min(100, Math.max(1, Number(u.searchParams.get("limit") || 50)));
      return send(res,200,await api(`/states/${STATE_ID}/ranks?board=${encodeURIComponent(board)}&limit=${limit}`));
    }
    const a = u.pathname.match(/^\/api\/alliances\/([A-Za-z0-9]+)$/);
    if (a) {
      const tag = a[1];
      if (!ALLIANCES[tag]) return send(res,404,{ok:false,message:"Alleanza non prevista nel portale"});
      return send(res,200,await api(`/alliances/${STATE_ID}/${tag}?include=info,roster&wait=20`));
    }
    const p = u.pathname.match(/^\/api\/players\/(\d+)$/);
    if (p) {
      const include = u.searchParams.get("include") || "base,heroes,ranks,chief_gear,troops";
      return send(res,200,await api(`/players/${p[1]}?include=${encodeURIComponent(include)}`));
    }
    let file = u.pathname === "/" ? "index.html" : decodeURIComponent(u.pathname.slice(1));
    const full = path.resolve(root, file);
    if (!full.startsWith(root) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) return send(res,404,"Not found","text/plain");
    send(res,200,fs.readFileSync(full),mime[path.extname(full)] || "application/octet-stream");
  } catch(err) {
    const e = routeError(err); send(res,e.status,e.body);
  }
}).listen(PORT, () => console.log(`State 2466 portal on http://localhost:${PORT}`));
