// Host-side simulation: people, criminals, traffic, dispatch. Exactly one player in a room runs it;
// everybody else receives pack() and applies it with unpack().
import {P,R,H,N,rc,bm,shops,spots,walk,road,wall,path,clear,slide,cell} from './world.js';
import{pose,advance,spawn,respawn,roam,route,goal,rejoin,free}from'./traffic.js';
export const NPC=83,KEEP=()=>shops.length;
export const ST={walk:0,stop:1,panic:2,hands:3,act:4,run:5,down:6,cuff:7,incar:8,stand:9,go:10,hid:12,guard:13,visit:14,taxi:15,dead:11};
export const S={npc:[],cars:[],cr:[],gr:[],cs:null,int:[0,0,0,0,0,0],off:[0,0,0,0,0,0],bs:null,bot:[],sq:[],cp:[],raid:null,t:0,ck:40};
let cid=1,nextCrime=22,bankT=150;
const rnd=Math.random;export const ri=n=>(rnd()*n)|0,D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
// pavement corners of each block
const node=(i,j,k)=>({i,j,k,x:bm(i)+(k&1?38.3:1.7),z:bm(j)+(k&2?38.3:1.7)});
export const rnode=()=>node(ri(N),ri(N),ri(4));
export function step(n){const o=[node(n.i,n.j,n.k^1),node(n.i,n.j,n.k^2)];const a=n.i+(n.k&1?1:-1),b=n.j+(n.k&2?1:-1);if(a>=0&&a<N)o.push(node(a,n.j,n.k^1));if(b>=0&&b<N)o.push(node(n.i,b,n.k^2));return o}
export const near=(x,z)=>{let i=Math.max(0,Math.min(N-1,Math.floor((x+H-R)/P))),j=Math.max(0,Math.min(N-1,Math.floor((z+H-R)/P)));return node(i,j,(x>bm(i)+20?1:0)|(z>bm(j)+20?2:0))};
export const jit=n=>({...n,x:n.x+(rnd()-.5)*1.8,z:n.z+(rnd()-.5)*1.8});
export function place(n){n.raid=0;n.arm=0;n.boss=0;n.kl=0;n.sus=0;n.wit=0;n.gc=null;n.rg=null;n.sg=null;n.mt=null;n.burst=0;n.by='';n.hp=2;n.car=null;n.life=0;n.away=0;const q=rnode();n.g=jit(q);n.x=q.x;n.z=q.z;const o=step(q)[ri(2)],u=rnd();n.x+=(o.x-q.x)*u;n.z+=(o.z-q.z)*u;n.st=0;n.o='';n.w=rnd()<.13?1:0;n.t=0;n.pa=null;n.spd=1.15+rnd()*.5;n.mem=null;n.stam=1}
export function init(){
  S.npc=[];S.cars=[];S.cr=[];S.cp=[];S.raid=null;S.gr=[];S.cs=null;S.bs=null;S.int=[0,0,0,0,0,0];S.off=[0,0,0,0,0,0];nextCrime=22;bankT=150;
  shops.forEach((s,i)=>S.npc.push({i,x:s.kx,z:s.kz,r:s.d>0?0:Math.PI,st:9,o:'',w:0,t:0,keep:i}));
  while(S.npc.length<NPC){const n={i:S.npc.length,r:0};place(n);S.npc.push(n)}
  [...spots.pcars,...spots.curb].forEach(([x,z,r],i)=>S.cars.push({i,k:i==5||i==6?2:1,x,z,r:i<7?Math.PI:r,v:0,d:'',hx:x,hz:z,hr:i<7?Math.PI:r,idle:0,s:0,ix:x,iz:z}));
  for(let q=0;q<13;q++){const c={i:S.cars.length,k:0,ai:1,hot:rnd()<.22?1:0,v:0,d:'',s:0};c.x=c.z=999;S.cars.push(c);respawn(c,S.cars,[])}
  for(let q=0;q<5;q++){const c={i:S.cars.length,k:0,ai:1,tax:1,hot:0,v:0,d:'',s:0,hold:0,ft:3+q*4};c.x=c.z=999;S.cars.push(c);respawn(c,S.cars,[])}
  for(let q=0;q<6;q++){const v=q%2,i=1+ri(N-1),j=ri(N),a=rc(i)+5.7,b=bm(j)+12+ri(16);S.cars.push({i:S.cars.length,k:0,x:v?b:a,z:v?a:b,r:v?-Math.PI/2:Math.PI,v:0,d:'',s:0,pk:1})}
  // new kinds of car go last so every index before stays put: ambulances, then unmarked police cars
  const add=(l,o)=>l.forEach(([x,z,r])=>S.cars.push({i:S.cars.length,k:0,bi:1,bj:2,x,z,r:Math.PI,v:0,d:'',s:0,hx:x,hz:z,hr:Math.PI,idle:0,ix:x,iz:z,...o}));S.amb0=S.cars.length;add(spots.acars,{amb:1,rs:1});S.und0=S.cars.length;add(spots.ucars,{k:1,und:1});
}
const ang=(a,b)=>{let d=(b-a)%6.2832;if(d>Math.PI)d-=6.2832;if(d<-Math.PI)d+=6.2832;return d};
export const turn=(a,b,k)=>a+ang(a,b)*Math.min(1,k);
// ---------- walking along a path
export function to(n,x,z,v,dt,g=walk){
  if(!n.pa||Math.hypot(n.pt[0]-x,n.pt[1]-z)>2.5){n.pa=path(g,n.x,n.z,x,z);n.pt=[x,z];n.stk=0}
  const p=n.pa[0];if(!p){n.pa=null;return true}const dx=p[0]-n.x,dz=p[1]-n.z,d=Math.hypot(dx,dz);
  if(d<Math.max(.4,v*dt*1.5)){n.pa.shift();return!n.pa.length}
  n.r=turn(n.r,Math.atan2(dx,dz),dt*18);const ox=n.x,oz=n.z;n.x+=dx/d*v*dt;n.z+=dz/d*v*dt;dodge(n,v*dt);slide(n,.32);
  if(Math.hypot(n.x-ox,n.z-oz)<v*dt*.3){if((n.stk+=dt)>.6)n.pa=null}else n.stk=0;return false}
export function flee(n,from,v,dt){ // keep choosing the corner that leads away
  if(!n.pa||!n.pa.length){let c=near(n.x,n.z),b=null,bs=-1e9;for(const o of[c,...step(c),...step(step(c)[0]),...step(step(c)[1])]){const s=D(o,from)-D(o,n)*.45+rnd()*9-(clear(walk,n.x,n.z,o.x,o.z)?0:6);if(D(o,n)>5&&s>bs){bs=s;b=o}}b??=rnode();n.pa=path(walk,n.x,n.z,b.x,b.z);n.pt=[b.x,b.z]}
  to(n,n.pt[0],n.pt[1],v,dt)}
