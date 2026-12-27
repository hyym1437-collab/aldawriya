// The city: blocks, buildings, shops, station, trees, cars. Units are metres, x east, z south.
import * as T from 'three';
export const P=54,R=14,B=40,N=6,H=(N*P+R)/2;
export const rc=i=>-H+7+i*P, bm=i=>-H+R+i*P;
let seed=77;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
export const solids=[],shops=[],spots={},dens=[],rooms=[];
export const gy=(x,z)=>{const a=(x+H)%P,b=(z+H)%P;return Math.abs(x)<H&&Math.abs(z)<H&&a>R&&b>R?.15:0};
// ---------- merged static geometry, one bucket per material
const bk={};
const bucket=m=>bk[m]??={p:[],n:[],u:[],c:[]};
const C=new T.Color();
function quad(m,a,b,c,d,n,uw,vh,col){const k=bucket(m);C.set(col);for(const[i,u,v]of[[a,0,0],[b,uw,0],[c,uw,vh],[a,0,0],[c,uw,vh],[d,0,vh]]){k.p.push(...i);k.n.push(...n);k.u.push(u,v);k.c.push(C.r,C.g,C.b)}}
const SC={asphalt:9,pave:4,plaster:6,grass:9,sand:12,glass:4,metal:2,flat:2,brick:4};
// box from (x,z) centre, y bottom. mat may be a facade name
export function box(m,x,y,z,w,h,d,col='#fff',o={}){
  const x0=x-w/2,x1=x+w/2,z0=z-d/2,z1=z+d/2,y1=y+h,s=SC[m]||1,F=m[0]=='f'&&m.length==2;
  const uv=(L)=>F?[Math.max(1,Math.round(L/3.3))/4,Math.round(h/3.3)/4]:[L/s,h/s];
  quad(m,[x0,y,z1],[x1,y,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1],...uv(w),col);
  quad(m,[x1,y,z0],[x0,y,z0],[x0,y1,z0],[x1,y1,z0],[0,0,-1],...uv(w),col);
  quad(m,[x1,y,z1],[x1,y,z0],[x1,y1,z0],[x1,y1,z1],[1,0,0],...uv(d),col);
  quad(m,[x0,y,z0],[x0,y,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0],...uv(d),col);
  const tm=F?'plaster':m,tc=F?'#b9b2a6':col,ts=SC[tm]||1;
  quad(tm,[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],[0,1,0],w/ts,d/ts,tc);
  if(y>.3)quad(tm,[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1],[0,-1,0],w/ts,d/ts,tc);
  if(o.solid)solids.push({x0,x1,z0,z1,y0:y,y1});
}
const flat=(m,x,y,z,w,d,col='#fff')=>{const s=SC[m]||1;quad(m,[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],[0,1,0],w/s,d/s,col)};
function addGeo(m,g,M,col){g=g.index?g.toNonIndexed():g;g.applyMatrix4(M);const k=bucket(m);C.set(col);const p=g.attributes.position.array,n=g.attributes.normal.array;for(let i=0;i<p.length;i++){k.p.push(p[i]);k.n.push(n[i])}for(let i=0;i<p.length/3;i++){k.u.push(0,0);k.c.push(C.r,C.g,C.b)}}
const M4=(x,y,z,rx=0,ry=0,rz=0)=>new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)).setPosition(x,y,z);
const cyl=(m,x,y,z,r0,r1,h,col,s=12)=>addGeo(m,new T.CylinderGeometry(r1,r0,h,s),M4(x,y+h/2,z),col);
const decals=[],trees=[],palms=[];
function textTex(txt,bg,fg,w=1024,h=192,sub){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');if(bg){g.fillStyle=bg;g.fillRect(0,0,w,h);const l=g.createLinearGradient(0,0,0,h);l.addColorStop(0,'rgba(255,255,255,.16)');l.addColorStop(1,'rgba(0,0,0,.22)');g.fillStyle=l;g.fillRect(0,0,w,h)}
  g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.direction='rtl';let s=h*(sub?.52:.66);g.font=`700 ${s}px Alexandria,Tahoma,sans-serif`;while(g.measureText(txt).width>w*.9){s*=.92;g.font=`700 ${s}px Alexandria,Tahoma,sans-serif`}g.fillText(txt,w/2,h*(sub?.4:.52));if(sub){g.direction='ltr';g.font=`600 ${h*.17}px Alexandria,Arial`;g.fillText(sub,w/2,h*.8)}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
export{textTex};
const sign=(txt,x,y,z,ry,w,h,bg,fg,sub)=>decals.push({txt,x,y,z,ry,w,h,bg,fg,sub});
// ---------- shop with an open front. d=+1 faces south (+z), -1 north
const goods=['#c0392b','#e0b13a','#2e7d5b','#2f6fa8','#d9d4c8','#8b5a3c','#e8e3d6','#a33d5e'];
function shop(k,name,en,cash,cx,cz,d,bg,fg,W=15,D=15){
  const y=.15,h=4.3,wl='#e9e2d4';
  box('plaster',cx,y,cz-d*(D/2-.2),W,h,.4,wl,{solid:1});for(const s of[-1,1])box('plaster',cx+s*(W/2-.2),y,cz,.4,h,D,wl,{solid:1});
  flat('pave',cx,y+.015,cz,W-.8,D-.4,'#fffaf0');
  for(const s of[-1,1]){const px=cx+s*(W/2-2.3);box('metal',px,y,cz+d*(D/2-.2),3.8,.5,.3,'#3a3d40',{solid:1});box('glass',px,y+.5,cz+d*(D/2-.2),3.8,2.7,.08,'#9fb6bf',{solid:1});box('metal',cx+s*(W/2-4.3),y,cz+d*(D/2-.2),.18,3.3,.32,'#2b2e31',{solid:1})}
  box('metal',cx,y+3.2,cz+d*(D/2-.2),W,.12,.34,'#2b2e31');box('plaster',cx,y+3.32,cz+d*(D/2-.2),W,h-3.32,.4,wl);
  sign(name,cx,y+3.88,cz+d*(D/2+.06),d>0?0:Math.PI,W-1.2,1.0,bg,fg);
  // awning
  for(let i=0;i<10;i++){const x=cx-W/2+W/10*(i+.5);const a=[x-W/20,3.3,cz+d*D/2],b=[x+W/20,3.3,cz+d*D/2],c=[x+W/20,2.75,cz+d*(D/2+1.5)],e=[x-W/20,2.75,cz+d*(D/2+1.5)];const cc=i%2?bg:'#f1ebdf';d>0?quad('flat',e,c,b,a,[0,.94,.34],1,1,cc):quad('flat',c,e,a,b,[0,.94,-.34],1,1,cc)}
  fit(FIT[k]||'shelf',cx,cz,d,W,D,y,h,bg);
  for(const s of[-2.6,2.6])box('lamp',cx+s,y+h-.08,cz,.4,.05,5,'#fff');
  rooms.push({x:cx,z:cz});shops.push({k,name,cash,x:cx,z:cz,kx:cx,kz:cz-d*4.4,rx:cx,rz:cz-d*2,fx:cx,fz:cz+d*(D/2+2.4),d});
}
const FIT={cafe:'cafe',food:'cafe',sweet:'cafe',bake:'cafe',gold:'case',watch:'case',oud:'case',phone:'case',cloth:'rack',laun:'wash',gym:'gym',barb:'barb',flow:'flow',tool:'tool',book:'books',exch:'exch',games:'games'};
const ball=(m,x,y,z,r,col)=>addGeo(m,new T.SphereGeometry(r,10,8),M4(x,y,z),col);
// every trade has its own furniture. The aisle (2 m either side of the door) and the space in front of the counter stay free
function fit(t,cx,cz,d,W,D,y,h,bg){const kz=cz-d*3.2,bz=cz-d*(D/2-.65),R=(a)=>a[(rnd()*a.length)|0];
  const counter=(c,top)=>{box('flat',cx,y,kz,6.4,1.02,.8,c,{solid:1});box('metal',cx,y+1.02,kz,6.7,.06,1,top);box('metal',cx+1.6,y+1.08,kz,.5,.34,.4,'#26292c')};
  const shelf=(x,z,w,dp,n,items,sz=.3)=>{box('flat',x,y,z,w,.12,dp,'#4a3a2c');for(let l=0;l<n;l++){box('flat',x,y+.5+l*.62,z,w,.05,dp,'#5a4636');if(items)for(let g=0;g<w/sz-1;g++)box('flat',x-w/2+sz*(g+.8),y+.55+l*.62,z,sz*.8,.2+rnd()*.3,dp*.6,R(items))}};
  if(t=='shelf'||t=='games'){counter('#6b4a33','#d8d2c6');const it=t=='games'?['#d63b3b','#2f8fd6','#f2b632','#4fb35b','#8d4fc4','#ff7fb0']:goods;
    for(const s of[-1,1])for(let r=0;r<2;r++){const sx=cx+s*(W/2-1),sz=cz+d*(.6+r*3.2);box('flat',sx,y,sz,.9,2.1,2.6,'#5a4636',{solid:1});for(let l=0;l<3;l++)for(let g=0;g<7;g++)t=='games'&&g%2?ball('flat',sx-s*.5,y+.5+l*.62,sz-1.1+g*.36,.17,R(it)):box('flat',sx-s*.36,y+.3+l*.62,sz-1.1+g*.36,.34,.2+rnd()*.24,.26,R(it))}
    for(let l=0;l<3;l++){box('flat',cx,y+1.2+l*.7,bz,W-4,.06,.5,'#5a4636');for(let g=0;g<20;g++)box('flat',cx-W/2+2.6+g*(W-5)/20,y+1.26+l*.7,bz,.3,.2+rnd()*.35,.26,R(it))}}
  if(t=='books'){counter('#4a3324','#c9b28a');const bk=['#7a2a22','#22466b','#3d5a3a','#8a6a2a','#4a3352','#d8cdb4','#1f1f24'];for(const s of[-1,1])for(const q of[-1.2,1.6,4.4]){const x=cx+s*(W/2-2.2);box('flat',x,y,cz+d*q,3.4,2.5,.42,'#4a3324',{solid:1});for(const f of[-1,1])for(let l=0;l<4;l++)for(let g=0;g<15;g++)box('flat',x-1.55+g*.215,y+.2+l*.58,cz+d*q+f*.24,.17,.36+rnd()*.12,.1,R(bk))}
    for(let l=0;l<4;l++)for(let g=0;g<44;g++)box('flat',cx-W/2+1.6+g*(W-3.2)/44,y+.7+l*.7,bz,.2,.42+rnd()*.14,.26,R(bk))}
  if(t=='cafe'){counter('#3a2a20','#e6dccb');box('metal',cx-1.7,y+1.08,kz,1,.62,.6,'#9aa0a3');for(let g=0;g<3;g++)cyl('metal',cx-2.05+g*.35,y+1.7,kz,.07,.07,.12,'#e8e8e4',8);box('glass',cx+.1,y+1.08,kz,1.5,.46,.6,'#c7d6da');for(let g=0;g<6;g++)ball('flat',cx-.5+g*.24,y+1.17,kz,.08,R(['#c98a3e','#8b4a22','#e8c98a','#b03a3a']));
    for(const s of[-1,1])for(const q of[-.4,2.2,4.8]){const x=cx+s*4.9,z=cz+d*q;cyl('metal',x,y,z,.24,.24,.04,'#2b2b2b');cyl('metal',x,y,z,.05,.05,.74,'#2b2b2b',8);cyl('flat',x,y+.74,z,.5,.5,.05,'#a97b4b',20);cyl('flat',x+.12,y+.79,z,.05,.04,.1,'#fff',8);solids.push({x0:x-.45,x1:x+.45,z0:z-.45,z1:z+.45,y0:0,y1:.8});for(const e of[-1,1]){box('flat',x+e*.85,y+.44,z,.42,.05,.42,bg);box('flat',x+e*1.04,y+.49,z,.05,.45,.42,bg);for(const a of[-.17,.17])for(const b of[-.17,.17])box('metal',x+e*.85+a,y,z+b,.03,.44,.03,'#222')}}
    for(const e of[-3,0,3]){box('flat',cx+e,y+2.2,bz-d*.25,2.6,1.2,.05,'#1f1a17');for(let l=0;l<4;l++)box('lamp',cx+e-.2,y+2.4+l*.23,bz-d*.21,1.5+rnd()*.5,.05,.02,'#fff')}box('flat',cx,y,bz,9,1.9,.5,'#5a4636')}
  if(t=='case'){counter('#1d1f24','#e9e4da');const gold=bg=='#1c4f8f'?['#16181b','#e8e8ea','#2b5fa8','#d9b7c4']:['#e0b13a','#f3d67a','#d8d8dc','#c98a2a'];for(const s of[-1,1])for(const q of[-.6,2.2,5]){const x=cx+s*(W/2-2.1),z=cz+d*q;box('flat',x,y,z,2.6,.86,.9,'#26282d',{solid:1});box('glass',x,y+.86,z,2.6,.3,.9,'#cfe0e4');for(let g=0;g<9;g++)box('metal',x-1.1+g*.27,y+.88,z-.15+(g%2)*.3,.13,.1,.13,R(gold));box('lamp',x,y+h-.9,z,1.6,.05,.12,'#fff')}
    for(let g=0;g<6;g++){box('flat',cx-W/2+2+g*(W-4)/5,y+1.1,bz,1.5,1.3,.3,'#33363c');for(let l=0;l<4;l++)box('metal',cx-W/2+1.55+g*(W-4)/5+l*.3,y+1.45+(l%2)*.4,bz+d*.2,.16,.2,.08,R(gold))}}
  if(t=='rack'){counter('#e8e2d8','#fff');const cl=['#22262b','#8a2f3a','#e7e1d3','#3b5a7a','#6d7f5a','#c2925a','#4a3352'];for(const s of[-1,1])for(const q of[-.8,1.9,4.6]){const x=cx+s*(W/2-2.3),z=cz+d*q;for(const e of[-1.4,1.4])box('metal',x+e,y,z,.05,1.6,.05,'#1b1b1b');box('metal',x,y+1.58,z,2.9,.05,.05,'#1b1b1b');for(let g=0;g<15;g++)box('flat',x-1.25+g*.18,y+.66,z,.09,.86,.48,R(cl));solids.push({x0:x-1.4,x1:x+1.4,z0:z-.3,z1:z+.3,y0:0,y1:1.6})}
    for(let g=0;g<18;g++)for(let l=0;l<3;l++)box('flat',cx-W/2+2+g*(W-4)/18,y+.8+l*.6,bz,.46,.16+rnd()*.14,.4,R(cl))}
  if(t=='wash'){counter('#dfe6ea','#fff');for(const s of[-1,1])for(let g=0;g<6;g++)for(const l of[0,1]){const x=cx+s*(W/2-.95),z=cz+d*(-1.6+g*1.2);box('flat',x,y+l*.98,z,.8,.94,1.05,'#f1f3f4',l?{}:{solid:1});addGeo('metal',new T.TorusGeometry(.27,.05,8,18),M4(x-s*.41,y+.46+l*.98,z,0,Math.PI/2),'#8b9399');addGeo('flat',new T.CylinderGeometry(.24,.24,.03,16),M4(x-s*.4,y+.46+l*.98,z,0,0,Math.PI/2),'#20303a')}
    box('metal',cx,y+2.3,bz,W-4,.05,.05,'#888');for(let g=0;g<26;g++)box('flat',cx-W/2+2.3+g*(W-4.6)/26,y+1.2,bz,.1,1.1,.5,R(['#fff','#dfe6f0','#2b3440','#9db4c8']))}
  if(t=='gym'){counter('#202326','#d4392f');for(const s of[-1,1]){const x=cx+s*(W/2-2.4);for(const q of[-.6,3.8]){const z=cz+d*q;box('flat',x,y+.4,z,.4,.12,1.5,'#111',{solid:1});box('metal',x,y,z-.5,.3,.4,.08,'#555');box('metal',x,y,z+.5,.3,.4,.08,'#555');for(const e of[-1,1])box('metal',x+e*.55,y,z-d*.55,.07,1.2,.07,'#666');addGeo('metal',new T.CylinderGeometry(.025,.025,2,8),M4(x,y+1.15,z-d*.55,0,0,Math.PI/2),'#c9c9c9');for(const e of[-1,1])addGeo('flat',new T.CylinderGeometry(.24,.24,.12,18),M4(x+e*.85,y+1.15,z-d*.55,0,0,Math.PI/2),'#1a1a1a')}
      box('metal',x,y,cz+d*1.6,2.4,.8,.5,'#2a2d30',{solid:1});for(let g=0;g<7;g++)for(const l of[.42,.84])addGeo('flat',new T.CylinderGeometry(.09,.09,.28,8),M4(x-1+g*.33,y+l,cz+d*1.6,Math.PI/2),'#111')}
    box('glass',cx,y+.5,bz-d*.2,W-3,2.6,.05,'#cfd8dc')}
  if(t=='barb'){counter('#2a1f1a','#c9a46a');for(const s of[-1,1])for(const q of[-.8,1.7,4.2]){const x=cx+s*(W/2-2.6),z=cz+d*q;cyl('metal',x,y,z,.3,.3,.06,'#b9bdc0',18);cyl('metal',x,y,z,.07,.07,.5,'#b9bdc0',10);box('flat',x,y+.5,z,.62,.16,.62,'#7a1f1c',{solid:1});box('flat',x-s*.3,y+.62,z,.12,.75,.6,'#7a1f1c');for(const e of[-.33,.33])box('metal',x,y+.66,z+e,.5,.06,.07,'#d8dadb');box('metal',cx+s*(W/2-.5),y+1,z,.08,1.5,1.3,'#8fa3ad');box('flat',cx+s*(W/2-.7),y+.82,z,.45,.06,1.5,'#3a2a22')}
    for(let g=0;g<14;g++)cyl('flat',cx-4+g*.6,y+1.5,bz,.06,.05,.24,R(['#2f6fa8','#d9d4c8','#a33d5e','#2e7d5b']),8);box('flat',cx,y+1.44,bz,9,.05,.4,'#5a4636')}
  if(t=='flow'){counter('#6d8a5a','#f4efe2');const pt=['#d8434e','#f2b632','#e58ab8','#f4f1ea','#8d5bc4','#ef7d3a'];for(const s of[-1,1])for(let g=0;g<5;g++)for(const l of[0,1]){const x=cx+s*(W/2-1.2-l*1.1),z=cz+d*(-1.4+g*1.55),hh=l?.05:.55,c=R(pt);if(!l)box('flat',x,y,z,.8,.5,1.3,'#8a6b47',{solid:1});cyl('flat',x,y+hh,z,.2,.27,.42,'#b9633f',12);for(let k=0;k<9;k++){const a=k*2.4,r=.09+.05*(k%3);ball('flat',x+Math.cos(a)*r*1.6,y+hh+.62+(k%3)*.1,z+Math.sin(a)*r*1.6,.085,k%4==3?'#3f7a3c':c)}ball('flat',x,y+hh+.46,z,.2,'#3f7a3c')}
    for(let g=0;g<12;g++){cyl('flat',cx-5+g*.9,y+1.2,bz,.12,.16,.3,'#e9e2d4',10);ball('flat',cx-5+g*.9,y+1.66,bz,.2,R(pt))}box('flat',cx,y+1.14,bz,11,.06,.5,'#5a4636')}
  if(t=='tool'){counter('#39424a','#e8a22c');for(const s of[-1,1]){const x=cx+s*(W/2-1.3);for(let g=0;g<3;g++)for(let l=0;l<3;l++)addGeo('flat',new T.TorusGeometry(.31,.13,8,18),M4(x,y+.16+l*.27,cz+d*(3+g*.95),Math.PI/2),'#17181a');solids.push({x0:x-.5,x1:x+.5,z0:Math.min(cz+d*2.5,cz+d*5.4),z1:Math.max(cz+d*2.5,cz+d*5.4),y0:0,y1:.9});box('flat',cx+s*(W/2-.5),y+.9,cz-d*.2,.06,1.7,4,'#b98a4a');for(let g=0;g<11;g++)box('metal',cx+s*(W/2-.58),y+1.1+(g%3)*.45,cz-d*.2-1.8+g*.35,.06,.36,.07,R(['#c7341f','#d8d8d8','#e8a22c','#2f6fa8']));box('metal',x,y,cz-d*.2,.9,.85,3.4,'#4a545c',{solid:1})}
    shelf(cx,bz,W-4,.5,4,['#e8a22c','#c7341f','#39424a','#2f6fa8','#d8d8d8'])}
  if(t=='exch'){counter('#123a52','#e4e0d6');box('glass',cx,y+1.08,kz,6.4,1.1,.05,'#cfe0e4');box('flat',cx,y+2.1,bz-d*.3,6,1.7,.08,'#0b1216');for(let l=0;l<5;l++)for(const e of[-2,.2,1.9])box('lamp',cx+e,y+2.3+l*.28,bz-d*.24,e<0?1.2:.8,.08,.02,'#fff');for(const s of[-1,1]){box('flat',cx+s*5.2,y+.4,cz+d*1.6,.7,.1,3.6,'#3c5a86',{solid:1});box('flat',cx+s*5.55,y+.5,cz+d*1.6,.08,.6,3.6,'#3c5a86');cyl('flat',cx+s*5.6,y,cz+d*4.6,.25,.3,.5,'#8a5f3a');ball('flat',cx+s*5.6,y+.95,cz+d*4.6,.42,'#3f7a3c')}}
}
// the city bank fills the whole front of its block
function bank(x,z){const cx=x+20,cz=z+29.5,W=34,D=15,y=.15,h=4.9,wl='#efe9dc',d=1;
  box('plaster',cx,y,cz-D/2+.2,W,h,.4,wl,{solid:1});for(const s of[-1,1])box('plaster',cx+s*(W/2-.2),y,cz,.4,h,D,wl,{solid:1});flat('pave',cx,y+.015,cz,W-.8,D-.4,'#f7f3ea');
  for(const s of[-1,1])for(let q=0;q<3;q++){const px=cx+s*(5+q*4.5);box('plaster',px,y,cz+D/2-.2,4.2,.6,.3,'#c9bfa8',{solid:1});box('glass',px,y+.6,cz+D/2-.2,4.2,3.1,.08,'#9fb6bf',{solid:1});box('plaster',px+s*2.25,y,cz+D/2-.2,.5,h,.5,wl,{solid:1})}
  for(const s of[-1,1]){box('metal',cx+s*2.8,y,cz+D/2-.2,.2,3.7,.36,'#2b2e31',{solid:1});cyl('plaster',cx+s*3.6,.15,cz+D/2+1.6,.42,.36,4.9,'#fbf6ea',18);solids.push({x0:cx+s*3.6-.4,x1:cx+s*3.6+.4,z0:cz+D/2+1.2,z1:cz+D/2+2,y0:0,y1:5});cyl('plaster',cx+s*10.5,.15,cz+D/2+1.6,.42,.36,4.9,'#fbf6ea',18);solids.push({x0:cx+s*10.5-.4,x1:cx+s*10.5+.4,z0:cz+D/2+1.2,z1:cz+D/2+2,y0:0,y1:5})}
  box('plaster',cx,y+3.7,cz+D/2-.2,W,h-3.7,.4,wl);box('plaster',cx,h+.1,cz+D/2+1,26,.5,2.4,'#e6dcc6');sign('بنك المدينة',cx,h+1.35,cz+D/2+.08,0,16,1.7,'#12523f','#ffffff','CITY BANK');
  const kz=cz-3.2;box('flat',cx,y,kz,17,1.05,.8,'#12523f',{solid:1});box('metal',cx,y+1.05,kz,17.3,.06,1,'#e9e4d6');for(let q=0;q<5;q++){box('glass',cx-7+q*3.5,y+1.11,kz,3.2,.95,.05,'#cfe0e4');box('metal',cx-7+q*3.5,y+1.11,kz-.3,.5,.36,.05,'#1b1d1f')}
  // vault
  box('metal',cx+13,y,cz-5.4,6,3.4,.6,'#7c858b',{solid:1});addGeo('metal',new T.CylinderGeometry(1.35,1.35,.36,36),M4(cx+13,y+1.65,cz-4.95,Math.PI/2),'#a9b2b7');addGeo('metal',new T.TorusGeometry(1.38,.1,10,40),M4(cx+13,y+1.65,cz-4.8),'#5b646a');addGeo('metal',new T.TorusGeometry(.42,.05,8,24),M4(cx+13,y+1.65,cz-4.6),'#d9b45a');for(let k=0;k<4;k++)box('metal',cx+13+Math.cos(k*1.571)*.2,y+1.65+Math.sin(k*1.571)*.2-.03,cz-4.62,k%2?.05:.42,k%2?.42:.05,.05,'#d9b45a');
  for(const q of[-1,1])box('flat',cx+13+q*1.1,y,cz-3.6,.9,.5,.9,'#c9a552');
  for(const q of[0,1]){box('flat',cx-12.6,y,cz-2+q*4,2,.76,1,'#6b4a33',{solid:1});box('metal',cx-12.6,y+.78,cz-2+q*4,.5,.36,.05,'#1b1d1f');box('flat',cx-10.9,y+.42,cz-2+q*4,.5,.08,.5,'#12523f')}
  for(const s of[-1,1]){box('flat',cx+s*9,y+.4,cz+4.6,3.6,.1,.7,'#2c5b4a',{solid:1});box('flat',cx+s*9,y+.5,cz+4.95,3.6,.55,.08,'#2c5b4a');cyl('plaster',cx+s*8.2,y,cz+.6,.34,.34,h,'#f4eee0',18);solids.push({x0:cx+s*8.2-.34,x1:cx+s*8.2+.34,z0:cz+.26,z1:cz+.94,y0:0,y1:5})}
  for(let q=0;q<4;q++){cyl('metal',cx-5.4,y,cz+2+q*1.1,.03,.03,.95,'#d9b45a',8);cyl('metal',cx+5.4,y,cz+2+q*1.1,.03,.03,.95,'#d9b45a',8)}
  for(const s of[-10,-3.4,3.4,10])box('lamp',cx+s,y+h-.08,cz,.5,.05,9,'#fff');
  upper(cx,cz,W,D,h+.15,9.9);rooms.push({x:cx,z:cz},{x:cx-11,z:cz},{x:cx+11,z:cz});
  shops.push({k:'bank',name:'بنك المدينة',cash:9000,x:cx,z:cz,kx:cx,kz:cz-4.4,rx:cx,rz:cz-1.4,fx:cx,fz:cz+D/2+3.4,d,big:1})}
const FAC=[['fa','#fff'],['fa','#f3e3cd'],['fb','#fff'],['fc','#fff'],['fa','#dfe3e2'],['fb','#d8e2ea'],['fc','#e8d8c8'],['fa','#eed2b8']];
function upper(cx,cz,w,d,y,h){const[f,c]=FAC[(rnd()*FAC.length)|0];box(f,cx,y,cz,w,h,d,c,{solid:1});const t=y+h;for(const s of[-1,1]){box('plaster',cx,t,cz+s*(d/2-.15),w,.8,.3,'#cfc6b6');box('plaster',cx+s*(w/2-.15),t,cz,.3,.8,d,'#cfc6b6')}
  for(let i=0;i<3;i++)cyl('flat',cx-w/3+rnd()*w*.6,t,cz-d/3+rnd()*d*.6,.8,.8,1.5,'#e4e2db',14);for(let i=0;i<3;i++)box('metal',cx-w/3+rnd()*w*.6,t,cz-d/3+rnd()*d*.6,1.4,1,1,'#bfc2c2');}
function building(cx,cz,w,d,h,dir){
  const y=.15;box('plaster',cx,y,cz,w,4.15,d,'#b8ab98',{solid:1});
  for(const s of[-1,1]){const z=cz+s*(d/2+.03);for(let i=0;i<4;i++){const x=cx-w/2+w/4*(i+.5);if((i==1&&s==dir)){box('metal',x,y,z,1.9,3,.1,'#3b2d22');box('metal',x+.7,y+1.2,z+s*.08,.08,.4,.08,'#caa64e')}else{box('metal',x,y+.5,z,2.9,2.8,.06,'#33373a');box('glass',x,y+.6,z+s*.03,2.7,2.6,.04,'#7d939c')}}}
  for(const s of[-1,1]){const x=cx+s*(w/2+.03);for(let i=0;i<4;i++){const z=cz-d/2+d/4*(i+.5);box('metal',x,y+.5,z,.06,2.8,2.9,'#33373a');box('glass',x+s*.03,y+.6,z,.04,2.6,2.7,'#7d939c')}}
  box('plaster',cx,y+4,cz,w+.5,.3,d+.5,'#d8cebc');upper(cx,cz,w,d,4.45,h);
}
const shopAt={};
[['0,0,1,1','cafe','قهوة المزاج','',450,'#5b3a28','#f4e4c8'],['1,1,0,1','gold','مجوهرات الذهب','',1800,'#7a5a17','#fff2cc'],['1,3,0,0','groc','بقالة أبو سعد','',500,'#b5312a','#ffffff'],['4,3,0,0','phone','جوالات تك','',1100,'#1c4f8f','#ffffff'],['2,4,1,0','cloth','ملابس الأناقة','',700,'#262326','#f0dfc8'],['5,4,0,0','games','ألعاب الجيل','',800,'#c4561c','#ffffff'],['1,5,1,0','food','مطعم البخاري','',650,'#8c2f1b','#ffe7b8'],['0,3,1,1','pharm','صيدلية الشفاء','',600,'#1f7a4d','#ffffff'],['3,1,0,1','oud','عطور العود','',1000,'#4b2a3b','#f2d9b0'],['5,2,0,1','book','مكتبة المعرفة','',400,'#2c4a52','#ffffff'],['3,5,1,0','bake','مخبز الصباح','',420,'#9c6a2f','#fff6e2'],['2,0,1,1','barb','صالون الأصيل','',300,'#7a1f1c','#fff'],['0,1,1,1','sweet','حلويات الشام','',520,'#b04a6b','#fff4e6'],['2,3,0,0','gym','نادي القوة','',480,'#202326','#ff5a45'],['5,1,0,1','flow','ورود الربيع','',360,'#3f6b3a','#fff'],['2,1,1,1','watch','ساعات الفخامة','',2100,'#1b1d22','#e8cf8a'],['4,4,1,0','tool','عدد وقطع غيار','',560,'#39424a','#ffb53c'],['5,3,1,0','laun','مغسلة النظيف','',280,'#2a7fa8','#fff'],['2,5,1,0','exch','صرافة المدينة','',2600,'#123a52','#ffd76a']].forEach(a=>shopAt[a[0]]=a);
function blocks(){
  for(let i=0;i<N;i++)for(let j=0;j<N;j++){
    const x=bm(i),z=bm(j),cx=x+20,cz=z+20;
    box('pave',cx,0,cz,B,.15,B,'#f3ede2');
    const e=.18;for(const s of[-1,1]){box('plaster',cx,0,cz+s*(20-e/2),B,.17,e,'#dedad0');box('plaster',cx+s*(20-e/2),0,cz,e,.17,B,'#dedad0')}
    const K=i+','+j;
    if(K=='2,2'){station(x,z);continue}
    if(K=='3,2'){gov(x,z);continue}
    if(K=='1,2'){hospital(x,z);continue}
    if(K=='4,1'){bank(x,z);for(const a of[0,1])building(x+10.5+a*19,z+10.5,15,15,3.3*(3+((rnd()*7)|0)),-1);continue}
    if(K=='3,3'||K=='0,5'){park(x,z,K=='0,5');continue}
    for(let a=0;a<2;a++)for(let b=0;b<2;b++){const lx=x+10.5+a*19,lz=z+10.5+b*19,s=shopAt[K+','+a+','+b],d=b?1:-1;
      if(s){shop(s[1],s[2],s[3],s[4],lx,lz,d,s[5],s[6]);upper(lx,lz,15,15,4.45,3.3*(1+((rnd()*4)|0)))}
      else if(denAt[K+','+a+','+b]){den(denAt[K+','+a+','+b],lx,lz,d);upper(lx,lz,15,15,4.45,6.6)}
      else if(rnd()<.12){flat('asphalt',lx,.17,lz,15,15,'#ddd');for(let q=0;q<5;q++)flat('flat',lx-6+q*3,.19,lz,.1,5,'#eee');spots.lots??=[];spots.lots.push([lx-4.5,lz],[lx+1.5,lz])}
      else building(lx,lz,15,15,3.3*(2+((rnd()**1.6*11)|0)),d)}
    for(let t=0;t<4;t++){const o=5+t*10;for(const[px,pz]of[[x+o,z+1.4],[x+o,z+B-1.4]])if(rnd()<.55)(rnd()<.5?palms:trees).push([px,pz,.85+rnd()*.35])}
  }
}
function station(x,z){const cx=x+20,cz=z+10;
  hall(cx,cz);box('fb',cx,4.5,cz,34,6.6,14.6,'#eef2f5',{solid:1});box('plaster',cx,10.5,cz,34.6,.7,15.2,'#e9e6df');
  for(const s of[-1,1])box('plaster',cx+s*13,.15,cz+.2,8,12.2,15.4,'#e6dfd1',{solid:1});
  box('flat',cx,8.4,cz+7.45,18,1.9,.3,'#15407f');sign('مركز الشرطة',cx,9.35,cz+7.63,0,17,1.75,'#15407f','#ffffff','POLICE STATION');
  box('plaster',cx,4.2,cz+9,9,.35,4.4,'#e9e6df');for(const s of[-1,1])cyl('plaster',cx+s*4,.15,cz+10.7,.22,.22,4.1,'#e9e6df');
  
  flat('asphalt',cx,.17,z+29.5,38,15,'#e2e2e2');for(let q=0;q<11;q++)flat('flat',cx-17.5+q*3.5,.185,z+30,.12,5.6,'#f2f2f2');
  for(const s of[-1,1]){cyl('metal',cx+s*12,.15,z+20,.07,.05,8,'#cfd2d2');decals.push({flag:1,x:cx+s*12+1.1,y:7.3,z:z+20,ry:0,w:2.1,h:1.3,bg:s<0?'#15407f':'#f4f4f4'})}
  spots.station={x:cx,z:z+21.5};spots.drop={x:cx,z:z+20.5};spots.pcars=[];for(let q=0;q<10;q++)spots.pcars.push([cx-15.75+q*3.5,z+30,0]);
  spots.curb=[];for(let q=0;q<4;q++)spots.curb.push([rc(3)-5.75,z+6+q*6.2,0]);
}
// open reception hall on the station's ground floor
function hall(cx,cz){const y=.15,wl='#e8e6e0';box('plaster',cx,y,cz-7,18,4.35,.6,wl,{solid:1});flat('pave',cx,y+.015,cz,18,14.6,'#f4f6f8');
  for(const s of[-1,1]){box('metal',cx+s*5.9,y,cz+7.1,6,.4,.24,'#2b2e31',{solid:1});box('glass',cx+s*5.9,y+.4,cz+7.1,6,3.5,.08,'#9fb6bf',{solid:1});box('metal',cx+s*2.85,y,cz+7.1,.16,4,.26,'#2b2e31',{solid:1})}box('metal',cx,y+3.9,cz+7.1,18,.45,.26,'#2b2e31');
  const dz=cz-2.6;box('flat',cx,y,dz,8,1.05,.8,'#123a75',{solid:1});box('metal',cx,y+1.05,dz,8.3,.06,1.05,'#e4e0d6');for(const s of[-1,1]){box('flat',cx+s*3.9,y,dz-1.4,.5,1.05,2.4,'#123a75',{solid:1});box('metal',cx+s*1.6,y+1.11,dz-.1,.62,.42,.05,'#1b1d1f')}
  for(const s of[-1,1])for(const q of[0,3]){box('flat',cx+s*7.6,y+.4,cz+1+q,.7,.1,2.3,'#3c5a86',{solid:1});box('flat',cx+s*7.95,y+.5,cz+1+q,.08,.6,2.3,'#3c5a86');for(const e of[-.9,.9])box('metal',cx+s*7.6,y,cz+1+q+e,.5,.4,.06,'#444')}
  sign('الاستقبال والبلاغات',cx,3.3,cz-6.66,0,8,1,'#15407f','#ffffff');for(const s of[-4,0,4])box('lamp',cx+s,4.42,cz,.4,.05,8,'#fff');
  spots.desk={x:cx,z:dz+1.35,kx:cx,kz:dz-1.1};rooms.push({x:cx,z:cz-1})}
// a flat the rapid-response team can storm: one front door, two rooms
function den(name,cx,cz,d){const y=.15,h=4.3,W=15,D=15,wl='#a99c88',i=dens.length,t=.4;
  box('plaster',cx,y,cz-d*(D/2-t/2),W,h,t,wl,{solid:1});for(const s of[-1,1])box('plaster',cx+s*(W/2-t/2),y,cz,t,h,D,wl,{solid:1});
  for(const s of[-1,1]){box('plaster',cx+s*4.2,y,cz+d*(D/2-t/2),6.6,h,t,wl,{solid:1});box('metal',cx+s*4.2,y+1.3,cz+d*(D/2+.02),2.2,1.6,.08,'#2f3336');box('glass',cx+s*4.2,y+1.4,cz+d*(D/2+.05),2,1.4,.05,'#5e6d74')}
  box('plaster',cx,y+2.6,cz+d*(D/2-t/2),1.8,h-2.6,t,wl);flat('pave',cx,y+.015,cz,W-.8,D-.4,'#c9b79c');
  box('plaster',cx-2.6,y,cz-d*.6,9,h,.25,'#c7bba6',{solid:1});box('plaster',cx+5.9,y,cz-d*.6,2.6,h,.25,'#c7bba6',{solid:1});
  box('flat',cx-3.5,y,cz+d*3.4,2.2,.75,1.1,'#5a4636',{solid:1});box('flat',cx-6,y,cz+d*1.2,1.2,1.3,1.2,'#7a6242',{solid:1});box('flat',cx+5.6,y,cz+d*2.6,1,.45,2.4,'#5c3b3b',{solid:1});box('flat',cx-4.6,y,cz-d*5,2.4,1.05,1.2,'#7a6242',{solid:1});box('flat',cx+4.8,y,cz-d*5.6,1.3,1.4,1.3,'#6b5437',{solid:1});box('flat',cx,y,cz-d*3.6,1.4,.75,1,'#5a4636',{solid:1});
  for(const s of[-3.5,3.2])box('lamp',cx,y+h-.08,cz+s,3,.05,.25,'#ffe9c4');
  const s={x0:cx-.9,x1:cx+.9,z0:cz+d*(D/2-t/2)-.12,z1:cz+d*(D/2-t/2)+.12,y0:0,y1:2.7,door:1};solids.push(s);rooms.push({x:cx,z:cz});
  dens.push({i,name,x:cx,z:cz,d,s,dx:cx,dz:cz+d*(D/2-.2),ox:cx,oz:cz+d*(D/2+2.2),g:[[cx-3.6,cz+d*1.7],[cx+4,cz-d*3],[cx-1.8,cz-d*5.4],[cx+3.8,cz+d*4.6]],open:0})}
export function setDoor(i,o){const q=dens[i];if(!q||q.open==o)return;q.open=o;q.s.y0=o?99:0;for(let x=ci(q.s.x0);x<=ci(q.s.x1);x++)for(let z=ci(q.s.z0);z<=ci(q.s.z1);z++)wall[z*G+x]=o?0:1;if(q.o)q.o.rotation.y=o?-q.d*1.9:0}
const denAt={'4,0,0,1':'بيت الحي الشمالي','0,4,1,1':'مستودع الغرب','5,5,0,0':'شقة الحي الجنوبي'};
function hospital(x,z){const cx=x+20,cz=z+10;
  box('plaster',cx,.15,cz,34,4.3,14.6,'#dfe6e6',{solid:1});box('fb',cx,4.45,cz,34,13.2,14.6,'#f2f7f7',{solid:1});box('plaster',cx,17.65,cz,34.6,.7,15.2,'#eef0ee');for(const s of[-1,1])box('plaster',cx+s*14.5,.15,cz+.2,5.5,18.6,15.4,'#eef0ee',{solid:1});
  for(let q=0;q<6;q++){if(q==2||q==3)continue;box('glass',cx-10+q*4,.9,cz+7.36,3.2,2.8,.08,'#8fa8b0')}box('metal',cx,.15,cz+7.36,6.4,3.4,.1,'#2b2e31');box('glass',cx,.25,cz+7.42,6,3.2,.06,'#a9c3c9');
  box('plaster',cx,4.0,cz+9.6,12,.4,5.4,'#2f8f7a');for(const s of[-1,1])cyl('plaster',cx+s*5.4,.15,cz+11.7,.2,.2,3.9,'#eef0ee');
  box('flat',cx,5.2,cz+7.45,15,1.9,.3,'#1f7f6c');sign('مستشفى المدينة',cx,6.15,cz+7.63,0,14.4,1.75,'#1f7f6c','#ffffff','CITY HOSPITAL');sign('الإسعاف والطوارئ',cx,4.2,cz+12.33,0,7,.62,'#c22f2a','#ffffff');
  flat('asphalt',cx,.17,z+29.5,38,15,'#e2e2e2');for(let q=0;q<9;q++)flat('flat',cx-14+q*3.5,.185,z+30,.12,5.6,'#f2f2f2');
  spots.hosp={x:cx,z:z+20.6};spots.acars=[];for(const q of[3,4])spots.acars.push([cx-12.25+q*3.5,z+30,0]);spots.ucars=[0,1,6,7].map(q=>[cx-12.25+q*3.5,z+30,0])}
function gov(x,z){const cx=x+20,cz=z+11;
  shop('gov','خزينة الحكومة','',5000,cx,z+10.5,1,'#6d5a34','#fff6df');
  for(const s of[-1,1]){box('fa',cx+s*12.2,.15,cz-.5,9.2,13.2,15,'#fbf4e6',{solid:1})}
  box('fa',cx,4.45,cz-.5,15.4,8.9,15,'#fbf4e6',{solid:1});box('plaster',cx,13.35,cz-.5,34.6,.8,16,'#efe6d3');
  for(let q=0;q<8;q++){const px=cx-15.4+q*4.4;if(Math.abs(px-cx)<3)continue;cyl('plaster',px,.15,cz+9.4,.5,.42,11,'#f6eedd',16);solids.push({x0:px-.5,x1:px+.5,z0:cz+8.9,z1:cz+9.9,y0:0,y1:11})}
  box('plaster',cx,11.1,cz+8.6,34,1.6,3,'#f6eedd');sign('دار الحكومة',cx,11.9,cz+10.13,0,12,1.3,'#f6eedd','#5b4720');
  addGeo('dome',new T.SphereGeometry(4.6,28,14,0,6.283,0,1.571),M4(cx,14.1,cz-.5),'#a98b46');cyl('plaster',cx,14,cz-.5,4.8,4.8,1.2,'#f6eedd',28);cyl('metal',cx,18.6,cz-.5,.08,.03,3,'#caa64e');
  flat('grass',cx-12,.17,z+30,11,12,'#dfe6cf');flat('grass',cx+12,.17,z+30,11,12,'#dfe6cf');for(const s of[-1,1])for(let q=0;q<3;q++)palms.push([cx+s*12,z+26+q*4.4,1.15]);
  cyl('plaster',cx,.15,z+31,3.3,3.3,.6,'#e2d8c4',28);cyl('water',cx,.6,z+31,3,3,.2,'#8fc0cc',28);cyl('plaster',cx,.15,z+31,.4,.3,2,'#e2d8c4');solids.push({x0:cx-3,x1:cx+3,z0:z+28,z1:z+34,y0:0,y1:.9});
}
function park(x,z,play){const cx=x+20,cz=z+20;flat('grass',cx,.165,cz,33,33,'#e6ecd8');flat('pave',cx,.18,cz,3.4,33,'#fff3dc');flat('pave',cx,.181,cz,33,3.4,'#fff3dc');
  cyl('plaster',cx,.15,cz,4.4,4.4,.5,'#e2d8c4',30);cyl('water',cx,.5,cz,4.1,4.1,.18,'#8fc0cc',30);solids.push({x0:cx-4,x1:cx+4,z0:cz-4,z1:cz+4,y0:0,y1:.8});
  for(let q=0;q<16;q++){const px=x+5+rnd()*30,pz=z+5+rnd()*30;if(Math.abs(px-cx)<3||Math.abs(pz-cz)<3||Math.hypot(px-cx,pz-cz)<6)continue;(rnd()<.4?palms:trees).push([px,pz,1+rnd()*.5])}
  for(const s of[-1,1])for(const t of[-1,1]){const bx=cx+s*2.6,bz=cz+t*9;box('flat',bx,.55,bz,.55,.08,2,'#8a5f3a',{solid:1});box('flat',bx+s*.27,.6,bz,.07,.55,2,'#8a5f3a');for(const q of[-.8,.8])box('metal',bx,.15,bz+q,.45,.42,.08,'#2c2e30')}
}
const lampAt=[],NU={value:0};let NM=null;
// night: street lamps, lit windows and signs. k goes 0 (day) .. 1 (night), wet 0..1
export function setNight(k,wet){NU.value=k;if(!NM)return;NM.pool.material.opacity=k;NM.pool.visible=k>.03;NM.m.lamp.color.setScalar(.8+k*.9);for(const s of NM.sg)s.emissiveIntensity=.22+k*.75;NM.m.asphalt.roughness=.93-wet*.62;NM.m.pave.roughness=.86-wet*.45;NM.m.asphalt.envMapIntensity=1+wet*.9;if(cm){cm.head.emissiveIntensity=.12+k*3;cm.beam.opacity=k*.5;cm.beam.visible=k>.05;cm.tail.emissiveIntensity=.35+k*1.1}}
function roads(){
  flat('asphalt',0,0,0,2*H,2*H);
  for(let i=0;i<=N;i++)for(let j=0;j<N;j++){const c=rc(i),m=bm(j)+20;
    for(let q=-3;q<=3;q++){flat('flat',c,.012,m+q*5,.14,2.4,'#e9e6dc');flat('flat',m+q*5,.012,c,2.4,.14,'#e9e6dc')}
    for(const s of[-1,1]){flat('flat',c+s*4.6,.012,m,.1,34,'#cfccc2');flat('flat',m,.012,c+s*4.6,34,.1,'#cfccc2');for(let w=0;w<9;w++){flat('flat',c-5.6+w*1.4,.013,m+s*18.6,.7,2.2,'#ecebe4');flat('flat',m+s*18.6,.013,c-5.6+w*1.4,2.2,.7,'#ecebe4')}}
  }
  for(let i=0;i<=N;i++)for(let j=0;j<N;j++)for(const t of[8,32]){const s=(i+j)%2?1:-1;for(const v of[0,1]){const a=rc(i)+s*(i==0?1:i==N?-1:1)*(i==0?s:i==N?s:1)*7.6,b=bm(j)+t;const[x,z]=v?[b,a]:[a,b],q=a>rc(i)?-1:1;
    cyl('metal',x,.15,z,.11,.07,7.2,'#4a4e50',8);lampAt.push([x+(v?0:q*2.1),z+(v?q*2.1:0)]);box('metal',x+(v?0:q*1.1),7.25,z+(v?q*1.1:0),v?.12:2.4,.1,v?2.4:.12,'#4a4e50');box('lamp',x+(v?0:q*2.1),7.16,z+(v?q*2.1:0),v?.26:.7,.08,v?.7:.26,'#fff')}}
  // traffic lights at inner crossings
  for(let i=1;i<N;i++)for(let j=1;j<N;j++)for(const[s,t]of[[1,1],[-1,-1]]){const x=rc(i)+s*7.6,z=rc(j)+t*7.6;cyl('metal',x,.15,z,.09,.08,4.6,'#2f3234',8);box('metal',x,3.6,z,.4,1.15,.4,'#1e2021');for(let q=0;q<3;q++)for(const v of[-1,1]){box('flat',x,3.72+q*.35,z+v*.2,.2,.2,.05,['#2fbf6a','#5a4a1a','#5a1f1a'][q])}}
  // surroundings
  flat('sand',0,-.06,0,1500,1500);
  for(let i=0;i<70;i++){const a=i/70*6.283,r=250+rnd()*170,w=14+rnd()*16;const[f,c]=FAC[(rnd()*8)|0];box(f,Math.cos(a)*r,0,Math.sin(a)*r,w,3.3*(2+((rnd()*13)|0)),w,c)}
  for(let i=0;i<60;i++){const a=rnd()*6.283,r=H+10+rnd()*50,m=Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)));palms.push([Math.cos(a)*r/m,Math.sin(a)*r/m,.9+rnd()*.5])}
  for(const s of[-1,1]){box('plaster',0,0,s*(H+.4),2*H+1.6,1,.5,'#d9cfbd',{solid:1});box('plaster',s*(H+.4),0,0,.5,1,2*H+1.6,'#d9cfbd',{solid:1})}
}
// ---------- navigation grid (1 m cells)
export const G=2*H|0,walk=new Uint8Array(G*G),road=new Uint8Array(G*G),wall=new Uint8Array(G*G);
const ci=v=>Math.max(0,Math.min(G-1,Math.floor(v+H)));export const cell=(x,z)=>ci(z)*G+ci(x);
const bins={},bkey=(x,z)=>(Math.floor(x/12)+50)*200+Math.floor(z/12)+50;
function nav(){
  for(const s of solids){for(let x=Math.floor(s.x0/12);x<=Math.floor(s.x1/12);x++)for(let z=Math.floor(s.z0/12);z<=Math.floor(s.z1/12);z++)(bins[(x+50)*200+z+50]??=[]).push(s);
    if(s.y0>1.5||s.door)continue;const f=(a,e,ro)=>{for(let z=ci(s.z0-e+(ro?.5:0));z<=ci(s.z1+e-(ro?.5:0));z++)for(let x=ci(s.x0-e+(ro?.5:0));x<=ci(s.x1+e-(ro?.5:0));x++)a[z*G+x]=1};
    f(walk,.55,1);if(s.y1>1.7)f(wall,0,0)}
  for(let z=0;z<G;z++)for(let x=0;x<G;x++){const a=(x+.5)%P,b=(z+.5)%P;if(!((a>1.5&&a<R-1.5)||(b>1.5&&b<R-1.5)))road[z*G+x]=1}
}
export const near=(x,z)=>{const o=[],a=Math.floor(x/12),b=Math.floor(z/12);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const l=bins[(a+i+50)*200+b+j+50];if(l)o.push(...l)}return o};
// push a circle out of walls; returns true when it touched something
export function slide(p,r,y=1){let hit=false;for(const s of near(p.x,p.z)){if(s.y0>y||s.y1<.3)continue;const qx=Math.max(s.x0,Math.min(p.x,s.x1)),qz=Math.max(s.z0,Math.min(p.z,s.z1));let dx=p.x-qx,dz=p.z-qz,d=dx*dx+dz*dz;if(d>=r*r)continue;hit=true;if(d>1e-8){d=Math.sqrt(d);p.x=qx+dx/d*r;p.z=qz+dz/d*r}else{const m=[p.x-s.x0,s.x1-p.x,p.z-s.z0,s.z1-p.z],i=m.indexOf(Math.min(...m));if(i==0)p.x=s.x0-r;if(i==1)p.x=s.x1+r;if(i==2)p.z=s.z0-r;if(i==3)p.z=s.z1+r}}
  p.x=Math.max(-H+r,Math.min(H-r,p.x));p.z=Math.max(-H+r,Math.min(H-r,p.z));return hit}
