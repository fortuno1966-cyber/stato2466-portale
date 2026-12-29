'use strict';
// State 2466 — secure proxy for Whiteout Stats. Keep the API key on Render only.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const PORT = Number(process.env.PORT || 8080);
const KEY = process.env.WHITEOUT_STATS_API_KEY || '';
const BASE = 'https://api.whiteoutstats.com/v1';
const STATE_ID = 2466;
const cache = new Map();
const MIME = {
  '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8', '.png':'image/png', '.jpg':'image/jpeg',
  '.jpeg':'image/jpeg', '.svg':'image/svg+xml', '.ico':'image/x-icon',
  '.webp':'image/webp', '.txt':'text/plain; charset=utf-8'
};
function send(res, status, body, type='application/json; charset=utf-8') {
  res.writeHead(status, {'Content-Type':type, 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff', 'Referrer-Policy':'strict-origin-when-cross-origin'});
  res.end(type.startsWith('application/json') ? JSON.stringify(body) : body);
}
function fail(status, code, message, details=null) {
  const e = new Error(message); e.status=status; e.code=code; e.details=details; return e;
}
async function upstream(url, ttl=120000) {
  if (!KEY) throw fail(503, 'API_KEY_MISSING', 'La chiave Whiteout Stats non è configurata sul server.');
  const now=Date.now(), hit=cache.get(url);
  if (hit && now-hit.at < ttl) return hit.body;
  const response=await fetch(BASE+url, {
    headers:{'Authorization':`Bearer ${KEY}`, 'Accept':'application/json'},
    signal:AbortSignal.timeout(65000)
  });
  const raw=await response.text();
  let body; try { body=JSON.parse(raw); } catch { body={message:raw.slice(0,1000)}; }
  if (!response.ok && response.status!==202) {
    const code=body?.error || body?.code || `UPSTREAM_HTTP_${response.status}`;
    throw fail(response.status, code, body?.message || body?.detail || `Errore dalla fonte dati (${response.status}).`, body);
  }
  // Do not cache queued/running responses: the next request must be able to see the completed refresh.
  const pending=['queued','running','skipped'].includes(body?.refresh) || body?.pending===true || response.status===202;
  if (!pending) cache.set(url,{at:now,body});
  return body;
}
function jsonError(res,e) {
  const status=Number(e.status)||502;
  send(res,status,{ok:false, code:e.code||e.message||'UPSTREAM_ERROR', message:e.message||'Errore temporaneo del servizio dati.', details:e.details||null});
}
function safeTag(value) { return /^[A-Za-z0-9_-]{1,16}$/.test(value); }
const server=http.createServer(async(req,res)=>{
  const u=new URL(req.url,'http://localhost');
  try {
    if (req.method!=='GET') return send(res,405,{ok:false,code:'METHOD_NOT_ALLOWED',message:'Sono supportate solo richieste GET.'});
    if (u.pathname==='/api/health') {
      if (!KEY) return send(res,200,{ok:true,apiConfigured:false,apiValid:false,state:STATE_ID,provider:'Whiteout Stats'});
      try { await upstream('/usage',30000); return send(res,200,{ok:true,apiConfigured:true,apiValid:true,state:STATE_ID,provider:'Whiteout Stats'}); }
      catch (e) { return send(res,200,{ok:true,apiConfigured:true,apiValid:false,apiError:e.code||'API_KEY_INVALID',state:STATE_ID,provider:'Whiteout Stats'}); }
    }
    // Multi-state intelligence endpoints. State IDs are strictly numeric and bounded.
    const stateRoute=u.pathname.match(/^\/api\/states\/(\d+)(?:\/(.*))?$/);
    if (stateRoute) {
      const kid=Number(stateRoute[1]), tail=stateRoute[2]||'';
      if (!Number.isInteger(kid) || kid<1 || kid>9999) throw fail(400,'INVALID_STATE_ID','ID Stato non valido.');
      if (!tail) return send(res,200,await upstream(`/states/${kid}`,180000));
      if (tail==='svs') return send(res,200,await upstream(`/states/${kid}/svs`,60000));
      if (tail==='svs/scores') return send(res,200,await upstream(`/states/${kid}/svs/scores`,30000));
      if (tail==='svs/ranks') {
        const type=u.searchParams.get('type')||'players', phase=u.searchParams.get('phase')||'overall', scope=u.searchParams.get('scope')||'state';
        if (!['players','alliances'].includes(type)) throw fail(400,'INVALID_SVS_TYPE','Tipo classifica SvS non valido.');
        if (!/^(overall|day_[1-5])$/.test(phase)) throw fail(400,'INVALID_SVS_PHASE','Fase SvS non valida.');
        if (!['state','pair'].includes(scope)) throw fail(400,'INVALID_SVS_SCOPE','Ambito classifica SvS non valido.');
        const limit=Math.min(100,Math.max(1,Number.parseInt(u.searchParams.get('limit')||'100',10)||100));
        return send(res,200,await upstream(`/states/${kid}/svs/ranks?type=${type}&phase=${phase}&scope=${scope}&limit=${limit}`,30000));
      }
      if (tail==='svs/history') return send(res,200,await upstream(`/states/${kid}/svs/history`,600000));
      if (tail==='facilities') return send(res,200,await upstream(`/states/${kid}/facilities`,120000));
      const facilityDetail=tail.match(/^facilities\/(\d+)$/);
      if (facilityDetail) { const id=Number(facilityDetail[1]); if(id<22||id>95) throw fail(400,'INVALID_FACILITY','ID struttura non valido.'); return send(res,200,await upstream(`/states/${kid}/facilities/${id}?wait=5`,60000)); }
      if (tail==='events') return send(res,200,await upstream(`/states/${kid}/events`,300000));
      if (tail==='ranks') {
        const board=u.searchParams.get('board')||'personal_power';
        if (!/^[a-z0-9_]{2,40}$/i.test(board)) throw fail(400,'INVALID_BOARD','Classifica richiesta non valida.');
        const limit=Math.min(100,Math.max(1,Number.parseInt(u.searchParams.get('limit')||'100',10)||100));
        return send(res,200,await upstream(`/states/${kid}/ranks?board=${encodeURIComponent(board)}&limit=${limit}`,180000));
      }
      const allianceStats=tail.match(/^alliances\/([^/]+)\/stats$/);
      if (allianceStats) { const tag=decodeURIComponent(allianceStats[1]); if(!safeTag(tag)) throw fail(400,'INVALID_ALLIANCE_TAG','Tag alleanza non valido.'); return send(res,200,await upstream(`/alliances/${kid}/${encodeURIComponent(tag)}/stats`,60000)); }
      const a=tail.match(/^alliances\/([^/]+)$/);
      if (a) {
        const tag=decodeURIComponent(a[1]);
        if (!safeTag(tag)) throw fail(400,'INVALID_ALLIANCE_TAG','Tag alleanza non valido.');
        return send(res,200,await upstream(`/alliances/${kid}/${encodeURIComponent(tag)}?include=info,roster&wait=20`,60000));
      }
      const playerStats=tail.match(/^players\/(\d+)\/stats$/);
      if (playerStats) { const idType=u.searchParams.get('id_type')||'chief_id'; if(!['chief_id','uid'].includes(idType)) throw fail(400,'INVALID_ID_TYPE','Tipo ID giocatore non valido.'); const q=new URLSearchParams(); if(idType==='uid')q.set('id_type','uid'); q.set('wait','20'); return send(res,200,await upstream(`/players/${playerStats[1]}/stats?${q.toString()}`,60000)); }
      const pl=tail.match(/^players\/(\d+)$/);
      if (pl) {
        const idType=u.searchParams.get('id_type')||'chief_id';
        if (!['chief_id','uid'].includes(idType)) throw fail(400,'INVALID_ID_TYPE','Tipo ID giocatore non valido.');
        const include=u.searchParams.get('include')||'base,heroes,ranks,chief_gear,troops';
        const allowed=new Set(['base','heroes','ranks','chief_gear','troops']);
        const parts=include.split(',').map(x=>x.trim()).filter(Boolean);
        if (!parts.length||parts.some(x=>!allowed.has(x))) throw fail(400,'INVALID_INCLUDE','Sezioni profilo richieste non valide.');
        const q=new URLSearchParams({include:parts.join(','),wait:'20'}); if(idType==='uid')q.set('id_type','uid');
        return send(res,200,await upstream(`/players/${pl[1]}?${q.toString()}`,60000));
      }
      throw fail(404,'UNKNOWN_STATE_ENDPOINT','Endpoint Intelligence non riconosciuto.');
    }
    if (u.pathname==='/api/state') return send(res,200,await upstream(`/states/${STATE_ID}`,180000));
    if (u.pathname==='/api/alliance-ranks' || u.pathname==='/api/ranks') {
      const fallback=u.pathname.endsWith('alliance-ranks')?'alliance_power':'personal_power';
      const board=u.searchParams.get('board')||fallback;
      if (!/^[a-z0-9_]{2,40}$/i.test(board)) throw fail(400,'INVALID_BOARD','Classifica richiesta non valida.');
      const limit=Math.min(100,Math.max(1,Number.parseInt(u.searchParams.get('limit')||'50',10)||50));
      return send(res,200,await upstream(`/states/${STATE_ID}/ranks?board=${encodeURIComponent(board)}&limit=${limit}`,180000));
    }
    if (u.pathname==='/api/facilities') return send(res,200,await upstream(`/states/${STATE_ID}/facilities`,120000));
    if (u.pathname==='/api/svs-history') return send(res,200,await upstream(`/states/${STATE_ID}/svs/history`,600000));
    if (u.pathname==='/api/usage') return send(res,200,await upstream('/usage',30000));
    const facility=u.pathname.match(/^\/api\/facilities\/(\d+)$/);
    if (facility) { const id=Number(facility[1]); if(id<22||id>95) throw fail(400,'INVALID_FACILITY','ID struttura non valido.'); return send(res,200,await upstream(`/states/${STATE_ID}/facilities/${id}?wait=5`,60000)); }
    const alliance=u.pathname.match(/^\/api\/alliances\/([^/]+)$/);
    if (alliance) {
      const tag=decodeURIComponent(alliance[1]);
      if (!safeTag(tag)) throw fail(400,'INVALID_ALLIANCE_TAG','Tag alleanza non valido.');
      return send(res,200,await upstream(`/alliances/${STATE_ID}/${encodeURIComponent(tag)}?include=info,roster&wait=20`,60000));
    }
    // ENEMY HUNT bulk lookup: max 50 verified numeric IDs per request.
    if (u.pathname==='/api/players') {
      const rawIds=u.searchParams.get('ids')||'';
      const ids=rawIds.split(',').map(x=>x.trim()).filter(Boolean);
      if (!ids.length || ids.length>50 || ids.some(x=>!/^\d{1,24}$/.test(x))) throw fail(400,'INVALID_PLAYER_IDS','Inserisci da 1 a 50 ID numerici validi.');
      // Whiteout Stats bulk lookup supports ids, include, id_type and wait.
      // UID and chief_id are distinct identifiers and must never be conflated.
      const idType=u.searchParams.get('id_type')||'chief_id';
      if (!['chief_id','uid'].includes(idType)) throw fail(400,'INVALID_ID_TYPE','Tipo ID giocatore non valido.');
      const q=new URLSearchParams({ids:ids.join(','),include:'base',wait:'20'});
      if (idType==='uid') q.set('id_type','uid');
      return send(res,200,await upstream(`/players?${q.toString()}`,60000));
    }
    const player=u.pathname.match(/^\/api\/players\/(\d+)$/);
    if (player) {
      const idType=u.searchParams.get('id_type')||'chief_id';
      if (!['chief_id','uid'].includes(idType)) throw fail(400,'INVALID_ID_TYPE','Tipo ID giocatore non valido.');
      const include=u.searchParams.get('include')||'base,heroes,ranks,chief_gear,troops';
      const allowed=new Set(['base','heroes','ranks','chief_gear','troops']);
      const parts=include.split(',').map(s=>s.trim()).filter(Boolean);
      if (!parts.length || parts.some(s=>!allowed.has(s))) throw fail(400,'INVALID_INCLUDE','Sezioni profilo richieste non valide.');
      const query=new URLSearchParams({include:parts.join(','),wait:'20'});
      if (idType==='uid') query.set('id_type','uid');
      return send(res,200,await upstream(`/players/${player[1]}?${query.toString()}`,60000));
    }
    const requested=u.pathname==='/'?'index.html':decodeURIComponent(u.pathname.slice(1));
    const root=path.resolve(__dirname), file=path.resolve(root,requested);
    if (file!==root && !file.startsWith(root+path.sep)) return send(res,403,'Forbidden','text/plain; charset=utf-8');
    if (!fs.existsSync(file) || !fs.statSync(file).isFile()) return send(res,404,'Not found','text/plain; charset=utf-8');
    return send(res,200,fs.readFileSync(file),MIME[path.extname(file).toLowerCase()]||'application/octet-stream');
  } catch(e) { return jsonError(res,e); }
});
server.listen(PORT,'0.0.0.0',()=>console.log(`State ${STATE_ID} portal listening on ${PORT}`));
server.on('clientError',(_err,socket)=>socket.end('HTTP/1.1 400 Bad Request\r\n\r\n'));