export const see=(p,n,r)=>D(p,n)<r&&clear(wall,p.x,p.z,n.x,n.z,1);
// ---------- crimes
export const KIND={shop:'سطو على محل',mug:'سلب في الشارع',bank:'سطو مسلح على البنك',deal:'صفقة سلاح',kill:'مطلوب في قضية قتل'};
const RW={shop:300,mug:200,bank:450,deal:350,kill:700};
export const GANG=['مافيا الذيب الأسود','عصابة الليل','عصابة العقرب','مافيا الظل','عصابة الرماد','مافيا المينا'],BOSS=['الذيب','أبو الليل','العقرب','الشبح','رمّاد','القبطان'];
export const gangs=()=>S.gr.map(g=>g.g);
export const live=G=>S.cr.filter(c=>c.g==G.g);
// what the police learn about a gang: arrests, evidence and raids fill the file (0..100). A full file gives away the boss
export function intel(gn,v,out){if(gn==null||S.off[gn]>S.t)return;const a=S.int[gn];S.int[gn]=Math.min(100,a+v);if(a<1&&S.int[gn]>=1)out('ph','التحقيق','عرفنا هوية العصابة: '+GANG[gn]);if(a<100&&S.int[gn]>=100&&!S.bs){S.bs={gn,st:0};out('ph','التحقيق','اكتمل ملف '+GANG[gn]+'! عرفنا وين يتخبّى زعيمهم «'+BOSS[gn]+'»، جهزوا للاقتحام')}}
const spotsFor=at=>{const o=[];for(let k=0;k<400&&o.length<12;k++){const a=rnd()*6.283,r=1+rnd()*5,x=at.x+Math.cos(a)*r,z=at.z+Math.sin(a)*r;if(!walk[cell(x,z)]&&clear(walk,at.x,at.z,x,z)&&o.every(q=>Math.hypot(q[0]-x,q[1]-z)>1.1))o.push([x,z])}return o};
// Crimes are done by gangs. Every member is a record of his own (S.cr); what the police know about the whole group is in S.gr:
// rep 0 nobody told the police yet, kx/kz/kr where they were last seen and how far they may have got since
export function crime(pl,force){
  const ps=[...pl.values()].filter(p=>p.on);if(!ps.length)return false;const a=ps[ri(ps.length)],u=rnd(),free=[0,1,2,3,4,5].filter(i=>!(S.off[i]>S.t)&&S.bs?.gn!=i);if(!free.length)return false;
  let k=force||(bankT<0&&u<.3?'bank':u<.42?'shop':u<.72?'mug':u<.88?'deal':'shop');const pool=S.npc.filter(n=>n.st==0&&n.keep==null&&!n.sus&&!n.wit&&ps.every(p=>D(p,n)>24)),busy=new Set(S.gr.map(g=>g.tg));
  let size=k=='bank'?12+ri(4):k=='deal'?8+ri(4):k=='shop'?rnd()<.4?7+ri(3):4+ri(2):2+ri(3);size=Math.min(size,34-S.cr.length,pool.length-18);if(size<2||k=='bank'&&size<8)return false;
  let tg,shop,v,at;const far=pool.filter(n=>D(n,a)>38&&D(n,a)<170),lead=far[ri(far.length)];if(!lead)return false;
  if(k=='bank'){shop=shops.findIndex(q=>q.big);if(busy.has('s'+shop)||ps.some(p=>D(p,shops[shop])<30))return false;bankT=300;tg='s'+shop}
  else if(k=='shop'){const l=shops.map((q,i)=>[D(q,lead),i]).filter(q=>!busy.has('s'+q[1])&&!shops[q[1]].big&&ps.every(p=>D(p,shops[q[1]])>16)).sort((x,y)=>x[0]-y[0]).slice(0,6);if(!l.length)return false;shop=l[ri(l.length)][1];tg='s'+shop}
  if(shop!=null)at={x:shops[shop].fx,z:shops[shop].fz};
  if(k=='mug'){v=S.npc.filter(q=>q.st==0&&q!=lead&&!q.sus&&!q.wit).sort((x,y)=>D(x,lead)-D(y,lead))[0];if(!v||D(v,lead)>60)return false;tg='n'+v.i;at=lead}
  let sp;if(k=='deal'){const c=[[3,3],[0,5]][ri(2)];at=rnd()<.5?{x:bm(c[0])+20+(rnd()<.5?-9:9),z:bm(c[1])+20+(rnd()<.5?-9:9)}:node(ri(N),ri(N),ri(4));if(ps.some(p=>D(p,at)<40)||S.gr.some(g=>D({x:g.x,z:g.z},at)<30))return false;sp=spotsFor(at);size=Math.min(size,sp.length);if(size<5)return false;tg='d'+(at.x|0)}
  const team=pool.filter(n=>n!=v).sort((x,y)=>D(x,at)-D(y,at)).slice(0,size),g=cid,gn=free[ri(free.length)],G={g,k,gn,shop,x:at.x,z:at.z,kx:at.x,kz:at.z,kr:12,rep:0,tg,n0:team.length,t:0,call:null,wt:0,cars:[],drv:0};S.gr.push(G);
  // big jobs have getaway cars waiting at the kerb
  if(shop!=null&&team.length>5||k=='deal'){const need=Math.ceil(team.length/5),cs=S.cars.filter(c=>c.ai&&!c.tax&&!c.d&&c.hide==null&&ps.every(p=>D(p,c)>46)).slice(0,need);for(const c of cs){const G0=goal(at.x,at.z);let ok=0;for(const q of G0){for(const dt of[0,-7,-13]){if(ok)break;const o={...q,t:Math.max(.5,q.t+dt)};c.T=o;if(ps.every(p=>Math.hypot(p.x-at.x,p.z-at.z)>34)&&park(c,o)){ok=1}}}c.T=null;if(ok){c.d='gang';c.g=g;c.dmg=0;c.v=0;c.s=0;G.cars.push(c.i)}}}
  team.forEach((n,m)=>{S.cr.push({id:cid++,g,gn,m,k,n:n.i,s:0,t:0,seen:-99,x:at.x,z:at.z,rep:0,tg,shop,v:v?.i,sp:sp?.[m]});n.st=10;n.c=cid-1;n.w=1;n.pa=null;n.life=0;n.arm=k=='bank'||k=='deal'?1:k=='shop'?rnd()<.6?1:0:rnd()<.25?1:0;n.hp=n.arm?3:2;n.tried=0;n.gc=G.cars.length?G.cars[m%G.cars.length]:null});return true}