export function clear(g,x0,z0,x1,z1,st=.5){const d=Math.hypot(x1-x0,z1-z0),n=Math.ceil(d/st);for(let i=0;i<=n;i++)if(g[cell(x0+(x1-x0)*i/n,z0+(z1-z0)*i/n)])return false;return true}
// A* over the grid
const gs=new Float32Array(G*G),from=new Int32Array(G*G),seen=new Int32Array(G*G);let stamp=0;
export function path(g,x0,z0,x1,z1){
  if(clear(g,x0,z0,x1,z1))return[[x1,z1]];
  const free=c=>{if(!g[c])return c;for(let r=1;r<9;r++)for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){const q=c+a*G+b;if(q>=0&&q<G*G&&!g[q])return q}return c};
  const s=free(cell(x0,z0)),t=free(cell(x1,z1)),tx=t%G,tz=t/G|0;stamp++;const hk=[0],hv=[s];
  const push=(k,v)=>{let i=hk.length;hk.push(k);hv.push(v);while(i>0){const p=(i-1)>>1;if(hk[p]<=k)break;hk[i]=hk[p];hv[i]=hv[p];i=p}hk[i]=k;hv[i]=v};
  const pop=()=>{const v=hv[0],k=hk.pop(),w=hv.pop();if(hk.length){let i=0;for(;;){let c=2*i+1;if(c>=hk.length)break;if(c+1<hk.length&&hk[c+1]<hk[c])c++;if(hk[c]>=k)break;hk[i]=hk[c];hv[i]=hv[c];i=c}hk[i]=k;hv[i]=w}return v};
  gs[s]=0;seen[s]=stamp;from[s]=-1;let ok=false,it=0;
  while(hk.length&&it++<60000){const c=pop();if(c==t){ok=true;break}const cx=c%G,cz=c/G|0;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){if(!a&&!b)continue;const nx=cx+b,nz=cz+a;if(nx<0||nz<0||nx>=G||nz>=G)continue;const q=nz*G+nx;if(g[q]||(a&&b&&(g[cz*G+nx]||g[nz*G+cx])))continue;const v=gs[c]+(a&&b?1.414:1);if(seen[q]!=stamp||v<gs[q]-1e-3){seen[q]=stamp;gs[q]=v;from[q]=c;push(v+1.25*Math.hypot(nx-tx,nz-tz),q)}}}
  if(!ok)return[[x1,z1]];
  const pts=[];for(let c=t;c>=0;c=from[c])pts.push([c%G-H+.5,(c/G|0)-H+.5]);pts.reverse();
  const out=[];let i=0;while(i<pts.length-1){let j=Math.min(pts.length-1,i+40);while(j>i+1&&!clear(g,pts[i][0],pts[i][1],pts[j][0],pts[j][1]))j--;out.push(pts[j]);i=j}
  if(!g[cell(x1,z1)])out.push([x1,z1]);return out}
