/* Numerico rules engine. No DOM code. State is plain JSON. Runs on the server (authoritative) and in the browser (display only). */
(function(){
const C=['#e5483b','#f2c230','#8fd14f','#3cc9d6'],T=['Whole','Irrational','Negative','Decimal'];
const D=[[1,0],[-1,0],[0,1],[0,-1],[1,-1],[-1,1]],K=(q,r)=>q+','+r,rnd=n=>Math.floor(Math.random()*n);
const dist=(q,r)=>Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r));
const ALL=[];for(let q=-4;q<=4;q++)for(let r=-4;r<=4;r++)if(dist(q,r)<=4)ALL.push([q,r]);
const INNER=ALL.filter(([q,r])=>dist(q,r)<=3).map(([q,r])=>K(q,r)),BORDER={};
ALL.filter(([q,r])=>dist(q,r)==4).forEach(([q,r],i)=>BORDER[K(q,r)]={c:(i+(i>>2))%4,t:(i*3+(i>>1))%4});
const POS=[[[0,0],[2,-1],[-2,1]],[[-1,-1],[2,-2],[0,2]],[[1,-2],[-2,0],[1,1]],[[0,0],[-1,2],[1,-2]]];
const isP=n=>n>1&&![...Array(Math.max(0,Math.floor(Math.sqrt(n))-1))].some((_,i)=>n%(i+2)==0);
const GOALS=[
{n:'Prime numbers',d:'Natural numbers divisible only by 1 and themselves, like 2, 17, 53. The number 1 is not prime.',f:isP},
{n:'Fibonacci numbers',d:'Each number is the sum of the two before it: 1, 2, 3, 5, 8, 13, 21, 34, 55, 89.',f:n=>[1,2,3,5,8,13,21,34,55,89].includes(n)},
{n:'Harshad numbers',d:'Divisible by the sum of their own digits. Example: 18 ÷ (1+8) = 2.',f:n=>n>0&&n%[...''+n].reduce((a,b)=>a+ +b,0)==0},
{n:'Perfect squares',d:'A whole number multiplied by itself, like 9, 16, 49.',f:n=>Number.isInteger(Math.sqrt(n))},
{n:'Triangular numbers',d:'Dots that stack into a triangle: 1, 3, 6, 10, 15, 21 (1+2+3+…).',f:n=>Number.isInteger((Math.sqrt(8*n+1)-1)/2)},
{n:'Composite numbers',d:'Numbers with more than two factors, so not prime: 4, 9, 15, 21.',f:n=>n>1&&!isP(n)}];
const shuf=a=>{for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
function mkBag(){const b=[];for(let k=0;k<148;k++){const c=k%4,t=Math.floor(k/4)%4;let n,l;
if(t==0){n=1+rnd(99);l=''+n}else if(t==1){do n=2+rnd(98);while(Number.isInteger(Math.sqrt(n)));l='√'+n}
else if(t==2){n=1+rnd(99);l='−'+n}else{const w=1+rnd(99),f=1+rnd(9);l=w+'.'+f;n=Math.round(w+f/10)}
b.push({id:k,c,t,n,l})}return shuf(b)}
function newGame(){const bag=mkBag(),g=shuf(GOALS.map((_,i)=>i)),d=()=>bag.pop();
return{boards:[{},{}],hands:[[d(),d()],[d(),d()]],market:[d(),d(),d()],bag,pos:[rnd(4),rnd(4)],goals:[g.slice(0,3),g.slice(3,6)],turn:0,phase:'place',over:false}}
const posKeys=(s,p)=>POS[s.pos[p]].map(([a,b])=>K(a,b));
const isFree=(s,p,k)=>INNER.includes(k)&&!posKeys(s,p).includes(k)&&!s.boards[p][k];
const full=(s,p)=>INNER.every(k=>!isFree(s,p,k));
/* move(state, move, who): who = seat 0 or 1. Returns the new state, or null if the move is illegal. */
function move(s,m,who){if(!m||(who!==0&&who!==1))return null;s=structuredClone(s);
if(m.type=='swap'){const g=s.goals[who],a=m.a,b=m.b;if(![0,1,2].includes(a)||![0,1,2].includes(b))return null;[g[a],g[b]]=[g[b],g[a]];return s}
if(s.over||who!==s.turn)return null;const p=who;
if(m.type=='place'&&s.phase=='place'){const h=s.hands[p],i=h.findIndex(t=>t.id==m.tile);if(i<0||!isFree(s,p,m.cell))return null;
s.boards[p][m.cell]=h.splice(i,1)[0];if(full(s,0)&&full(s,1)){s.over=true;return s}s.phase='take';return s}
if(m.type=='take'&&s.phase=='take'){const i=s.market.findIndex(t=>t.id==m.tile);if(i<0)return null;
s.hands[p].push(s.market.splice(i,1)[0]);if(s.bag.length)s.market.push(s.bag.pop());s.turn=1-p;s.phase='place';return s}
return null}
const cellAt=(s,p,k)=>s.boards[p][k]||BORDER[k];
function groups(s,p,key){let tot=0;const seen={};for(const [q,r] of ALL){const k=K(q,r),a=cellAt(s,p,k);if(!a||seen[k])continue;
let n=0,st=[k];seen[k]=1;while(st.length){const [xq,xr]=st.pop().split(',').map(Number);n++;
for(const [dq,dr] of D){const y=K(xq+dq,xr+dr),b=cellAt(s,p,y);if(b&&!seen[y]&&b[key]==a[key]){seen[y]=1;st.push(y)}}}tot+=Math.floor(n/3)}return tot}
function score(s,p){const col=groups(s,p,'c'),num=groups(s,p,'t');let gl=0;
POS[s.pos[p]].forEach(([a,b],i)=>{if(s.goals[p]&&D.every(([dq,dr])=>{const t=s.boards[p][K(a+dq,b+dr)];return t&&GOALS[s.goals[p][i]].f(t.n)}))gl++});
return{col,num,gl,total:col*10+num*15+gl*30}}
const adj=k=>{const [q,r]=k.split(',').map(Number);return D.map(([a,b])=>K(q+a,r+b))};
function val(s,p,t,k){const b=s.boards[p],s2={...s,boards:s.boards.map((x,i)=>i==p?{...x,[k]:t}:x)};
const gain=score(s2,p).total-score(s,p).total;let v=10*gain,nc=0,nt=0,fit=null;
for(const n of adj(k)){const c=b[n]||BORDER[n];if(c){if(c.c==t.c)nc++;if(c.t==t.t)nt++}}
POS[s.pos[p]].forEach(([a,c],i)=>{if(adj(K(a,c)).includes(k)){const g=GOALS[s.goals[p][i]],ok=g.f(t.n);v+=ok?4:-3;if(ok)fit=g.n}});
return{v:v+1.5*nc+2*nt,nc,nt,fit,gain}}
/* hint(state, seat): a sensible move for the current step, with a plain-language reason */
function hint(s,p){if(s.over||s.turn!==p||!s.goals[p])return null;const free=INNER.filter(k=>isFree(s,p,k));if(!free.length)return s.phase=='take'?{tile:s.market[0].id,cell:null,why:'Your board is full, so any tile will do. Take one to finish your turn.'}:null;
const place=s.phase=='place';let best=null;
for(const t of place?s.hands[p]:s.market)for(const k of free){const r=val(s,p,t,k);if(!best||r.v>best.v)best={tile:t.id,cell:k,t,...r}}
const w=best.gain>0?`it scores ${best.gain} points right away`:best.fit?`it fits your ${best.fit} goal`:(best.nc||best.nt)?`it sits next to ${best.nc} tile${best.nc==1?'':'s'} of the same colour and ${best.nt} of the same number type`:'it keeps your options open';
return{tile:best.tile,cell:place?best.cell:null,why:place?`Put “${best.t.l}” on the glowing hexagon: ${w}.`:`Take “${best.t.l}”. You could place it where ${w}.`}}
const E={C,T,D,K,ALL,INNER,BORDER,POS,GOALS,newGame,move,score,isFree,posKeys,full,hint};
if(typeof module!=='undefined')module.exports=E;else self.Engine=E;
})();