const park=(c,q)=>{const[x,z]=[[1,0],[0,1],[-1,0],[0,-1]][q.d],o={x:c.x,z:c.z};const X=0;spawn(c,q.i-x,q.j-z,q.d,q.t);c.off=c.offT=-2.7;pose(c);if(S.cars.some(b=>b!=c&&Math.hypot(b.x-c.x,b.z-c.z)<5.6)){c.x=o.x;c.z=o.z;c.off=c.offT=0;rejoin(c);return false}return true};
export const crimeOf=n=>S.cr.find(c=>c.n==n.i);
export function endCrime(n){S.cr=S.cr.filter(c=>c.n!=n.i);n.c=0}
const G_=c=>S.gr.find(g=>g.g==c.g);
// the control room hears about a crime. how: seen by an officer, alarm, or a caller who saw it a while ago
export function report(c,out,how='seen',q){const G=G_(c);if(!G)return;const M=live(G),p=q||S.npc[c.n];G.kx=p.x;G.kz=p.z;G.kr=q?.r??8;if(G.rep)return;G.rep=1;for(const m of M)m.rep=1;const n=how=='call'?Math.max(1,Math.round(M.length*(.6+rnd()*.7))):M.length;out('disp',c.id,c.k,c.shop??-1,how=='seen'?-n:n,S.int[c.gn]>0?c.gn:-1,how,Math.round(G.kx),Math.round(G.kz))}
// twice a second: who saw what, who calls, and how old the last sighting is
let kt=0;
function know(dt,on,out){for(const G of S.gr){G.t+=dt;if(G.call!=null&&(G.call-=dt)<0){G.call=null;const c=live(G)[0];if(c){if(!G.rep)report(c,out,G.how||'call',{x:G.wx,z:G.wz,r:G.how=='alarm'?10:20});else{G.kx=G.wx;G.kz=G.wz;G.kr=20;out('sight',G.k,Math.round(G.wx),Math.round(G.wz))}}}if(G.rep&&live(G).some(c=>c.s==2))G.kr=Math.min(105,G.kr+dt*2.4)}
  for(const c of S.cr){const G=G_(c);if(G){c.x=G.kx;c.z=G.kz;c.rep=G.rep}}
  if((kt-=dt)>0)return;kt=.4;const offs=[...on.filter(p=>!p.dn).map(p=>[p,46]),...S.bot.filter(b=>b.on&&!b.dn&&!(b.hid&&b.role==7)).map(b=>[b,b.hid?38:32])];
  for(const G of S.gr){const M=live(G).filter(c=>c.s),seen=[];for(const c of M){const n=S.npc[c.n];if(n.st==7||n.st==8)continue;for(const[p,r]of offs){if(p.role==0&&D(p,n)>12)continue;if(see(p,n,r)){c.seen=S.t;seen.push(n);break}}}
    if(seen.length){const n=seen[ri(seen.length)];if(!G.rep)report(crimeOf(n),out,'seen');G.kx=n.x;G.kz=n.z;G.kr=7;G.call=null;continue}
    if(G.call!=null||!M.length)continue;const m=S.npc[M[ri(M.length)].n];if(m.st==7||m.st==8)continue;
    const w=S.npc.find(q=>q!=m&&q.st<3&&!crimeOf(q)&&!q.kl&&see(q,m,G.rep?17:25));if(w&&rnd()<(G.rep?.05:G.k=='deal'?.05:.16)){G.wx=m.x;G.wz=m.z;G.how='call';G.call=G.rep?6+rnd()*6:14+rnd()*20}}}
