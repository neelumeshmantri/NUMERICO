const http=require('http'),fs=require('fs'),path=require('path'),{WebSocketServer}=require('ws'),E=require('./public/engine.js');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8'};
const srv=http.createServer((q,r)=>{let f=q.url.split('?')[0];if(f==='/')f='/index.html';
fs.readFile(path.join(__dirname,'public',path.normalize(f)),(e,d)=>{if(e){r.writeHead(404);return r.end('Not found')}
r.writeHead(200,{'Content-Type':types[path.extname(f)]||'text/plain'});r.end(d)})});
const wss=new WebSocketServer({server:srv}),rooms={};let waiting=null;
const send=(w,o)=>w&&w.readyState===1&&w.send(JSON.stringify(o));
const code=()=>{let c;do c=Math.random().toString(36).slice(2,6).toUpperCase();while(rooms[c]);return c};
// each player only receives their own goals until the game is over; the tile bag order is never sent
const hide=(s,i)=>s.over?{...s,bag:[]}:{...s,bag:[],goals:s.goals.map((g,x)=>x===i?g:null)};
const push=r=>r.p.forEach((w,i)=>send(w,{t:'state',s:hide(r.s,i),you:i,code:r.code}));
const start=r=>{r.s=E.newGame();push(r)};
function leave(ws){if(waiting===ws)waiting=null;const r=ws.room;if(!r)return;ws.room=null;
r.p.forEach(w=>{if(w!==ws){send(w,{t:'left'});w.room=null}});delete rooms[r.code]}
wss.on('connection',ws=>{
ws.on('message',raw=>{let m;try{m=JSON.parse(raw)}catch{return}
if(m.t==='create'){leave(ws);const c=code();rooms[c]={code:c,p:[ws],s:null};ws.room=rooms[c];send(ws,{t:'wait',code:c})}
else if(m.t==='join'){const r=rooms[String(m.code||'').trim().toUpperCase()];
if(!r||r.p.length>1||r.p.includes(ws))return send(ws,{t:'err',msg:'Game not found, or it already has two players.'});
leave(ws);r.p.push(ws);ws.room=r;start(r)}
else if(m.t==='quick'){leave(ws);if(waiting&&waiting!==ws&&waiting.readyState===1){const c=code(),r=rooms[c]={code:c,p:[waiting,ws],s:null};waiting.room=ws.room=r;waiting=null;start(r)}
else{waiting=ws;send(ws,{t:'wait',code:null})}}
else if(m.t==='move'&&ws.room&&ws.room.s){const r=ws.room,n=E.move(r.s,m.m,r.p.indexOf(ws));
if(n){r.s=n;push(r)}else send(ws,{t:'err',msg:'That move isn’t allowed.'})}
else if(m.t==='again'&&ws.room&&ws.room.s&&ws.room.s.over&&ws.room.p.length===2)start(ws.room)});
ws.on('close',()=>leave(ws))});
setInterval(()=>wss.clients.forEach(w=>w.ping()),25000); // keeps connections alive behind hosting proxies
srv.listen(process.env.PORT||3000,'0.0.0.0',()=>console.log('Numerico running on port '+(process.env.PORT||3000)));
