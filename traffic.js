// Driving for every car that no player drives. Cars follow lane rails built from the street grid, so they can never
// cut through a building; they brake for cars and people, take turns at crossings and overtake what is parked in their lane.
import {P,H,N,rc,bm,spots} from './world.js';
export const DIR=[[1,0],[0,1],[-1,0],[0,-1]];
const LANE=2.4,EDGE=7,HL=2.45; // lane centre, junction half width, half a car length
const rnd=Math.random,ok=v=>v>=0&&v<=N,cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const lane=(i,j,d,t)=>{const[x,z]=DIR[d];return[rc(i)+x*t-z*LANE,rc(j)+z*t+x*LANE]}; // t metres past node (i,j) going d
// ---- rails: points with running distance
const push=(c,x,z)=>{const l=c.P.at(-1);if(l){const d=Math.hypot(x-l[0],z-l[1]);if(d>.01)c.P.push([x,z,l[2]+d])}else c.P.push([x,z,0])};
const curve=(c,a,b,e,n=10)=>{for(let i=1;i<=n;i++){const t=i/n,u=1-t;push(c,u*u*a[0]+2*u*t*b[0]+t*t*e[0],u*u*a[1]+2*u*t*b[1]+t*t*e[1])}};
export const len=c=>c.P.at(-1)[2];
function at(P,s){if(s<=0){const a=P[0],b=P[1],d=b[2]||1;return[a[0]+(b[0]-a[0])*s/d,a[1]+(b[1]-a[1])*s/d,(b[0]-a[0])/d,(b[1]-a[1])/d]}let i=1;while(i<P.length-1&&P[i][2]<s)i++;const a=P[i-1],b=P[i],d=b[2]-a[2],t=(s-a[2])/d;return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,(b[0]-a[0])/d,(b[1]-a[1])/d]}
const pos=(c,s,o)=>{const q=at(c.P,s);return[q[0]+q[3]*o,q[1]-q[2]*o,q[2],q[3]]}; // o > 0 moves left, towards the middle of the street
export function pose(c){const o=c.off||0,a=pos(c,c.sd-1.35,o),b=pos(c,c.sd+1.35,o);c.x=(a[0]+b[0])/2;c.z=(a[1]+b[1])/2;c.r=Math.atan2(b[0]-a[0],b[1]-a[1])}
export function spawn(c,i,j,d,t){const[x,z]=DIR[d];c.P=[];c.J=[];c.E={i:i+x,j:j+z,d};c.Q=null;c.T=null;c.stop=null;c.off=c.offT=0;c.v=0;c.blk=c.jam=c.slow=0;c.pass=null;free(c);push(c,...lane(i,j,d,EDGE));push(c,...lane(i+x,j+z,d,-EDGE));c.sd=t;pose(c)}
export function respawn(c,cars,people,min=0){for(let k=0;k<40;k++){const d=(rnd()*4)|0,i=(rnd()*(N+1))|0,j=(rnd()*(N+1))|0;if(!ok(i+DIR[d][0])||!ok(j+DIR[d][1]))continue;const t=5+rnd()*30,[x,z]=lane(i,j,d,EDGE+t);if(cars.some(o=>o!=c&&Math.hypot(o.x-x,o.z-z)<9)||people.some(p=>Math.hypot(p.x-x,p.z-z)<min))continue;spawn(c,i,j,d,t);return true}return false}
function extend(c,nd){const{i,j,d}=c.E,[x,z]=DIR[nd];if(!ok(i+x)||!ok(j+z))return false;const s0=len(c),a=c.P.at(-1),e=lane(i,j,nd,EDGE);
  if(nd==d)push(c,...e);else{const u=DIR[d],r=[rc(i)-u[1]*LANE-z*LANE,rc(j)+u[0]*LANE+x*LANE];curve(c,a,r,e)}
  c.J.push({k:i*20+j,s0,s1:len(c),turn:nd!=d,d});c.E={i:i+x,j:j+z,d:nd};push(c,...lane(i+x,j+z,nd,-EDGE));return true}