export const isBot=o=>/^b\d{1,2}$/.test(o||'');
export const people=pl=>[...S.npc.filter(n=>n.st<8||n.st==14),...S.bot.filter(b=>b.on&&!b.hid),...[...pl.values()].filter(p=>p.on&&p.car<0)];
// people walk around cars, never through them
function dodge(n,m){let hit=0;for(const c of S.cars){const dx=n.x-c.x,dz=n.z-c.z;if(dx*dx+dz*dz>9.5)continue;const a=Math.sin(c.r),b=Math.cos(c.r),f=dx*a+dz*b,s=dx*b-dz*a;if(Math.abs(f)<2.62&&Math.abs(s)<1.22){if(1.22-Math.abs(s)<2.62-Math.abs(f)){const k=(1.22-Math.abs(s))*Math.sign(s||1),e=(n.sd??=f<0?-1:1)*m;n.x+=b*k+a*e;n.z-=a*k-b*e}else{const k=(2.62-Math.abs(f))*Math.sign(f||1);n.x+=a*k;n.z+=b*k}hit=1}}if(!hit)n.sd=null}
let caseEnd=()=>false;export const onCase=f=>caseEnd=f;
export function tick(dt,pl,out){ // pl: Map id -> player, out(type,...args) broadcasts
  S.t+=dt;const on=[...pl.values()].filter(p=>p.on);nextCrime-=dt;
  S.ck+=dt;bankT-=dt;if(nextCrime<0){nextCrime=S.gr.length<Math.min(6,2+Math.ceil(on.length*.5))&&crime(pl)?20+rnd()*26/Math.max(1,on.length*.5):4}
  S.gr=S.gr.filter(g=>{if(S.cr.some(c=>c.g==g.g))return true;for(const i of g.cars)loose(S.cars[i]);return false});know(dt,on,out);for(const G of S.gr)if(G.cars.length)getaway(G,dt,on,out);
  const all=[...on.filter(p=>!p.dn),...S.bot.filter(b=>b.on&&!b.hid&&!b.dn&&b.role!=7)],nearest=n=>{let b=null,bd=1e9;for(const p of all){const d=D(p,n);if((p.role==5||p.role==6)&&d>4&&n.st!=7)continue;if(d<bd){bd=d;b=p}}return[b,bd]};
  for(const n of S.npc){n.t-=dt;const[p,pd]=nearest(n);n.mv=0;
    switch(n.st){
    case 0:{if(!n.g)n.g=near(n.x,n.z);if(n.c&&crimeOf(n)){n.st=5;n.t2=0;n.pa=null;break}if(S.npc.some(q=>q!=n&&(q.st==4||q.st==5)&&D(q,n)<9)){n.st=2;n.t=5+rnd()*3;n.pa=null;break}if(to(n,n.g.x,n.g.z,n.spd,dt)){const o=step(n.g).filter(q=>!n.pv||q.i!=n.pv.i||q.j!=n.pv.j||q.k!=n.pv.k);n.pv=n.g;n.g=jit(o[ri(o.length)])}n.mv=1;break}
    case 1:{if(p&&pd<7){n.r=turn(n.r,Math.atan2(p.x-n.x,p.z-n.z),dt*6);if(p.chat)n.t=Math.max(n.t,5)}if(n.t<0||pd>16){n.st=0;n.pa=null;n.g=near(n.x,n.z)}break}
    case 2:{const c=S.npc.filter(q=>q.st==4||q.st==5||q.st==10).sort((a,b)=>D(a,n)-D(b,n))[0]||p;if(c)flee(n,c,4.4,dt);n.mv=2;if(c&&c!=p&&D(c,n)<45)n.mem={x:c.x,z:c.z,t:S.t};if(n.t<0){n.st=0;n.pa=null;n.g=near(n.x,n.z)}break}
    case 3:{if(p&&pd<8)n.r=turn(n.r,Math.atan2(p.x-n.x,p.z-n.z),dt*4);if(n.t<0){const c=crimeOf(n);if(n.keep!=null)n.st=9;else if(c||n.w){n.st=5;n.t2=0;n.pa=null}else{n.st=0;n.pa=null}}break}
    case 9:{const s=shops[n.keep];n.r=s.d>0?0:Math.PI;break}
    case 10:{const c=crimeOf(n);if(!c){n.st=0;break}const G=G_(c);let g;if(c.shop!=null){const q=shops[c.shop],w=q.big?6:4,sp=q.big?2.2:1.25;g={x:q.rx+((c.m%w)-(w-1)/2)*sp,z:q.rz+q.d*(c.m/w|0)*1.6}}
      if(c.k=='deal')g={x:c.sp[0],z:c.sp[1]};if(c.k=='mug'){const v=S.npc[c.v];if((v.st>2&&v.st!=3)&&!live(G).some(q=>q.s)){endCrime(n);n.st=0;break}g={x:v.x+(c.m?Math.sin(c.m*2.1)*1.3:0),z:v.z+(c.m?Math.cos(c.m*2.1)*1.3:0)}}
      n.mv=1;to(n,g.x,g.z,c.k=='mug'?2.3:2,dt,walk);
      if(c.k=='mug'?D(n,g)<2.2:D(n,g)<1.2){n.st=4;n.pa=null;n.t=c.k=='shop'?24:c.k=='bank'?52:c.k=='deal'?85:9;c.s=1;n.life=0;if(c.shop!=null){const k=S.npc[c.shop];k.st=3;k.t=n.t+1;n.r=c.m%3==2?(shops[c.shop].d>0?0:Math.PI):Math.atan2(k.x-n.x,k.z-n.z);if(G.call==null&&!G.rep&&(c.k=='bank'||shops[c.shop].cash>1500&&rnd()<.5||rnd()<.12)){G.how='alarm';G.wx=shops[c.shop].fx;G.wz=shops[c.shop].fz;G.call=10+rnd()*8}}
        if(c.k=='mug'){const v=S.npc[c.v];if(v.st<3){v.st=3;v.r=Math.atan2(n.x-v.x,n.z-v.z)}v.t=9;n.r=Math.atan2(v.x-n.x,v.z-n.z)}if(c.k=='deal')n.r=Math.atan2(G.x-n.x,G.z-n.z);for(const q of live(G))if(q.s==1)S.npc[q.n].t=Math.max(S.npc[q.n].t,n.t-6)}
      if(D(n,g)>1&&(n.life=(n.life||0)+dt)>75){n.life=0;endCrime(n);n.st=0}break}
    case 4:{const c=crimeOf(n);if(!c){n.st=0;break}n.life=0;const spotted=p&&see(p,n,p.car>=0?18:n.arm?16:10),hold=n.arm&&(c.k=='bank'||c.k=='deal'||c.k=='shop'&&c.m<2);if(spotted&&n.arm)n.r=turn(n.r,Math.atan2(p.x-n.x,p.z-n.z),dt*7);
      if(n.t<0||spotted&&!hold&&n.t<20||n.hp<2){const G=G_(c);c.s=2;if(!G.gone){G.gone=1;if(!G.rep&&c.k!='deal'){const q={x:n.x,z:n.z},T=c.k=='mug'?12+rnd()*12:7+rnd()*8;if(G.call==null||G.call>T){G.how='call';G.wx=q.x;G.wz=q.z;G.call=T}}}
        if(c.k=='mug'){const v=S.npc[c.v];if(v.st==3){v.st=2;v.t=6;v.pa=null}}if(c.shop!=null)S.npc[c.shop].t=2;
        n.st=5;n.pa=null;n.t2=0;n.stam=1}break}
    case 5:{n.t2=(n.t2||0)+dt;const G=n.c&&S.gr.find(g=>g.g==crimeOf(n)?.g),chased=p&&pd<38;
      if(n.gc!=null&&G&&!G.drv){const c=S.cars[n.gc];if(c.d!='gang'||D(c,n)>75)n.gc=null;else{to(n,c.x-Math.cos(c.r)*1.7,c.z+Math.sin(c.r)*1.7,5.3,dt);n.mv=2;if(D(n,c)<2.9){n.st=12;n.car=c.i;n.t=1e9;n.pa=null;n.mv=0}break}}
      // armed men do not only run: they stop, turn and shoot
      if(n.arm&&p&&pd<27&&n.hp>1&&see(p,n,27)){n.sg=(n.sg??rnd()*2.5)-dt;if(n.sg<-2.6-n.i%3)n.sg=1.6+rnd()*3.5;if(n.sg<0){n.mv=0;n.away=0;n.r=turn(n.r,Math.atan2(p.x-n.x,p.z-n.z),dt*9);break}}
      const v=chased?(n.stam>0?5.8:4.5):3.4;if(chased)n.stam-=dt/19;if(p)flee(n,p,v,dt);n.mv=2;
      if(chased&&n.pa&&p&&pd<11&&n.pt&&Math.hypot(n.pt[0]-p.x,n.pt[1]-p.z)<9)n.pa=null;
      if(!chased)n.away=(n.away||0)+dt;else n.away=0;if(n.away>18&&!n.raid&&!n.tried){n.tried=1;const v=S.cars.filter(c=>c.ai&&!c.tax&&!c.d&&c.hide==null&&D(c,n)<34)[0];if(v&&rnd()<.6){v.hide=n.i;n.st=12;n.car=v.i;n.t=95;break}}if(n.away>50)gone(n,out);break}
    case 6:{if(n.t<0){if(n.raid){n.st=3;n.t=99}else if(n.w||crimeOf(n)){n.st=5;n.pa=null;n.stam=.3}else{n.st=2;n.t=5;n.pa=null}}break}
    case 7:{const o=who(n.o,pl);if(!o||!o.on){n.st=n.w?5:0;n.pa=null;n.o='';break}if(o.dn){n.mv=0;break}const d=D(n,o);if(o.car<0&&d>1.5){to(n,o.x,o.z,d>4?5.6:2.6,dt);n.mv=d>4?2:1}else n.r=turn(n.r,o.r,dt*5);drop(n,o.id,out,pl);break}
    case 8:{const c=S.cars[n.car];n.x=c.x;n.z=c.z;if(drop(n,n.o,out,pl))break;break}
    case 12:{const k=S.cars[n.car];n.x=k.x;n.z=k.z;if(k.d=='gang')break;if(k.hide!=n.i){n.st=5;break}if(n.t<0){k.hide=null;gone(n,out)}break}
    case 15:{const k=S.cars[n.car];if(!k||k.fare!=n.i){n.st=0;n.pa=null;n.g=near(n.x,n.z);break}if(k.on){n.x=k.x;n.z=k.z;n.mv=3;break}n.mv=1;k.hold=Math.max(k.hold,.5);const a=k.x+Math.cos(k.r)*-1.9,b=k.z-Math.sin(k.r)*-1.9;
      if(D(n,k)<2.7){k.on=1;k.hold=.8;k.ft=20+rnd()*35}else{to(n,a,b,2.4,dt);if((n.life+=dt)>14){k.fare=null;k.ft=12;n.life=0}}break}
    case 13:{if(!n.raid){n.st=5;break}break}}
    if(n.arm&&(n.st==5||n.st==4||n.st==13&&S.raid?.st==1)){n.gt=(n.gt??.8)-dt;if(n.gt<0){const R=n.st==13?18:n.st==4?17:22,q=all.filter(p=>D(p,n)<R&&(p.role!=5&&p.role!=6||D(p,n)<6||p.an==3)&&see(p,n,R)).sort((a,b)=>D(a,n)-D(b,n)+(rnd()-.5)*5)[0];n.gt=n.burst>0?.22:.8+rnd()*.9;if(q){if(!(n.burst>0))n.burst=1+ri(3);else n.burst--;n.r=Math.atan2(q.x-n.x,q.z-n.z);const h=rnd()<(n.boss?.6:.46)-D(q,n)*.013-(!q.bot&&(q.v||0)>5?.17:0)-(q.car>=0?.2:0)-(n.mv==2?.12:0);out('shot',r1(n.x),r1(n.z),r1(q.x+(h?0:rnd()*2-1)),r1(q.z+(h?0:rnd()*2-1)));const ok=h&&S.t-(q.lh??-9)>(q.bot?.9:.65);if(ok)q.lh=S.t;if(ok&&q.bot)wound(q,out);else if(ok)out('hurt',q.id,(q.car>=0?4:9)+ri(7));if(n.st==13&&!n.boss&&n.hp<2&&rnd()<.25){n.st=3;n.t=99;out('say',n.i,'لا ترمون! استسلمت!')}}else n.burst=0}}
    if(n.st==13){const q=all.filter(p=>see(p,n,17))[0];if(S.raid?.st==1){if(q)n.r=turn(n.r,Math.atan2(q.x-n.x,q.z-n.z),dt*8);
      // inside a hideout they change places instead of standing still
      if(n.mt>0&&n.mg){n.mt-=dt;n.mv=1;if(to(n,n.mg[0],n.mg[1],2.6,dt)||n.mt<=0){n.mt=-(2+rnd()*5);n.pa=null}}else if((n.mt=(n.mt??-rnd()*5)+dt)>0){n.mt=0;for(let k=0;k<12;k++){const a=rnd()*6.283,r=1.6+rnd()*3,x=n.x+Math.cos(a)*r,z=n.z+Math.sin(a)*r;if(!walk[cell(x,z)]&&clear(walk,n.x,n.z,x,z)&&!n.boss){n.mg=[x,z];n.mt=2;break}}if(!n.mt)n.mt=-3}}}
  }
  // keep walkers from standing inside each other
  for(let i=0;i<S.npc.length;i++)for(let j=i+1;j<S.npc.length;j++){const a=S.npc[i],b=S.npc[j];if(a.st>7||b.st>7)continue;const d=D(a,b);if(d<.6&&d>.001){const k=(.6-d)/2/d;a.x+=(a.x-b.x)*k;a.z+=(a.z-b.z)*k;b.x-=(a.x-b.x)*k;b.z-=(a.z-b.z)*k}}
  const folk=people(pl);for(const c of S.cars){
    if(c.d=='bot'||c.d=='gang')continue;
    if(c.d=='taxi'){taxiRide(c,dt,pl,out);continue}
    if(c.d){const p=pl.get(c.d);if(!p||!p.on||p.car!=c.i){if((c.lost=(c.lost||0)+dt)>2){c.d='';c.v=0}}else{c.lost=0;c.x=p.x;c.z=p.z;c.r=p.r;c.v=p.v||0;c.s=p.sir?1:0;c.idle=0;
        if(Math.abs(c.v)>6)for(const k of S.cars)if(k.d=='gang'&&D(k,c)<5.1&&S.t-(k.lr||0)>1.1){k.lr=S.t;k.dmg+=Math.abs(c.v)>13?2:1;out('bump',k.i)}
        if(Math.abs(c.v)>5)for(const n of S.npc)if(n.st<8&&n.st!=6&&Math.hypot(n.x-c.x-Math.sin(c.r)*1.2*Math.sign(c.v),n.z-c.z-Math.cos(c.r)*1.2*Math.sign(c.v))<1.5){const g=crimeOf(n)||n.w;n.st=6;n.t=6;n.pa=null;if(!g)out('pts',c.d,-100,'صدمت شخص بريء! انتبه')}}continue}
    if(c.k){c.v=0;c.s=0;if(!c.rs&&Math.hypot(c.x-c.hx,c.z-c.hz)>8){c.idle+=dt;const q=nearest(c)[1];if(c.idle>150&&q>50&&!S.npc.some(n=>n.st==8&&n.car==c.i)){c.x=c.hx;c.z=c.hz;c.r=c.hr;c.idle=0}}continue}
    if(!c.ai){c.v=0;continue}
    if(c.tax)taxi(c,dt);if(c.hold>0)c.hold-=dt;advance(c,dt,{cars:S.cars,people:folk,cp:S.cp,t:S.t,base:c.tax?10.5:9.2+c.i%3,want:S.cp[0]});
    if(c.jam>12&&on.every(p=>{const d=D(p,c);return d>48||d>20&&!clear(wall,p.x,p.z,c.x,c.z,1)||d>36&&c.jam>45}))respawn(c,S.cars,all,55)
  }
}
const loose=c=>{if(c.d!='gang')return;c.d='';c.g=0;c.hold=0;c.dmg=0;c.offT=0;if(!c.P)rejoin(c);roam(c)};
const gone=(n,out)=>{n.tried=0;const c=crimeOf(n);endCrime(n);if(c&&!S.cr.some(q=>q.g==c.g))out('esc',c.k,S.gr.find(g=>g.g==c.g)?.rep?1:0);place(n)};
// getaway: they wait for each other, then drive for the edge of the city. Ramming, shot tyres or a checkpoint stop them
function getaway(G,dt,on,out){const M=live(G);G.cars=G.cars.filter(i=>S.cars[i].d=='gang');if(!G.cars.length)return;
  if(!G.drv){const inn=M.filter(c=>S.npc[c.n].st==12).length,left=M.filter(c=>[5,4,10].includes(S.npc[c.n].st)&&S.npc[c.n].gc!=null).length;if(inn){G.w=(G.w||0)+dt;if(!left||G.w>16){G.drv=1;G.dt=0;for(const i of[...G.cars])if(!M.some(c=>S.npc[c.n].st==12&&S.npc[c.n].car==i))loose(S.cars[i])}}return}
  G.dt+=dt;for(const i of G.cars){const c=S.cars[i],in_=M.filter(m=>S.npc[m.n].st==12&&S.npc[m.n].car==i);if(!in_.length){loose(c);continue}
    if(!c.Q&&!c.T||c.arr||(c.rr=(c.rr||0)+dt)>45){c.rr=0;let b=null,bs=-1;for(let k=0;k<5;k++){const q=rnode(),s=Math.min(200,...on.map(p=>D(p,q)))+rnd()*40-D(q,c)*.2;if(s>bs){bs=s;b=q}}c.arr=0;route(c,goal(b.x,b.z));c.pull=0}
    c.offT=c.pass==null?0:c.offT;const hurtd=c.dmg>=3?.6:1;advance(c,dt,{cars:S.cars,people:[],t:S.t,base:19*hurtd,siren:1});
    // a police car right behind them for a while wears them down
    const tail=S.cars.some(o=>o.d=='bot'&&S.sq.some(q=>q.car==o.i&&q.role!=7)&&D(o,c)<12);if(tail&&(c.tl=(c.tl||0)+dt)>5){c.tl=0;c.dmg+=1}
    for(const q of S.cp)if(q.on&&D(q,c)<8&&c.cpd!=q){c.cpd=q;c.dmg+=rnd()<.75?5:1;out('bump',c.i)}
    if(c.jam>9)c.dmg+=dt*.6;
    if(c.dmg>=6){in_.forEach((m,k)=>{const n=S.npc[m.n],s=k%2?1:-1,f=(k>>1)*1.2-1;n.x=c.x+Math.cos(c.r)*1.8*s+Math.sin(c.r)*f;n.z=c.z-Math.sin(c.r)*1.8*s+Math.cos(c.r)*f;slide(n,.35);n.st=5;n.pa=null;n.stam=.8;n.t2=0;n.gc=null;n.sg=-.1-rnd()});c.v=0;c.hold=25;c.d='';c.g=0;c.dmg=0;roam(c);out('stopd',c.i);continue}
    if(G.dt>95&&S.t-Math.max(...in_.map(m=>m.seen))>25&&on.every(p=>D(p,c)>60)){for(const m of in_)gone(S.npc[m.n],out);loose(c)}}}
