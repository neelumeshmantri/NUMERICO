const http=require('http'),fs=require('fs'),path=require('path'),{WebSocketServer}=require('ws'),E=require('./public/engine.js');

/* ===== Private play counter. Visible only at /stats?key=ADMIN_KEY ===== */
const TICK=+process.env.TICK_MS||60000,IDLE=+process.env.IDLE_MS||180000; // minutes only count while a game is active: both players connected and a move made in the last 3 minutes
const MIN_PLAY=+process.env.MIN_PLAY_MS||300000; // a game counts as played after this long (default 5 minutes)
const crypto=require('crypto'),RURL=process.env.UPSTASH_REDIS_REST_URL,RTOK=process.env.UPSTASH_REDIS_REST_TOKEN,ADMIN=process.env.ADMIN_KEY,mem={};
const redis=cmds=>fetch(RURL+'/pipeline',{method:'POST',headers:{Authorization:'Bearer '+RTOK},body:JSON.stringify(cmds)}).then(r=>r.json());
function track(ev,mode,by=1){const day=new Date().toISOString().slice(0,10),f=[ev,'d:'+day+':'+ev];if(mode)f.push(mode);
f.forEach(k=>mem[k]=(mem[k]||0)+by);if(ev!=='minutes')console.log('STAT',ev,mode||'');
if(RURL&&RTOK)redis(f.map(k=>['HINCRBY','numerico:stats',k,by])).catch(e=>console.error('stats error',e.message))}
const same=(a,b)=>{const h=x=>crypto.createHash('sha256').update(String(x)).digest();return crypto.timingSafeEqual(h(a),h(b))};
const BASE_MIN=60; // the public total starts at 1 hour
let pc={n:null,t:0}; // cached public total, refreshed at most once a minute
async function played(){if(!RURL||!RTOK)return null;if(Date.now()-pc.t<60000)return pc.n;
try{const [{result}]=await redis([['HGET','numerico:stats','minutes']]);pc={n:(+result||0)+BASE_MIN,t:Date.now()}}catch(e){pc.t=Date.now()-30000}return pc.n}
async function statsPage(r){let d=mem,src='Counted since the server last started. Without a database, counts reset when the server sleeps or restarts.';
if(RURL&&RTOK){try{const [{result}]=await redis([['HGETALL','numerico:stats']]);d={};for(let i=0;i<result.length;i+=2)d[result[i]]=+result[i+1];src='Saved in your database.'}catch(e){src='Database error, so this shows the current server session only.'}}
const g=k=>d[k]||0,days=[...new Set(Object.keys(d).filter(k=>k.startsWith('d:')).map(k=>k.split(':')[1]))].sort().reverse().slice(0,14);
r.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Robots-Tag':'noindex'});
r.end(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Stats</title><body style="font:16px system-ui;max-width:480px;margin:20px auto;padding:0 14px"><h2>Numerico stats</h2><p>Games started: <b>${g('started')}</b><br>Played 5+ minutes: <b>${g('played')}</b><br>Player-minutes: <b>${g('minutes')}</b><br>Games finished: <b>${g('completed')}</b><br>Quick match: ${g('quick')}, private: ${g('private')}, solo: ${g('solo')}</p><table cellpadding="6"><tr><th align="left">Day (UTC)<th>Started<th>Played 5+ min<th>Finished<th>Player-min</tr>${days.map(x=>`<tr><td>${x}<td align="center">${g('d:'+x+':started')}<td align="center">${g('d:'+x+':played')}<td align="center">${g('d:'+x+':completed')}<td align="center">${g('d:'+x+':minutes')}</tr>`).join('')}</table><p style="color:#666">${src}</p><p style="color:#666">Player-minutes count each player separately, so a 20-minute game of two adds 40. The public total adds a 1-hour starting offset to this number.</p></body>`)}
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.jpg':'image/jpeg'};
const srv=http.createServer((q,r)=>{const u=new URL(q.url,'http://x');if(u.pathname==='/api/played')return played().then(n=>{r.writeHead(200,{'Content-Type':'application/json','Cache-Control':'public, max-age=60'});r.end(JSON.stringify({n}))});if(u.pathname==='/stats'){if(!ADMIN||!same(u.searchParams.get('key')||'',ADMIN)){r.writeHead(404);return r.end('Not found')}return statsPage(r)}let f=q.url.split('?')[0];if(f==='/')f='/index.html';
fs.readFile(path.join(__dirname,'public',path.normalize(f)),(e,d)=>{if(e){r.writeHead(404);return r.end('Not found')}
r.writeHead(200,{'Content-Type':types[path.extname(f)]||'text/plain','Cache-Control':/\.(jpg|png)$/.test(f)?'public, max-age=86400':'no-cache'});r.end(d)})});
const wss=new WebSocketServer({server:srv}),rooms={};let waiting=null;
const GRACE=+process.env.GRACE_MS||300000; // how long a dropped player can come back (default 5 minutes)
const send=(w,o)=>w&&w.readyState===1&&w.send(JSON.stringify(o));
const code=()=>{let c;do c=Math.random().toString(36).slice(2,6).toUpperCase();while(rooms[c]);return c};
const tok=()=>crypto.randomBytes(12).toString('hex'); // secret rejoin code for one seat, only ever sent to that player
// each player only receives their own goals until the game is over; the tile bag order is never sent
const hide=(s,i)=>s.over?{...s,bag:[]}:{...s,bag:[],goals:s.goals.map((g,x)=>x===i?g:null)};
const state=(r,i)=>({t:'state',s:hide(r.s,i),you:i,code:r.code,token:r.tok[i],bot:!!r.bot,hints:r.hu?MAX_HINTS-r.hu[i]:MAX_HINTS,scores:[E.score(r.s,0).total,E.score(r.s,1).total]});
const push=r=>{r.p.forEach((w,i)=>send(w,state(r,i)));botTurn(r)};
const start=(r,mode)=>{r.mode=mode||r.mode;r.s=E.newGame();r.counted=false;r.played=false;r.last=Date.now();r.hu=[0,0];r.hs=[-1,-1];r.hc=[null,null];r.step=0;const gid=r.gid=(r.gid||0)+1;track('started',r.mode);
// counts once if this same game is still running after MIN_PLAY, finished or not
setTimeout(()=>{if(rooms[r.code]===r&&r.gid===gid&&!r.played){r.played=true;track('played')}},MIN_PLAY);push(r)};
function destroy(r,msg,skip){clearTimeout(r.kill);clearTimeout(r.bt);r.p.forEach(w=>{if(w){w.room=null;if(msg&&w!==skip)send(w,msg)}});delete rooms[r.code]}
function leave(ws){if(waiting===ws)waiting=null;const r=ws.room;if(!r)return;ws.room=null;destroy(r,{t:'left'},ws)}
/* ===== Computer opponent: seat 1 of a solo room. It plays with the same helper the Hint button uses, with some deliberate slips. ===== */
const MAX_HINTS=+process.env.MAX_HINTS||3; // hints each player gets per game, counted here so a reload can't refill them
const BOT_MS=+process.env.BOT_MS||1100;
function botMove(r){const s=r.s,h=E.hint(s,1);if(!h)return;const dumb=Math.random()<(r.level==='easy'?.6:.12),pick=a=>a[Math.floor(Math.random()*a.length)];let m;
if(s.phase==='place')m=dumb?{type:'place',tile:pick(s.hands[1]).id,cell:pick(E.INNER.filter(k=>E.isFree(s,1,k)))}:{type:'place',tile:h.tile,cell:h.cell};
else m=dumb?{type:'take',tile:pick(s.market).id}:{type:'take',tile:h.tile};
const n=E.move(s,m,1);if(n){r.s=n;r.step++;r.last=Date.now();if(n.over&&!r.counted){r.counted=true;track('completed')}push(r)}}
function botTurn(r){clearTimeout(r.bt);if(r.bot&&r.s&&!r.s.over&&r.s.turn===1&&rooms[r.code]===r)r.bt=setTimeout(()=>{if(rooms[r.code]===r&&r.s&&!r.s.over&&r.s.turn===1)botMove(r)},BOT_MS)}
wss.on('connection',ws=>{
ws.on('message',raw=>{let m;try{m=JSON.parse(raw)}catch{return}
if(m.t==='create'){leave(ws);const c=code();rooms[c]={code:c,p:[ws],tok:[tok(),tok()],s:null};ws.room=rooms[c];send(ws,{t:'wait',code:c})}
else if(m.t==='join'){const r=rooms[String(m.code||'').trim().toUpperCase()];
if(!r||r.p.length>1||r.p.includes(ws))return send(ws,{t:'err',msg:'Game not found, or it already has two players.'});
leave(ws);r.p.push(ws);ws.room=r;start(r,'private')}
else if(m.t==='quick'){leave(ws);if(waiting&&waiting!==ws&&waiting.readyState===1){const c=code(),r=rooms[c]={code:c,p:[waiting,ws],tok:[tok(),tok()],s:null};waiting.room=ws.room=r;waiting=null;start(r,'quick')}
else{waiting=ws;send(ws,{t:'wait',code:null})}}
else if(m.t==='solo'){leave(ws);const c=code(),r=rooms[c]={code:c,p:[ws,null],tok:[tok(),tok()],s:null,bot:true,level:m.level==='easy'?'easy':'normal'};ws.room=r;start(r,'solo')}
else if(m.t==='rejoin'){const r=rooms[String(m.code||'').trim().toUpperCase()],i=r&&r.s?r.tok.findIndex(t=>same(t,m.token||'')):-1;
if(i<0)return send(ws,{t:'err',code:'gone',msg:'That game has ended.'});
const old=r.p[i];if(old&&old!==ws){old.room=null;old.close()} // same player opened a second tab: the newest one takes over
r.p[i]=ws;ws.room=r;send(ws,state(r,i));send(r.p[1-i],{t:'opp',online:true});if(r.bot||(r.p[0]&&r.p[1]))clearTimeout(r.kill)}
else if(m.t==='hint'&&ws.room&&ws.room.s&&!ws.room.s.over){const r=ws.room,i=r.p.indexOf(ws);if(i<0||r.s.turn!==i)return;
if(r.hs[i]!==r.step){if(r.hu[i]>=MAX_HINTS)return send(ws,{t:'hint',none:true,left:0});r.hu[i]++;r.hs[i]=r.step;r.hc[i]=E.hint(r.s,i)} // asking again in the same step is free
send(ws,{t:'hint',hint:r.hc[i],left:MAX_HINTS-r.hu[i]})}
else if(m.t==='leave')leave(ws);
else if(m.t==='move'&&ws.room&&ws.room.s){const r=ws.room,n=E.move(r.s,m.m,r.p.indexOf(ws));
if(n){r.s=n;r.step++;r.last=Date.now();if(n.over&&!r.counted){r.counted=true;track('completed')}push(r)}else send(ws,{t:'err',msg:'That move isn’t allowed.'})}
else if(m.t==='again'&&ws.room&&ws.room.s&&ws.room.s.over&&(ws.room.bot?ws.room.p[0]:ws.room.p[0]&&ws.room.p[1]))start(ws.room)});
ws.on('close',()=>{if(waiting===ws)waiting=null;const r=ws.room;if(!r)return;ws.room=null;const i=r.p.indexOf(ws);if(i<0)return;
if(!r.s)return destroy(r); // nobody had joined yet, nothing to hold open
r.p[i]=null;send(r.p[1-i],{t:'opp',online:false});clearTimeout(r.kill);r.kill=setTimeout(()=>destroy(r,{t:'left'}),GRACE)})});
setInterval(()=>{for(const r of Object.values(rooms))if(r.s&&!r.s.over&&(r.bot?r.p[0]:r.p[0]&&r.p[1])&&Date.now()-r.last<IDLE)track('minutes',null,r.bot?1:2)},TICK) // each human player's minute counts: +2 per minute for two people, +1 for a solo game against the computer;
setInterval(()=>wss.clients.forEach(w=>w.ping()),25000); // keeps connections alive behind hosting proxies
srv.listen(process.env.PORT||3000,'0.0.0.0',()=>console.log('Numerico running on port '+(process.env.PORT||3000)));