// ---- finding the way: breadth-first over (crossing, heading), no U-turns
export function goal(x,z){let b=null,bd=1e9;for(let k=0;k<=N;k++)for(let m=0;m<N;m++)for(const v of[0,1]){const lo=bm(m)+13,hi=bm(m)+19,px=v?cl(x,lo,hi):rc(k),pz=v?rc(k):cl(z,lo,hi),d=Math.hypot(px-x,pz-z);if(d<bd){bd=d;b={v,k,m,t:(v?px:pz)-bm(m)}}}const{v,k,m,t}=b;return v?[{i:m+1,j:k,d:0,t},{i:m,j:k,d:2,t:40-t}]:[{i:k,j:m+1,d:1,t},{i:k,j:m,d:3,t:40-t}]}
export function route(c,G){c.arr=0;c.stop=null;c.pull=1;if(c.pass==null)c.offT=0;const s=c.E;for(const g of G)if(g.i==s.i&&g.j==s.j&&g.d==s.d&&len(c)-40+g.t>c.sd+4){c.Q=[];c.T=g;c.stop=len(c)-40+g.t;return true}
  const key=(i,j,d)=>(i*20+j)*4+d,prev=new Map(),q=[s];while(q.length){const n=q.shift();for(let d=0;d<4;d++){if(d==(n.d+2)%4)continue;const i=n.i+DIR[d][0],j=n.j+DIR[d][1];if(!ok(i)||!ok(j))continue;const k=key(i,j,d);if(prev.has(k))continue;const e={i,j,d,p:n};prev.set(k,e);const g=G.find(g=>g.i==i&&g.j==j&&g.d==d);if(g){const l=[];for(let o=e;o&&o.p!==undefined;o=o.p)l.unshift(o.d);c.Q=l;c.T=g;return true}q.push(e)}}c.Q=c.T=null;return false}
// out of everyone's sight, a crew that cannot get through is moved to where it was going
export function skip(c,cars){const g=c.T;if(!g)return false;const[x,z]=DIR[g.d],[X,Z]=lane(g.i-x,g.j-z,g.d,EDGE+g.t);if(cars.some(o=>o!=c&&Math.hypot(o.x-X,o.z-Z)<6.5))return false;spawn(c,g.i-x,g.j-z,g.d,g.t);c.arr=1;return true}
export function roam(c){c.Q=c.T=c.stop=null;c.arr=0;c.offT=0}
function ensure(c,want){let k=0;while(c.stop==null&&len(c)-c.sd<30&&k++<4){
  if(c.Q?.length){extend(c,c.Q.shift());if(!c.Q.length&&c.T)c.stop=len(c)-40+c.T.t;continue}if(c.T)break;
  let o=[c.E.d,(c.E.d+1)%4,(c.E.d+3)%4].filter(d=>ok(c.E.i+DIR[d][0])&&ok(c.E.j+DIR[d][1]));if(want&&rnd()<.4)o=o.map(d=>[Math.hypot(rc(c.E.i+DIR[d][0])-want.x,rc(c.E.j+DIR[d][1])-want.z),d]).sort((a,b)=>a[0]-b[0]).slice(0,1).map(a=>a[1]);if(!extend(c,o[(rnd()*o.length)|0]))break}
  if(c.sd>160){const cut=c.sd-20;let i=0;while(c.P[i+1][2]<cut)i++;const b=c.P[i][2];c.P=c.P.slice(i).map(p=>[p[0],p[1],p[2]-b]);c.J=c.J.filter(q=>q.s1>b).map(q=>({...q,s0:q.s0-b,s1:q.s1-b}));c.sd-=b;if(c.stop!=null)c.stop-=b;if(c.pass!=null)c.pass-=b;if(c.lk)c.lk.s1-=b}}