// taxis: part of city life, nobody plays as one. They pick people up, drop them off, and carry players on request
function taxi(c,dt){c.ft-=dt;if(c.hold>0||c.ft>0)return;
  if(c.on){const n=S.npc[c.fare];c.fare=null;c.on=0;c.hold=2.5;c.ft=14+rnd()*20;if(n&&n.st==15){n.x=c.x-Math.cos(c.r)*2;n.z=c.z+Math.sin(c.r)*2;slide(n,.35);n.st=0;n.mv=0;n.pa=null;n.g=near(n.x,n.z)}return}
  if(c.fare!=null)return;const n=S.npc.find(n=>n.st==0&&D(n,c)<11&&(n.x-c.x)*-Math.cos(c.r)+(n.z-c.z)*Math.sin(c.r)>1);if(n&&!c.J.some(q=>q.s1>c.sd&&q.s0-c.sd<14)&&c.pass==null){c.fare=n.i;c.hold=3;n.st=15;n.car=c.i;n.life=0;n.pa=null}}
function taxiRide(c,dt,pl,out){const p=pl.get(c.pl);c.rt=(c.rt||0)+dt;const end=()=>{c.d='';c.pl=null;c.gone=0;c.hold=4;c.ft=15;roam(c)};
  if(!p||!p.on||c.rt>3&&p.car!=c.i)return end();if(c.rt<1.2)return;if(!c.gone){c.gone=1;route(c,goal(c.gx,c.gz))}
  advance(c,dt,{cars:S.cars,people:people(pl),t:S.t,base:14});if(c.arr){out('arr',p.id);end()}}