// ---------- build
export function build(scene,tex){
  roads();blocks();nav();
  for(const q of dens){const g=new T.Group(),m=new T.Mesh(new T.BoxGeometry(1.74,2.6,.1),new T.MeshStandardMaterial({color:'#4a2f22',roughness:.6}));m.position.set(.87,1.3,0);const k=new T.Mesh(new T.BoxGeometry(.06,.3,.22),new T.MeshStandardMaterial({color:'#c9a552',metalness:.8,roughness:.3}));k.position.set(1.6,1.1,0);g.add(m,k);m.castShadow=true;g.position.set(q.x-.87,.15,q.dz);scene.add(g);q.o=g;q.open=1;setDoor(q.i,0)}
  const w=(n,srgb=1)=>{const t=tex[n];t.wrapS=t.wrapT=T.RepeatWrapping;if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
  const std=(o)=>new T.MeshStandardMaterial({vertexColors:true,roughness:.9,...o});
  const fac=n=>std({map:w(n),normalMap:w(n+'_n',0),roughnessMap:w(n+'_r',0),metalnessMap:w(n+'_r',0),metalness:1,roughness:1,envMapIntensity:1.1,onBeforeCompile:q=>{q.uniforms.uN=NU;q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\nuniform float uN;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{vec2 c=floor(vMapUv*4.);float h=fract(sin(dot(c,vec2(12.98,78.23))+floor(vViewPosition.x*0.)) *43758.5);totalEmissiveRadiance+=uN*smoothstep(.2,.75,metalnessFactor)*step(.5,h)*mix(vec3(1.,.66,.3),vec3(.75,.85,1.),step(.86,h))*(.16+h*.34)*(.55+.45*fract(vMapUv.y*4.));}')}});
  const mats={asphalt:std({map:w('asphalt'),normalMap:w('asphalt_n',0),roughness:.93}),pave:std({map:w('pave'),normalMap:w('pave_n',0),roughness:.86}),plaster:std({map:w('plaster'),roughness:.92}),grass:std({map:w('grass'),roughness:1}),sand:std({map:w('sand'),roughness:1}),
    glass:std({roughness:.06,metalness:.4,transparent:true,opacity:.55,envMapIntensity:1.5}),metal:std({roughness:.42,metalness:.55}),flat:std({roughness:.72}),dome:std({roughness:.28,metalness:.9}),water:std({roughness:.05,metalness:.2,normalMap:w('water_n',0)}),
    lamp:new T.MeshBasicMaterial({color:'#fff7e6'}),fa:fac('fa'),fb:fac('fb'),fc:fac('fc')};
  for(const m in bk){const k=bk[m],g=new T.BufferGeometry();for(const[a,n,s]of[['position','p',3],['normal','n',3],['uv','u',2],['color','c',3]])g.setAttribute(a,new T.Float32BufferAttribute(k[n],s));const o=new T.Mesh(g,mats[m]);o.receiveShadow=true;o.castShadow=!['asphalt','sand','grass','glass','lamp','water'].includes(m);o.name=m;o.matrixAutoUpdate=false;scene.add(o);delete bk[m]}
  NM={m:mats,sg:[]};{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,4,64,64,64);r.addColorStop(0,'rgba(255,214,150,.95)');r.addColorStop(.45,'rgba(255,196,120,.38)');r.addColorStop(1,'rgba(255,180,90,0)');g.fillStyle=r;g.fillRect(0,0,128,128);const pg=new T.PlaneGeometry(21,21);pg.rotateX(-Math.PI/2);const o=new T.InstancedMesh(pg,new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,fog:false}),lampAt.length),q=new T.Object3D();lampAt.forEach(([x,z],i)=>{q.position.set(x,.2,z);q.updateMatrix();o.setMatrixAt(i,q.matrix)});o.frustumCulled=false;o.visible=false;o.renderOrder=1;scene.add(o);NM.pool=o}
  for(const d of decals){const t=d.flag?null:textTex(d.txt,d.bg,d.fg,1024,Math.round(1024*d.h/d.w),d.sub);const o=new T.Mesh(new T.PlaneGeometry(d.w,d.h),new T.MeshStandardMaterial(d.flag?{color:d.bg,side:T.DoubleSide}:{map:t,roughness:.5,emissive:'#fff',emissiveMap:t,emissiveIntensity:.22}));if(!d.flag)NM.sg.push(o.material);o.position.set(d.x,d.y,d.z);o.rotation.y=d.ry;scene.add(o)}
  flora(scene,tex)
}
function flora(scene,tex){
  for(const n of['leaf','palm'])tex[n].colorSpace=T.SRGBColorSpace;
  const lm=n=>new T.MeshStandardMaterial({map:tex[n],alphaTest:.45,side:T.DoubleSide,roughness:.85,envMapIntensity:.6}),bark=new T.MeshStandardMaterial({color:'#7d664c',roughness:1});
  const merge=(l)=>{const g=new T.BufferGeometry();for(const[a,s]of[['position',3],['normal',3],['uv',2]]){const o=[];for(const q of l)for(const v of q.attributes[a].array)o.push(v);g.setAttribute(a,new T.Float32BufferAttribute(o,s))}return g};
  const leaves=[];for(let i=0;i<15;i++){const q=new T.PlaneGeometry(2.7,2.7).toNonIndexed(),a=i*2.4,h=3.9+(i%5)*.52,r=.2+.75*((i*.37)%1);q.applyMatrix4(M4(Math.cos(a)*r,h,Math.sin(a)*r,(i%3-1)*.6,a*1.7,0));const p=q.attributes.position,n=q.attributes.normal;for(let k=0;k<p.count;k++){const v=new T.Vector3(p.getX(k),p.getY(k)-4,p.getZ(k)).normalize();n.setXYZ(k,v.x,Math.abs(v.y)*.6+.4,v.z)}leaves.push(q)}
  const trunk=new T.CylinderGeometry(.1,.17,3.6,7).toNonIndexed();trunk.translate(0,1.8,0);
  const fr=[];for(let i=0;i<18;i++){const q=new T.PlaneGeometry(3.4,1.5,6,2),p=q.attributes.position,up=.75-.95*((i*.618)%1);for(let k=0;k<p.count;k++){const x=p.getX(k)+1.7,z=p.getY(k);p.setXYZ(k,x*Math.cos(up*.6),x*Math.sin(up)*.8-x*x*.13-Math.abs(z)*.35,z)}q.computeVertexNormals();const e=q.toNonIndexed(),n=e.attributes.normal;for(let k=0;k<n.count;k++)n.setXYZ(k,n.getX(k)*.4,.9,n.getZ(k)*.4);e.applyMatrix4(M4(0,6.3,0,0,i*2.399,0));fr.push(e)}
  const pt=new T.CylinderGeometry(.16,.26,6.4,8,10),pp=pt.attributes.position;for(let k=0;k<pp.count;k++){const y=Math.round((pp.getY(k)+3.2)/.64);const s=y%2?1.12:.94;pp.setX(k,pp.getX(k)*s);pp.setZ(k,pp.getZ(k)*s)}pt.translate(0,3.2,0);pt.computeVertexNormals();
  const put=(g,m,l)=>{const o=new T.InstancedMesh(g,m,l.length),q=new T.Object3D();l.forEach(([x,z,s],i)=>{q.position.set(x,gy(x,z),z);q.scale.setScalar(s);q.rotation.y=i*1.9;q.updateMatrix();o.setMatrixAt(i,q.matrix)});o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;scene.add(o)};
  put(merge(leaves),lm('leaf'),trees);put(trunk,bark,trees);put(merge(fr),lm('palm'),palms);put(pt.toNonIndexed(),bark,palms);
}
// ---------- cars: a lofted body with cut wheel arches, real window openings, cabin and driver. suv=1 is the tall version
export const WB=1.42,WR=.345,TW=.8; // axle distance from centre, wheel radius, half track
const carG=[];
function carGeo(suv){
  const U=suv?.13:0,lerp=(a,t)=>{for(let i=1;i<a.length;i++)if(t<=a[i][0]){let u=(t-a[i-1][0])/(a[i][0]-a[i-1][0]);u=u*u*(3-2*u)*.5+u*.5;return a[i-1][1]+(a[i][1]-a[i-1][1])*u}return a.at(-1)[1]};
  const wd=[[-2.36,.7],[-2.3,.8],[-2.1,.87],[-1.5,.905],[1.3,.905],[1.9,.875],[2.22,.77],[2.36,.6]],tp=suv?[[-2.36,1.0],[-2.28,1.08],[-1.6,1.11],[-.9,1.1],[1,1.08],[1.7,1.03],[2.15,.93],[2.36,.78]]:[[-2.36,.88],[-2.25,.99],[-1.6,1.02],[-.9,1.0],[1,.965],[1.6,.895],[2.1,.79],[2.3,.7],[2.36,.63]],bt=[[-2.36,.44],[-2.15,.3],[-1.9,.24],[2,.22],[2.2,.26],[2.36,.36]];
  const arch=z=>{let b=lerp(bt,z)+U*.6;for(const w of[WB,-WB]){const d=Math.abs(z-w),r=.43;if(d<r)b=Math.max(b,WR+Math.sqrt(r*r-d*d)*.97)}return b};
  const zs=[];for(let i=0;i<=28;i++)zs.push(-2.36+4.72*(.5-.5*Math.cos(i/28*Math.PI)));for(const w of[WB,-WB])for(let i=-7;i<=7;i++)zs.push(w+Math.sin(i/7*1.5708)*.431);zs.sort((a,b)=>a-b);
  // sides and top as one skin, open underneath
  const ring=z=>{const w=lerp(wd,z),t=lerp(tp,z),b=arch(z),q=Math.max(b+.02,.55+U*.6),h=[[w*.955,b],[w*.985,b+(q-b)*.45],[w,q],[w*.995,q+(t-q)*.3],[w*.965,q+(t-q)*.66],[w*.93,t-.055],[w*.86,t-.012],[w*.5,t+.016],[0,t+.022]];return[...h.map(([x,y])=>[-x,y]),...h.slice(0,-1).reverse()]};
  const p=[],ix=[],n=17;for(const z of zs)for(const[x,y]of ring(z))p.push(x,y,z);for(let i=0;i<zs.length-1;i++)for(let k=0;k<n-1;k++){const a=i*n+k,b=a+n;ix.push(a,a+1,b,a+1,b+1,b)}
  for(const e of[0,zs.length-1]){const b=p.length/3,r=ring(zs[e]);for(const[x,y]of r)p.push(x,y,zs[e]);p.push(0,.6+U,zs[e]);for(let k=0;k<n-1;k++)e?ix.push(b+k,b+k+1,b+n):ix.push(b+k,b+n,b+k+1)}
  const body=new T.BufferGeometry();body.setAttribute('position',new T.Float32BufferAttribute(p,3));body.setIndex(ix);body.computeVertexNormals();
  const by=(suv?1.07:.975),ry=suv?1.7:1.415,rx=suv?.7:.625,bx0=.845,A0=suv?1.12:1.14,A1=suv?.5:.3,C1=suv?-1.95:-1.12,C0=suv?-2.26:-1.88,B=suv?-.42:-.38,D=-1.42;
  const quad=(l)=>{const g=new T.BufferGeometry(),o=[];for(const[a,b,c,d]of l)o.push(...a,...b,...c,...a,...c,...d);g.setAttribute('position',new T.Float32BufferAttribute(o,3));g.computeVertexNormals();return g};
  const side=(z,k,o=0)=>[bx0+(rx-bx0)*k+o,by+(ry-by)*k,z],mr=v=>[-v[0],v[1],v[2]];// k: 0 belt, 1 roof edge
  const zA=k=>A0+(A1-A0)*k,zC=k=>C0+(C1-C0)*k,both=f=>{const[a,b,c,d]=f;return[[a,b,c,d],[mr(b),mr(a),mr(d),mr(c)]]};
  const paint=[body],gl=[],strip=(z0,z1,k0=0,k1=1,o=0)=>both([side(z0(k0),k0,o),side(z1(k0),k0,o),side(z1(k1),k1,o),side(z0(k1),k1,o)]);
  const a2=k=>zA(k)-.075,c2=k=>suv?-1.98+.12*k:-1.46+.36*k,L=[];
  L.push(...strip(zA,a2),...strip(c2,zC),...strip(k=>B+.045,k=>B-.045),...strip(k=>zA(k),k=>zC(k),.93,1.0));
  if(suv)L.push(...strip(k=>D+.04,k=>D-.04));paint.push(quad(L));
  const fr=k=>{const[x,y,z]=side(zA(k),k);return[x,y,z]},re=k=>side(zC(k),k);paint.push(quad([[mr(fr(.95)),fr(.95),fr(1),mr(fr(1))],[re(.94),mr(re(.94)),mr(re(1)),re(1)]]));
  const rg=new T.BoxGeometry(rx*2,.05,A1-C1,8,1,8),rp=rg.attributes.position;for(let i=0;i<rp.count;i++){const x=rp.getX(i)/rx,z=rp.getZ(i)/((A1-C1)/2);if(rp.getY(i)>0)rp.setY(i,.012+.05*(1-x*x)*(1-z*z*.55))}rg.translate(0,ry,(A1+C1)/2);rg.computeVertexNormals();paint.push(rg);
  gl.push(quad([[mr(fr(.02)),fr(.02),fr(.95),mr(fr(.95))],[re(.03),mr(re(.03)),mr(re(.94)),re(.94)],...strip(a2,k=>B+.045,0,.93,-.012),...strip(k=>B-.045,suv?k=>D+.04:c2,0,.93,-.012),...(suv?strip(k=>D-.04,c2,0,.93,-.012):[])]));
  const bx=(x,y,z,w,h,d,ry=0)=>{const g=new T.BoxGeometry(w,h,d);if(ry)g.rotateY(ry);g.translate(x,y,z);return g},V=U;
  // black trim: grille, lower bumpers, sills, arch liners, seams, mirrors, belt line
  const dark=[bx(0,.6+V,2.35,.92,.15,.05),bx(0,.4+V,2.27,1.25,.15,.12),bx(0,.42+V,-2.31,1.3,.15,.1),bx(0,.27+V*.6,0,1.62,.12,1.95)],chrome=[bx(0,.6+V,2.385,.12,.09,.02)];
  for(let i=0;i<4;i++)chrome.push(bx(0,.545+V+i*.037,2.38,.9,.008,.012));
  for(const s of[-1,1]){dark.push(bx(s*.905,.3+V*.6,0,.05,.1,1.95),bx(s*.905,by-.035,(A0+C0)/2-.05,.02,.025,A0-C0-.35));
    for(const z of[WB,-WB]){const g=new T.CylinderGeometry(.44,.44,.42,20,1,true);g.rotateZ(Math.PI/2);g.translate(s*.66,WR+.02,z);dark.push(g);const e=new T.CircleGeometry(.44,20);e.rotateY(s*Math.PI/2);e.translate(s*.46,WR+.02,z);dark.push(e)}
    for(const z of[.93,B,-1.2])dark.push(bx(s*.905,.72+V,z,.014,.42,.01));for(const z of[-.18,-.98])chrome.push(bx(s*.918,.855+V,z,.02,.028,.17));
    const m=new T.SphereGeometry(.1,10,8);m.scale(1.15,.8,.6);m.translate(s*1.0,by+.07,.86);paint.push(m);dark.push(bx(s*.9,by+.03,.86,.14,.03,.05))}
  // cabin: floor, seats, dash, wheel
  const inn=[bx(0,.5+V,-.35,1.5,.06,2.6),bx(0,by-.1,.86,1.45,.16,.35)];for(const s of[-1,1]){inn.push(bx(s*.38,.68+V,-.05,.5,.16,.5),bx(s*.38,.98+V,-.33,.48,.56,.13),bx(s*.38,1.3+V*.9,-.36,.25,.14,.09))}inn.push(bx(0,.7+V,-.95,1.35,.16,.5),bx(0,.98+V,-1.22,1.35,.5,.13));const sw=new T.TorusGeometry(.17,.018,6,18);sw.rotateX(-.45);sw.translate(.38,by+.02,.56);inn.push(sw);
  const dr=[];{const t=new T.CapsuleGeometry(.17,.3,4,10);t.scale(1.15,1,.75);t.translate(.38,1.0+V*.7,-.17);const a=new T.CapsuleGeometry(.05,.42,3,6);a.rotateX(1.25);a.translate(.2,1.02+V*.7,.15);const b=a.clone();b.translate(.36,0,0);dr.push([t,'#39414a'],[a,'#39414a'],[b,'#39414a']);const h=new T.SphereGeometry(.105,12,10);h.scale(.92,1.15,1);h.translate(.38,1.36+V*.75,-.13);dr.push([h,'#b98d6e']);const r=new T.SphereGeometry(.112,12,8,0,6.3,0,1.5);r.scale(.95,1.1,1.05);r.translate(.38,1.385+V*.75,-.145);dr.push([r,'#1c1613'])}
  const head=[],tail=[];for(const s of[-1,1]){const h=new T.SphereGeometry(.5,12,8);h.scale(.38,.115,.2);h.rotateY(s*.5);h.translate(s*.615,.715+V*1.25,2.17);head.push(h);const t=new T.SphereGeometry(.5,12,8);t.scale(.4,suv?.3:.17,.12);t.rotateY(-s*.35);t.translate(s*.64,.85+V*1.2,-2.285);tail.push(t)}
  const plate=[bx(0,.55+V,-2.375,.46,.12,.02),bx(0,.44+V,2.335,.46,.11,.02)];
  const mg=(l,cols)=>{const g=new T.BufferGeometry(),o={position:[],normal:[],color:[]};for(let q of l){let c=null;if(cols){c=new T.Color(q[1]);q=q[0]}q=q.index?q.toNonIndexed():q;for(const v of q.attributes.position.array)o.position.push(v);for(const v of q.attributes.normal.array)o.normal.push(v);if(c)for(let i=0;i<q.attributes.position.count;i++)o.color.push(c.r,c.g,c.b)}for(const k in o)if(o[k].length)g.setAttribute(k,new T.Float32BufferAttribute(o[k],3));return g};
  return{paint:mg(paint),glass:mg(gl),dark:mg(dark),rim:mg(chrome),inn:mg(inn),head:mg(head),tail:mg(tail),plate:mg(plate),driver:mg(dr,1)}
}
// one instanced mesh carries every wheel in the city, so wheels can spin and steer cheaply
export function makeWheels(scene,count){
  const pr=[[.2,-.1],[.24,-.112],[.31,-.112],[.338,-.09],[.345,-.05],[.345,.05],[.338,.09],[.31,.112],[.24,.112],[.2,.1]].map(a=>new T.Vector2(a[0],a[1])),ty=new T.LatheGeometry(pr,26);ty.rotateZ(Math.PI/2);
  const parts=[[ty,'#131415']],cy=(r,w,x,c,s=22)=>{const g=new T.CylinderGeometry(r,r,w,s);g.rotateZ(Math.PI/2);g.translate(x,0,0);parts.push([g,c])};cy(.232,.17,0,'#2a2c2e');cy(.15,.2,0,'#6d7174');for(const x of[-1,1]){cy(.05,.03,x*.1,'#c9ccce',12);for(let i=0;i<10;i++){const g=new T.BoxGeometry(.03,.19,.032);g.translate(x*.098,.13,0);g.rotateX(i*.6283);parts.push([g,'#c3c7ca'])}const g=new T.TorusGeometry(.228,.012,6,26);g.rotateY(Math.PI/2);g.translate(x*.1,0,0);parts.push([g,'#cfd2d4'])}
  const g=new T.BufferGeometry(),o={position:[],normal:[],color:[]};for(let[q,c]of parts){c=new T.Color(c);q=q.index?q.toNonIndexed():q;for(const v of q.attributes.position.array)o.position.push(v);for(const v of q.attributes.normal.array)o.normal.push(v);for(let i=0;i<q.attributes.position.count;i++)o.color.push(c.r,c.g,c.b)}for(const k in o)g.setAttribute(k,new T.Float32BufferAttribute(o[k],3));
  const m=new T.InstancedMesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.35}),count*4);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m);return m}