// ---- crossings: one car at a time
// except that cars whose paths do not cross may share it (same way in, or both straight along the same street)
const locks=new Map(),drop=(k,c)=>{const l=locks.get(k);if(l){const i=l.indexOf(c);if(i>=0)l.splice(i,1)}},fits=(a,b)=>a.d==b.d||!a.turn&&!b.turn&&(a.d-b.d)%2==0;
export function free(c){for(const k of locks.keys())drop(k,c);c.lk=null}
// ---- one step. w={cars,people,cp,base,siren,want}
const hitc=(o,x,z,m)=>{const s=Math.sin(o.r)*1.25,q=Math.cos(o.r)*1.25;return Math.min(Math.hypot(o.x+s-x,o.z+q-z),Math.hypot(o.x-s-x,o.z-q-z))<m};
export function advance(c,dt,w){
  if(c.R)return reverse(c,dt,w);
  ensure(c,w.want);const near=w.cars.filter(o=>o!=c&&Math.abs(o.x-c.x)<34&&Math.abs(o.z-c.z)<34),ppl=w.people.filter(p=>Math.abs(p.x-c.x)<24&&Math.abs(p.z-c.z)<24);
  let lim=w.base,why='';const stopIn=(g,y)=>{const v=g<=.15?0:Math.sqrt(2*4.2*g);if(v<lim){lim=v;why=y}};
  // crossing ahead
  const J=c.J.find(q=>q.s1>c.sd-HL),dj=J?J.s0-(c.sd+HL)-1.6:99;
  if(J){if(J.turn){const g=Math.max(0,J.s0-c.sd-1);lim=Math.min(lim,c.sd>J.s0-1.5&&c.sd<J.s1?4.6:Math.sqrt(21+2*3.2*g))}
    if(c.lk?.k!=J.k&&dj>-1.2&&!(c.stop!=null&&c.stop<J.s0)){const jx=rc(J.k/20|0),jz=rc(J.k%20),own=(locks.get(J.k)||[]).filter(o=>o.lk?.k==J.k&&!o.R&&Math.abs(o.x-jx)<(c.xw>16?8:19)&&Math.abs(o.z-jz)<(c.xw>16?8:19));c.xw=c.v<.1?(c.xw||0)+dt:0;let go=own.every(o=>o==c||o.lk&&fits(o.lk,J));if(go){const e=at(c.P,J.s1+HL+1);if(!(c.xw>32)&&near.some(o=>Math.abs(o.v||0)<1.5&&hitc(o,e[0],e[1],2.1)))go=false}
      if(go&&dj<Math.max(5,c.v*c.v/7+3)){if(!own.includes(c))locks.set(J.k,[...own,c]);c.lk={k:J.k,s1:J.s1,d:J.d,turn:J.turn}}else if(!go)stopIn(dj,'cross')}}
  if(c.lk&&c.sd-HL>c.lk.s1){drop(c.lk.k,c);c.lk=null}
  if(c.lk&&J&&c.lk.k==J.k&&dj>-1.6&&c.v<.1){if((c.idl=(c.idl||0)+dt)>1.5){free(c);c.idl=-1}}else c.idl=0;
  if(J&&Math.abs(c.off||0)>.7&&dj<5)lim=Math.min(lim,2.6);if(c.stop!=null)stopIn(c.stop-c.sd,'end');if(c.slow>c.sd)lim=Math.min(lim,4.5);if(c.hold>0)stopIn(0,'hold');
  // what is in the way
  const look=HL+Math.min(26,c.v*c.v/8+7),o0=c.off||0,ot=c.offT||0;let hit=null,hg=99;c.held=c.v<.12&&c.why=='car'||c.v<.12&&c.why==''?(c.held||0)+dt:Math.max(0,(c.held||0)-dt*.6);const tight=c.held>9; // squeezes past after a long wait
  for(let k=HL-.6;k<look&&!hit;k+=1.2){const o=Math.abs(ot-o0)<.05?o0:o0+(ot-o0)*Math.min(1,k/9),q=pos(c,c.sd+k,o);
    for(const n of near)if(hitc(n,q[0],q[1],tight?1.68:2.02)){const f=(n.x-c.x)*Math.sin(c.r)+(n.z-c.z)*Math.cos(c.r);if(f<.4&&k<HL+1)continue;hit=n;hg=k-HL-.9;break}
    if(!hit)for(const p of ppl)if(Math.hypot(p.x-q[0],p.z-q[1])<1.45){hit=p;hg=k-HL-1.1;why='person';break}}
  if(hit)stopIn(Math.max(0,hg),why=='person'?'person':'car');
  // checkpoint: stop until searched
  c.wait=0;if(w.cp)for(const q of w.cp)if(q.on&&(c.ins||-99)<w.t-60){const dx=q.x-c.x,dz=q.z-c.z,fx=Math.sin(c.r),fz=Math.cos(c.r),f=dx*fx+dz*fz;if(f>-1&&f<22&&Math.abs(dx*fz-dz*fx)<5){stopIn(Math.max(0,f-3.2),'cp');if(c.v<.5&&f<9){c.wait=1;if((c.wt=(c.wt||0)+dt)>30){c.ins=w.t;c.wt=0}}}}
  c.why=why;c.hit=hit;c.q=why=='cross'||why=='cp'||why=='hold'?1:0;
  // overtake something standing in the lane
  const still=hit&&why=='car'&&c.v<.6&&Math.abs(hit.v||0)<.4;c.blk=still?c.blk+dt:Math.max(0,(c.blk||0)-dt*2);
  if(still&&c.pass==null&&c.blk>(w.siren?1:hit.q?20:4)&&dj>Math.max(0,hg)+18){let clear=true;for(let k=-3;k<26&&clear;k+=1.6){const q=pos(c,c.sd+k,4.7);if(near.some(n=>n!=hit&&hitc(n,q[0],q[1],2.2))||ppl.some(p=>Math.hypot(p.x-q[0],p.z-q[1])<1.5))clear=false}if(clear){c.offT=4.7;c.pass=c.sd+Math.max(0,hg)+13}}
  if(c.pass!=null&&(c.sd>c.pass||dj<9)){let clear=true;for(let k=-5;k<7&&clear;k+=1.4){const q=pos(c,c.sd+k,0);if(near.some(n=>hitc(n,q[0],q[1],2.05)))clear=false}if(clear){c.offT=0;c.pass=null}else if(dj<7){c.offT=0;c.pass=null}}
  // pull over to the kerb at the end of a trip
  if(c.stop!=null&&c.pull&&c.stop-c.sd<12&&c.pass==null&&!(J&&J.s0<c.stop)){let clear=true;for(let k=-3;k<c.stop-c.sd+6;k+=1.5){const q=pos(c,c.sd+k,-2.7);if(near.some(n=>hitc(n,q[0],q[1],1.95)))clear=false}c.pull=0;if(clear)c.offT=-2.7}
  const acc=w.siren?5.2:2.9,old=c.v;c.v=cl(lim,c.v-(lim<=.05?9:6.5)*dt,c.v+acc*dt);if(c.v<.02)c.v=0;c.br=c.v<old-.4*dt||c.v<.1?1:0;
  // two cars wedged side by side: one of them backs up a couple of metres and lets the other through
  c.wg=c.v<.1&&hit&&why=='car'&&Math.hypot(hit.x-c.x,hit.z-c.z)<4.7?(c.wg||0)+dt:0;if(c.wg>7+c.i%5*1.6&&!(c.bk>0)){c.bk=3;c.wg=0}
  if(c.nud>4&&!(c.bk>0)&&(near.every(n=>!(n.nud>1)||n.i<c.i||Math.hypot(n.x-c.x,n.z-c.z)>5.5)||c.nud>11)){c.bk=2.6;c.nud=0}
  if(c.bk>0){c.bk-=dt*1.3;c.v=-1.3;const ps=c.sd,px=c.x,pz=c.z,pr=c.r,b=pos(c,c.sd-HL-1.2,c.off||0);if(c.sd<4||near.some(n=>hitc(n,b[0],b[1],1.9))||ppl.some(p=>Math.hypot(p.x-b[0],p.z-b[1])<1.3)){c.bk=0;c.v=0}else{const g=()=>Math.min(9,...near.map(n=>Math.min(...[1.25,-1.25].map(u=>{const X=c.x+Math.sin(c.r)*u,Z=c.z+Math.cos(c.r)*u;let q=9;for(const v of[1.25,-1.25])q=Math.min(q,Math.hypot(n.x+Math.sin(n.r)*v-X,n.z+Math.cos(n.r)*v-Z));return q})))),d0=g();c.sd-=1.3*dt;pose(c);const d1=g();if(d1<1.75&&d1<d0-1e-4){c.sd=ps;c.x=px;c.z=pz;c.r=pr;c.bk=0;c.v=0}}return}
  if(c.v>0){const px=c.x,pz=c.z,pr=c.r,ps=c.sd,po=c.off||0;const m=(X,Z,Rr)=>{let b=9;const s=Math.sin(Rr)*1.25,q=Math.cos(Rr)*1.25;for(const n of near){const a=Math.sin(n.r)*1.25,e=Math.cos(n.r)*1.25;for(const u of[1,-1])for(const v of[1,-1])b=Math.min(b,Math.hypot(X+s*u-n.x-a*v,Z+q*u-n.z-e*v))}return b};
    c.sd+=c.v*dt;const dO=(c.offT||0)-po,m0=m(px,pz,pr);c.off=po+Math.sign(dO)*Math.min(Math.abs(dO),c.v*dt*.42);pose(c);let a=m(c.x,c.z,c.r);if(a<1.9&&a<m0-1e-4&&c.off!=po){c.off=po;pose(c);a=m(c.x,c.z,c.r)} // cannot merge yet: keep rolling straight
    if(a<(tight?1.66:c.nud>3?1.72:1.9)&&a<m0-1e-4){c.sd=ps;c.off=po;c.x=px;c.z=pz;c.r=pr;c.v=0;c.nud=(c.nud||0)+dt}else if(a>1.95)c.nud=0}
  if(c.stop!=null&&c.stop-c.sd<.5&&c.v<.3)c.arr=1;
  c.jam=c.v<.2&&!c.wait&&!(c.hold>0)&&c.stop==null?(c.jam||0)+dt:0}