export function wound(b,out){b.hp=(b.hp??(b.role==3?7:4))-1;if(b.hp<=0&&!b.dn){b.dn=1;b.an=6;b.dt=S.t;b.pa=null;b.amb=-1;out('down',b.id)}}
export const who=(id,pl)=>pl.get(id)||S.bot.find(b=>b.id==id);
function drop(n,id,out,pl){if(!spots.drop||D(n,spots.drop)>(n.st==8?17:9))return false;const c=crimeOf(n),g=c||n.w||n.rg!=null,by=n.by||id,car=isBot;
  if(car(id)){if(S.t-(S.dl||-99)>9)out('ph',who(id,pl)?.name||'','وصّلنا المقبوض عليهم للمركز');S.dl=S.t}else if(by!=id)out('pts',id,150,'وصّلت المتهم للمركز');
  if(c)intel(c.gn,c.k=='mug'?5:7,out);else if(n.raid||n.rg!=null)intel(n.rg,5,out);
  if(n.boss){const b=n.boss-1;out('boss',b);S.int[b]=0;S.off[b]=S.t+600;S.bs=null;for(const p of pl.values())if(p.on)out('pts',p.id,p.id==by?2500:1200,'قبضنا على الزعيم «'+BOSS[b]+'»!')}
  else if(n.kl||n.sus){if(!caseEnd(n,by,out,pl)&&!car(by))out('pts',by,-80,'التحقيق أثبت إنه بريء، أخلوا سبيله')}
  else if(!car(by)){if(g){const v=c?RW[c.k]:n.rg!=null?250:150;out('pts',by,v,c?'المتهم وصل المركز: '+KIND[c.k]:'المطلوب وصل المركز');for(const p of pl.values())if(p.id!=id&&p.id!=by&&p.on&&D(p,n)<40)out('pts',p.id,v/2|0,'ساعدت زميلك في القبض')}else out('pts',by,-60,'هذا بريء! أخلوا سبيله')}
  n.rg=null;endCrime(n);place(n);return true}