let cm;
let beamG;
export function makeCar(color,police,taxi,suv,amb){const van=police==2;if(amb)suv=1;suv=suv||van?1:0;
  carG[suv]??=carGeo(suv);cm??={glass:new T.MeshStandardMaterial({color:'#0d1518',roughness:.03,metalness:.25,envMapIntensity:1.5,transparent:true,opacity:.62,side:T.DoubleSide,depthWrite:false}),dark:new T.MeshStandardMaterial({color:'#121314',roughness:.7,side:T.DoubleSide}),inn:new T.MeshStandardMaterial({color:'#26262a',roughness:.9}),driver:new T.MeshStandardMaterial({vertexColors:true,roughness:.8}),plate:new T.MeshStandardMaterial({color:'#e9e9e4',roughness:.5}),rim:new T.MeshStandardMaterial({color:'#c4c8cb',roughness:.22,metalness:.95}),head:new T.MeshStandardMaterial({color:'#8d9aa3',emissive:'#fff4dc',emissiveIntensity:.12,roughness:.04,metalness:.5}),tail:new T.MeshStandardMaterial({color:'#6d0b0b',emissive:'#7a0808',emissiveIntensity:.35,roughness:.12}),brk:new T.MeshStandardMaterial({color:'#b01212',emissive:'#ff1f14',emissiveIntensity:2.6,roughness:.12}),
    beam:(()=>{const c=document.createElement('canvas');c.width=64;c.height=128;const g=c.getContext('2d');const d=g.createImageData(64,128);for(let y=0;y<128;y++)for(let x=0;x<64;x++){const v=y/127,w=.22+.72*v,u=Math.abs(x/63*2-1)/w,a=Math.max(0,1-u*u)*Math.pow(1-v,1.3)*Math.min(1,v*8);d.data.set([255,240,205,a*255],(y*64+x)*4)}g.putImageData(d,0,0);return new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,fog:false})})(),red:new T.MeshStandardMaterial({color:'#8c1010',emissive:'#ff1a12',emissiveIntensity:.2}),blue:new T.MeshStandardMaterial({color:'#10308c',emissive:'#1a56ff',emissiveIntensity:.2}),paint:{}};
  const g=new T.Group(),b0=new T.Group(),pm=cm.paint[color]??=new T.MeshPhysicalMaterial({color,roughness:.34,metalness:.3,clearcoat:1,clearcoatRoughness:.04,envMapIntensity:1.15,side:T.DoubleSide});g.add(b0);g.body=b0;g.cm=cm;beamG??=(()=>{const q=new T.PlaneGeometry(7,15);q.rotateX(-Math.PI/2);q.rotateY(Math.PI);q.translate(0,.05,9.6);return q})();g.beam=new T.Mesh(beamG,cm.beam);g.beam.renderOrder=1;g.add(g.beam);
  for(const k in carG[suv]){const m=new T.Mesh(carG[suv][k],k=='paint'?pm:cm[k]);m.castShadow=k=='paint'||k=='dark';m.receiveShadow=k!='glass';if(k=='glass')m.renderOrder=2;if(k=='tail')g.tail=m;if(k=='driver')g.driver=m;b0.add(m)}
  const dy=suv?.1:0,ry=suv?1.78:1.49,rz=suv?-.5:-.35,add=o=>{b0.add(o);return o};
  if(taxi){cm.tx??=(()=>{const t=textTex('تكسي','#1a1a1a','#ffd23c',256,96);return new T.MeshStandardMaterial({map:t,emissive:'#fff',emissiveMap:t,emissiveIntensity:.5})})();const b=add(new T.Mesh(new T.BoxGeometry(.62,.2,.2),cm.dark));b.position.set(0,ry+.1,rz);for(const s of[1,-1]){const f=add(new T.Mesh(new T.PlaneGeometry(.58,.19),cm.tx));f.position.set(0,ry+.1,rz+s*.103);f.rotation.y=s>0?0:Math.PI}
    for(const s of[-1,1]){const f=add(new T.Mesh(new T.PlaneGeometry(.66,.2),cm.tx));f.position.set(s*.922,.7,.3);f.rotation.y=s*Math.PI/2}}
  if(amb){cm.am??=(()=>{const c=document.createElement('canvas');c.width=1024;c.height=170;const x=c.getContext('2d');x.fillStyle='#c5281f';x.fillRect(0,18,1024,134);x.fillStyle='#fff';x.font='800 104px Alexandria,Tahoma';x.textAlign='center';x.textBaseline='middle';x.fillText('إسعاف',690,88);x.font='700 58px Arial';x.fillText('AMBULANCE',270,92);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return new T.MeshStandardMaterial({map:t,roughness:.35})})();
    const bx=add(new T.Mesh(new T.BoxGeometry(1.66,.52,2.15),pm));bx.position.set(0,1.93,-.95);bx.castShadow=true;for(const s of[-1,1]){let d=add(new T.Mesh(new T.PlaneGeometry(2.0,.33),cm.am));d.position.set(s*.835,1.93,-.95);d.rotation.y=s*Math.PI/2;d=add(new T.Mesh(new T.PlaneGeometry(1.88,.31),cm.am));d.position.set(s*.922,.78,.02);d.rotation.y=s*Math.PI/2}
    g.bar=[];for(const s of[-1,1])for(const z of[.2,-2.0]){const l=add(new T.Mesh(new T.BoxGeometry(.34,.13,.2),cm.red.clone()));l.position.set(s*.55,z>0?2.26:2.26,z>0?0:-1.9);g.bar.push(l.material)}}
  if(police){
    if(!cm.dec){const c=document.createElement('canvas');c.width=1024;c.height=160;const x=c.getContext('2d');x.fillStyle='#164a9c';x.beginPath();x.moveTo(0,40);x.lineTo(1024,10);x.lineTo(1024,150);x.lineTo(0,150);x.fill();x.fillStyle='#d8a72c';x.fillRect(0,140,1024,12);x.fillStyle='#fff';x.font='800 96px Alexandria,Tahoma';x.textAlign='center';x.textBaseline='middle';x.fillText('الشرطة',600,84);x.font='700 40px Arial';x.fillText('POLICE',250,92);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;cm.dec=new T.MeshStandardMaterial({map:t,transparent:true,roughness:.35,polygonOffset:true,polygonOffsetFactor:-2})}
    for(const s of[-1,1]){const d=add(new T.Mesh(new T.PlaneGeometry(1.88,.29),cm.dec));d.position.set(s*.922,.68+dy,.02);d.rotation.y=s*Math.PI/2}
    const b=add(new T.Mesh(new T.BoxGeometry(1.12,.05,.3),cm.dark));b.position.set(0,ry,rz);g.bar=[];
    for(const s of[-1,1]){const l=add(new T.Mesh(new T.BoxGeometry(.5,.12,.26),(s<0?cm.red:cm.blue).clone()));l.position.set(s*.29,ry+.08,rz);g.bar.push(l.material)}
  }
  return g}
// top-down picture of the city for the map
export function mapCanvas(px){const S=px/(2*H),c=document.createElement('canvas');c.width=c.height=px;const g=c.getContext('2d'),X=v=>(v+H)*S;g.fillStyle='#8d9498';g.fillRect(0,0,px,px);
  for(let i=0;i<N;i++)for(let j=0;j<N;j++){const K=i+','+j;g.fillStyle=K=='3,3'||K=='0,5'?'#a9c48f':'#e9e4d8';g.fillRect(X(bm(i)),X(bm(j)),B*S,B*S)}
  g.fillStyle='#c9c1b0';for(const s of solids)if(s.y1>5&&s.y0<5)g.fillRect(X(s.x0),X(s.z0),(s.x1-s.x0)*S,(s.z1-s.z0)*S);
  g.fillStyle='#1f7f6c';g.fillRect(X(bm(1)+3),X(bm(2)+3),34*S,15*S);g.fillStyle='#2f6fd0';g.fillRect(X(bm(2)+3),X(bm(2)+3),34*S,15*S);return c}