// ---- car parks: drive nose-in from the near lane; back out onto it once the lane is empty
const LZ=c=>rc((c.bj??2)+1)-LANE,BI=c=>c.bi??2;
export function leave(c){const x=c.x,z=c.z,L=LZ(c),o={P:[]};c.J=[];c.Q=c.T=c.stop=null;c.off=c.offT=0;c.pass=null;c.blk=0;c.arr=0;c.slow=0;free(c);push(o,x,z);push(o,x,L-4.8);curve(o,[x,L-4.8],[x,L],[x+4.5,L]);c.R=o.P;c.rs0=0;c.back=1;c.go=0;c.v=0;
  c.P=[];push(c,x+4.5,L);push(c,rc(BI(c))+EDGE,L);c.E={i:BI(c),j:(c.bj??2)+1,d:2};c.sd=0}
export const bay=c=>[{i:BI(c),j:(c.bj??2)+1,d:2,t:Math.max(.6,bm(BI(c))+40-(c.hx+4.6))}];
export const atBay=c=>Math.abs(c.z-LZ(c))<4&&c.x>c.hx-1&&c.x<c.hx+9;
export function backIn(c){free(c);const L=LZ(c),x=c.hx,o={P:[]};push(o,c.x,c.z);const a=Math.max(x+.6,Math.min(c.x-.1,x+4.4));push(o,a,c.z);curve(o,[a,c.z],[x,c.z],[x,c.z-4.8]);push(o,x,c.hz);c.R=o.P;c.rs0=0;c.back=0;c.go=1;c.off=c.offT=0}
function reverse(c,dt,w){const P=c.R,l=P.at(-1)[2],m=c.back?-1:1,q=at(P,Math.min(l+(c.back?.6:1.5),c.rs0+3));c.br=c.back;c.jam=0;
  if(!c.go){const L=LZ(c);if(w.cars.some(o=>o!=c&&!o.R&&Math.abs(o.z-L)<2.6&&o.x>c.x-6&&o.x<c.x+(Math.abs(o.v||0)>1?24:10))||w.cars.some(o=>o!=c&&o.R&&o.go&&Math.abs(o.x-c.x)<11&&Math.abs(o.z-c.z)<18)){c.v=0;return}c.go=1}
  if(w.people.some(p=>Math.hypot(p.x-q[0],p.z-q[1])<1.4)||w.cars.some(o=>o!=c&&hitc(o,q[0],q[1],c.back&&c.rs0>l-3?1.2:1.75))){c.v=0;c.bw=(c.bw||0)+dt;if(!c.back||c.bw<2.5)return;c.ret=1}
  // somebody is standing where we want to back out: pull forward into the bay again and wait there
  if(c.ret&&c.rs0<=.05){c.ret=0;c.bw=0;c.go=0;c.v=0;return}
  const v=c.ret?-Math.min(1.8,.3+c.rs0):Math.min(c.back?2.6:3.4,.6+(l-c.rs0));if(!c.ret)c.bw=0;c.v=v*m;c.rs0+=v*dt;const a=at(P,c.rs0-1.35),b=at(P,Math.min(l+1.35,c.rs0+1.35)),e=at(P,Math.min(l,c.rs0)),r=m>0?Math.atan2(b[0]-a[0],b[1]-a[1]):Math.atan2(a[0]-b[0],a[1]-b[1]);
  let d=(r-c.r)%6.2832;if(d>Math.PI)d-=6.2832;if(d<-Math.PI)d+=6.2832;c.r+=d*Math.min(1,dt*7);c.x=e[0];c.z=e[1];
  if(c.rs0>=l-.05){c.R=null;c.v=0;if(c.back){c.back=0;pose(c)}else{c.x=c.hx;c.z=c.hz;c.r=c.hr;c.arr=2}}}
// put a car that lost its rail (new host, abandoned car) back on the closest lane
export function rejoin(c){let b=null,bd=1e9;for(let i=0;i<=N;i++)for(let j=0;j<=N;j++)for(let d=0;d<4;d++){const[x,z]=DIR[d];if(!ok(i+x)||!ok(j+z))continue;const a=lane(i,j,d,EDGE),t=cl((c.x-a[0])*x+(c.z-a[1])*z,0,38),e=Math.hypot(a[0]+x*t-c.x,a[1]+z*t-c.z)+(1-(Math.sin(c.r)*x+Math.cos(c.r)*z))*6;if(e<bd){bd=e;b=[i,j,d,t]}}const v=c.v;spawn(c,...b);c.v=v}