// ---------- what players ask for. a=[type,...]
export function act(p,a,out){const n=S.npc[a[1]],ok=(d=6)=>n&&D(n,p)<d;
  switch(a[0]){
  case'stop':for(const q of n?[n]:S.npc.filter(q=>D(q,p)<14&&see(p,q,14)))stopNpc(q,p,out);break;
  case'go':if(ok()&&(n.st==1||n.st==3||n.st==7)&&!(n.st==7&&n.o!=p.id)){if(n.st!=1&&(n.w||crimeOf(n))){n.st=5;n.pa=null;n.stam=1}else{n.st=0;n.pa=null;n.g=near(n.x,n.z)}n.o='';out('say',n.i,'مشكور، الله يعينكم')}break;
  case'id':if(ok()&&[0,1,3,7,9].includes(n.st)){if(n.st==0){n.st=1;n.pa=null}n.t=Math.max(n.t,14);out('idr',p.id,n.i,n.w||crimeOf(n)?1:0);if(n.w&&n.st==1){if(rnd()<.6){n.st=5;n.pa=null;n.stam=1;n.t2=0;out('say',n.i,'ما راح تمسكني!')}else{n.st=3;n.t=14;out('say',n.i,'خلاص خلاص، أنا المطلوب')}}}break;
  case'ask':if(ok()){if(n.st==0){n.st=1;n.pa=null;n.t=8}const c0=S.cr.filter(c=>c.s==2&&![7,8].includes(S.npc[c.n].st)).sort((x,y)=>D(S.npc[x.n],n)-D(S.npc[y.n],n))[0],c=c0&&S.npc[c0.n];if(c&&D(c,n)<34){const dx=c.x-n.x,dz=c.z-n.z;out('say',n.i,(D(c,n)<30?'قريب مرة، راح ':'سمعت إنه راح ')+(Math.abs(dx)>Math.abs(dz)?dx>0?'شرق':'غرب':dz>0?'جنوب':'شمال'));out('mark',p.id,(c.x+rnd()*14-7)|0,(c.z+rnd()*14-7)|0)}else out('say',n.i,['ما شفت شي والله','المنطقة هادية اليوم','لا، بس الله يعطيكم العافية'][ri(3)])}break;
  case'cuff':if(ok(3.6)&&[1,3,5,6].includes(n.st)&&n.keep==null){if(n.st==5||n.boss&&n.st==3&&n.hp>2){const w=(n.arm?.7:.5)*Math.max(.15,n.stam??1)+(n.boss?.3:0);if(rnd()<w){n.stam=(n.stam??1)-.35;out('say',n.i,['ابعد عني!','ما راح تمسكني!','اتركني!'][ri(3)]);out('hurt',p.id,5+ri(5));break}}n.st=7;n.o=n.by=p.id;n.pa=null;n.ct=S.t;out('say',n.i,n.w||n.kl||crimeOf(n)?['خلاص مسكتوني','طيب طيب بس لا تشدّ'][ri(2)]:'وش سويت؟ أنا بريء!');const c=crimeOf(n);if(c){report(c,()=>{});c.s=3}out('cuffed',p.id,n.i)}break;
  case'taze':if(n&&D(n,p)<13&&(n.st<6||n.st==13||n.st==10)&&n.keep==null){const g=n.w||n.kl||crimeOf(n);if(n.boss&&rnd()<.6){out('zap',n.i);n.hp-=1;break}n.st=6;n.t=5;n.pa=null;out('zap',n.i);if(!g)out('pts',p.id,-80,'صعقت شخص بريء!')}break;
  case'shoot':{const q=[r1(p.x),r1(p.z),r1(+a[2]||0),r1(+a[3]||0)];out('shot',...q);for(const o of S.npc)if(o.st==0&&D(o,p)<22){o.st=2;o.t=6;o.pa=null}if(a[1]<=-2){const c=S.cars[-2-a[1]];if(c?.d=='gang'&&D(c,p)<48){c.dmg+=.45;out('bump',c.i)}}else if(n&&D(n,p)<62&&see(p,n,62)&&![7,8,11,12].includes(n.st))shot(n,p,out,a[4]);break}
  case'take':if(ok(5)&&n.st==7&&n.o!=p.id){n.o=p.id;n.pa=null;out('cuffed',p.id,n.i)}break;
  case'load':if(S.cars[a[2]]?.k&&D(S.cars[a[2]],p)<6)for(const q of S.npc)if(q.st==7&&q.o==p.id&&D(q,p)<12){q.st=8;q.car=a[2];q.pa=null}break;
  case'hail':{const c=S.cars[a[1]];if(c&&c.tax&&!c.d&&c.fare==null&&D(c,p)<24){c.hold=12;c.ft=14}break}
  case'taxi':{const c=S.cars[a[1]];if(c&&c.tax&&c.fare==null&&(!c.d&&D(c,p)<6||c.pl==p.id)){if(!c.d)c.rt=0;c.d='taxi';c.pl=p.id;c.gx=Math.max(-H+7,Math.min(H-7,+a[2]||0));c.gz=Math.max(-H+7,Math.min(H-7,+a[3]||0));c.gone=0}break}
  case'car':{const c=S.cars[a[1]];if(c&&!c.tax&&!c.d&&!c.rs&&c.hide==null&&D(c,p)<6){c.d=p.id;c.lost=-1.5;c.ai=0;free(c);c.P=null;c.pk=0;c.idle=0}break}
  case'out':{const c=S.cars[a[1]];if(c&&c.d==p.id){c.d='';c.v=0;c.s=0;if(!c.k)c.pk=1}break}
  case'talk':talk(p,a[1],out,a[2]);break}
}
export function shot(n,p,out,dm){const bad=n.w||n.kl||crimeOf(n);if(!bad){out('pts',p.id,-200,'أصبت شخص بريء!');n.st=6;n.t=12;n.pa=null;return}
  n.hp=(n.hp??2)-(dm===2?2:1);if(!n.arm&&n.st!=6)out('pts',p.id,-40,'ما كان مسلح، استخدم الصاعق');if(n.hp<=0||!n.arm){n.st=6;n.t=n.raid?30:16;n.pa=null;n.arm=0;n.stam=.1;out('say',n.i,'آآه! خلاص!')}else if(rnd()<.12&&!n.boss){n.st=3;n.t=n.raid?99:12;n.pa=null}else if(n.st==4){const c=crimeOf(n);if(c&&c.k=='mug'){n.st=5;n.pa=null;c.s=2}}}
function stopNpc(q,p,out){
  if(q.st==13&&S.raid?.st==1&&!q.boss&&rnd()<(q.hp<2?.4:.07)&&D(q,p)<12){q.st=3;q.t=99;out('say',q.i,'طيب طيب! رميت السلاح');return}
  if(q.kl&&q.st==0&&S.cs?.st>=2&&rnd()<.35){q.st=5;q.arm=1;q.hp=3;q.stam=1;q.pa=null;q.t2=0;S.cs.ran=1;out('say',q.i,'ابعدوا عني!');return}
  if(q.st==0||q.st==2){q.st=1;q.t=18;q.pa=null;out('say',q.i,['نعم؟ سويت شي؟','هلا، تفضل','وقفت وقفت، خير؟','عندي موعد بس تفضل بسرعة','يا ساتر، وش صاير؟','أنا؟ طيب، آمر'][ri(6)])}
  else if(q.st==1)q.t=18;
  else if(q.st==5&&D(q,p)<14&&S.t-(q.ls||-9)>5){q.ls=S.t;if(rnd()<(q.arm?.05:q.stam<.3?.5:.14)){q.st=3;q.t=11;q.pa=null;out('say',q.i,'لا تصعقني! وقفت وقفت')}else out('say',q.i,['ما راح تلحقني!','روح عني!'][ri(2)])}}
