// State 2466 Community Portal — secure Whiteout Stats proxy
// Keep WHITEOUT_STATS_API_KEY only in Render environment variables.
const http=require('http'),fs=require('fs'),path=require('path');
const PORT=Number(process.env.PORT||8080),KEY=process.env.WHITEOUT_STATS_API_KEY||'',BASE='https://api.whiteoutstats.com/v1',KID=2466;
const cache=new Map();
function send(res,status,data,type='application/json; charset=utf-8'){res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(type.startsWith('application/json')?JSON.stringify(data):data)}
async function api(url,ttl=120000){if(!KEY)throw Object.assign(new Error('API_KEY_MISSING'),{status:503});const now=Date.now(),old=cache.get(url);if(old&&now-old.at<ttl)return old.data;const r=await fetch(BASE+url,{headers:{Authorization:'Bearer '+KEY,Accept:'application/json'},signal:AbortSignal.timeout(75000)});const raw=await r.text();let data;try{data=JSON.parse(raw)}catch{data={message:raw}}if(!r.ok&&r.status!==202)throw Object.assign(new Error(data.message||data.error||`API_HTTP_${r.status}`),{status:r.status,data});if(!['queued','running','skipped'].includes(data.refresh)&&!data.pending)cache.set(url,{at:now,data});return data}
function err(res,e){send(res,e.status||502,{ok:false,code:e.data?.error||e.message||'UPSTREAM_ERROR',message:e.message||'Errore nella fonte dati',details:e.data||null})}
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.ico':'image/x-icon'};
http.createServer(async(req,res)=>{const u=new URL(req.url,'http://localhost');try{
 if(u.pathname==='/api/health')return send(res,200,{ok:true,apiConfigured:!!KEY,state:KID});
 if(u.pathname==='/api/state')return send(res,200,await api(`/states/${KID}`,300000));
 if(u.pathname==='/api/alliance-ranks'||u.pathname==='/api/ranks') {const board=u.searchParams.get('board')||(u.pathname.endsWith('alliance-ranks')?'alliance_power':'personal_power');const limit=Math.min(100,Math.max(1,Number(u.searchParams.get('limit')||20)));return send(res,200,await api(`/states/${KID}/ranks?board=${encodeURIComponent(board)}&limit=${limit}`,300000));}
 const a=u.pathname.match(/^\/api\/alliances\/([A-Za-z0-9]+)$/);if(a){const tag=a[1];return send(res,200,await api(`/alliances/${KID}/${encodeURIComponent(tag)}?include=info,roster&wait=20`,60000));}
 const p=u.pathname.match(/^\/api\/players\/(\d+)$/);if(p){const inc=u.searchParams.get('include')||'base,heroes,ranks,chief_gear,troops';return send(res,200,await api(`/players/${p[1]}?include=${encodeURIComponent(inc)}&wait=20`,60000));}
 const file=u.pathname==='/'?'index.html':decodeURIComponent(u.pathname.slice(1));const full=path.resolve(__dirname,file);if(!full.startsWith(__dirname)||!fs.existsSync(full)||fs.statSync(full).isDirectory())return send(res,404,'Not found','text/plain');return send(res,200,fs.readFileSync(full),mime[path.extname(full)]||'application/octet-stream');
 }catch(e){err(res,e)}}).listen(PORT,()=>console.log(`State ${KID} portal listening on ${PORT}`));