// who a player is talking to
export const a2=p=>p.role===0&&S.vn>=0&&D(p,spots.desk)<6?S.vn:S.npc.filter(q=>D(q,p)<7&&[0,1,3,7,9].includes(q.st)).sort((a,b)=>D(a,p)-D(b,p))[0]?.i??-1;
const nz=s=>s.replace(/[\u064B-\u0652ـ]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي');
function talk(p,txt,out,quiet){const s=nz(txt);
  if(quiet){ // the speaker's own page writes the answer; here people only stop and listen
    if(/(وقف|قف |^قف|استن|لحظه|انتظر)/.test(s))act(p,['stop',-1],(k,...v)=>k=='say'?0:out(k,...v));const n=S.npc[a2(p)];if(n){if(n.st==0){n.st=1;n.pa=null}n.t=Math.max(n.t,26);if(n.st==14)n.life=Math.min(n.life,5)}return}
  if(p.role===0&&S.vn>=0&&D(p,spots.desk)<5){const o=/(دوري|حرامي|سرق)/.test(s)?0:/(تدخل|اقتح|فرق)/.test(s)?1:/(مفقود|ضايع|ضاع|سجل)/.test(s)?2:-1;if(o>=0)return out('try',p.id,o)}
  if(/(وقف|قف |^قف|استن|لحظه|انتظر)/.test(s))return act(p,['stop',-1],out);
  const n=S.npc.filter(q=>D(q,p)<7&&[0,1,3,7,9].includes(q.st)).sort((a,b)=>D(a,p)-D(b,p))[0];if(!n)return;if(n.st==0){n.st=1;n.pa=null}if(n.st==1)n.t=18;
  if(/(هوي|بطاق|اسمك|من انت)/.test(s))return act(p,['id',n.i],out);if(/(حرامي|شفت|سرق|مجرم|وين راح|صار)/.test(s))return act(p,['ask',n.i],out);if(/(روح|امش|تفضل|خلاص|مع السلام|باي)/.test(s))return act(p,['go',n.i],out);
  const k=[[/(سلام|هلا|مرحب|اهل|هاي)/,['وعليكم السلام، يا هلا','هلا والله بالشرطة']],[/(كيف|شلون|اخبار|عامل)/,['بخير دام الأمن موجود','الحمدلله، وأنتم كيفكم؟']],[/(شكر|مشكور|يعطيك)/,['العفو، واجبنا','الله يحفظكم']],[/(مطعم|اكل|جوع)/,['جرّب مطعم البخاري، يستاهل','قهوة المزاج عندها فطاير تجنن']],[/(خطر|انتبه|حذر)/,['أبشر، بنتبه','يا ساتر، وش فيه؟']],[/(\?|؟|وش|ليش|متى|وين)/,['والله ما أدري','اسأل أهل المحل يمكن يعرفون','سؤال صعب يا حضرة الضابط']]].find(q=>q[0].test(s));
  const l=k?k[1]:n.keep!=null?['حياك في المحل','تبي شي على حساب المحل؟']:['صح كلامك','إي والله','تمام يا حضرة الضابط','الله يعينكم على الشغل'];setTimeout(()=>out('say',n.i,l[ri(l.length)]),700)}
// ---------- network snapshot
const r1=v=>Math.round(v*10),rr=r=>Math.round((((r%6.2832)+6.2832)%6.2832)*10);
let packX=()=>0,unpackX=()=>{};export const onPack=(a,b)=>{packX=a;unpackX=b};
export const pack=()=>[S.npc.map(n=>n.keep!=null?n.st:[r1(n.x),r1(n.z),rr(n.r),n.st+(n.mv||0)*16+(n.arm?64:0)+(n.boss?128:0),...(n.o?[n.o]:[])]),
  S.cars.map(c=>c.ix===c.x&&c.iz===c.z&&!c.d&&!c.s?(c.rs?1:0):[r1(c.x),r1(c.z),rr(c.r),Math.round(c.v||0),(c.s|0)+(c.wait?2:0)+(c.rs?4:0)+(c.fare!=null?8:0)+(c.br?16:0),...(c.d?[c.d]:[])]),
  S.gr.filter(g=>g.rep).map(g=>[g.g,g.k,Math.round(g.kx),Math.round(g.kz),Math.round(g.kr),g.shop??-1,g.gn,live(g).map(c=>c.n*8+c.s*2+(S.t-c.seen<4?1:0))]),
  S.bot.map(b=>b.on?[r1(b.x),r1(b.z),rr(b.r),b.hid?9:b.an|0]:0),S.cp.map(q=>[Math.round(q.x),Math.round(q.z),q.v,q.on?1:0]),S.raid?[S.raid.den,S.raid.st,S.raid.left|0,S.raid.gn|0,S.raid.boss?1:0]:0,S.vq??-1,S.vn??-1,S.ams||[],Math.round(S.ck),S.int.map((v,i)=>S.off[i]>S.t?-1:v|0),S.bs?[S.bs.gn,S.bs.st]:0,packX()];
export function unpack(h){try{h[0].forEach((a,i)=>{const n=S.npc[i];if(!n)return;if(typeof a=='number'){n.st=a;return}n.x=a[0]/10;n.z=a[1]/10;n.r=a[2]/10;const s=a[3]&15;if(n.st!=s){n.pa=null;n.t=Math.max(n.t,6)}n.st=s;n.mv=a[3]>>4&3;n.arm=a[3]>>6&1;n.bs=a[3]>>7&1;n.o=typeof a[4]=='string'?a[4]:''});
  h[1].forEach((a,i)=>{const c=S.cars[i];if(!c)return;if(typeof a=='number'){c.x=c.ix??c.x;c.z=c.iz??c.z;c.r=c.hr??c.r;c.v=0;c.s=0;c.d='';c.rs=a&1;c.br=0;return}c.x=a[0]/10;c.z=a[1]/10;c.r=a[2]/10;c.v=+a[3]||0;c.s=a[4]&1;c.wait=a[4]>>1&1;c.rs=a[4]>>2&1;c.fare=a[4]&8?-1:null;c.br=a[4]&16?1:0;c.d=typeof a[5]=='string'?a[5]:''});
  S.gr=h[2].map(a=>({g:a[0],k:KIND[a[1]]?a[1]:'mug',kx:+a[2],kz:+a[3],kr:+a[4],shop:a[5]<0?null:a[5],gn:a[6]|0,rep:1,cars:[],t:0,x:+a[2],z:+a[3],n0:a[7].length}));S.cr=[];h[2].forEach((a,i)=>a[7].forEach((q,m)=>S.cr.push({id:a[0]*100+m,g:a[0],gn:a[6]|0,m,k:S.gr[i].k,n:q>>3,s:q>>1&3,vis:q&1,x:+a[2],z:+a[3],shop:S.gr[i].shop,rep:1})));
  h[3].forEach((a,i)=>{const b=S.bot[i];if(!b)return;b.on=a?1:0;if(a){b.x=a[0]/10;b.z=a[1]/10;b.r=a[2]/10;b.hid=a[3]==9?1:0;b.an=a[3]==9?0:a[3];b.dn=a[3]==6?1:0}});S.cp=h[4].map(a=>({x:+a[0],z:+a[1],v:a[2],on:a[3]}));S.raid=h[5]?{den:h[5][0]|0,st:h[5][1],left:h[5][2],gn:h[5][3]|0,boss:h[5][4]}:null;S.vq=h[6];S.vn=h[7];S.ams=Array.isArray(h[8])?h[8]:[];if(Math.abs(S.ck-h[9])>3)S.ck=+h[9]||0;S.int=h[10].map(v=>Math.max(0,v));S.off=h[10].map(v=>v<0?1e9:0);S.bs=h[11]?{gn:h[11][0]|0,st:h[11][1]}:null;unpackX(h[12])}catch{}}
export function takeOver(){ // became host after someone left: rebuild what the snapshot does not carry
  cid=1+Math.max(0,...S.cr.map(c=>c.id),...S.gr.map(g=>g.g));S.off=S.off.map(v=>v?S.t+300:0);for(const g of S.gr)Object.assign(g,{call:null,wt:0,drv:0,gone:1});for(const c of S.cr){const n=S.npc[c.n];if(n){n.c=c.id;n.w=1;n.gc=null}c.seen=-99;if(!c.s)c.s=2}S.cr=S.cr.filter(c=>S.npc[c.n]);
  for(const n of S.npc){n.stam??=1;n.spd??=1.3;if([4,10,12].includes(n.st)){n.st=crimeOf(n)?5:0;n.t2=0}if(n.st==8&&n.car==null){const c=S.cars.filter(c=>c.k).sort((a,b)=>D(a,n)-D(b,n))[0];n.car=c.i}if(n.st==14||n.st==15){n.st=0}if(n.st==13||n.raid)place(n);if(n.st==0)n.g=near(n.x,n.z);n.pa=null}S.raid=null;S.cp=[];
  for(const c of S.cars){if(c.d=='bot'||c.d=='taxi'||c.d=='gang')c.d='';if(c.tax){c.fare=null;c.on=0;c.hold=0;c.ft=8}if(c.ai&&!c.d)rejoin(c)}}
