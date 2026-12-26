// The rest of the station: robot officers, checkpoints, raids and the reception desk. Runs on the host, after tick().
import {P,R,H,N,rc,bm,spots,dens,road,walk,wall,path,slide,setDoor,clear} from './world.js';
import {advance,leave,bay,backIn,route,goal} from './traffic.js';
import {isBot,people,S,D,ri,to,see,turn,crimeOf,crime,place,shot,near,KIND,who} from './sim.js';
const rnd=Math.random;
export const ROLE=['الاستقبال','التفتيش','الدورية','التدخل السريع','نقل المتهمين'],CAP=[2,4,6,5,2];
const BN=[['أبو فهد',0],['سامي',0],['سلطان',1],['راكان',1],['ياسر',1],['وليد',1],['عبدالله',2],['مشعل',2],['نواف',2],['طلال',2],['فيصل',2],['زياد',2],['صقر',3],['ذيب',3],['جراح',3],['عزام',3],['متعب',3],['حمد',4],['عايض',4]];
const FERRY=[17,18];
// what people come in with: [what they say, right answer, what happened (for the smart replies)]
export const CASES=[
['كنت واقف عند الصراف، جاني واحد خطف المحفظة من يدي وركض. قبل خمس دقايق بس!',0,'سرقوا محفظته عند الصراف قبل خمس دقايق، وفيها هويته و800 ريال'],
['ولدي عمره 16، وقفوه ثنين في الشارع وأخذوا جواله بالقوة، وللحين يرجف من الخوف',0,'ولده انسلب جواله من شخصين في الشارع، والولد في السيارة برا'],
['أنا صاحب محل. فيه واحد له ثلاث أيام يحوم حول المحل ويصوّر الأقفال، واليوم رجع',0,'صاحب محل يشك في شخص يراقب محله، واقف هناك الحين'],
['واحد يهدد البايع بسكين داخل المحل، أنا هربت وجيتكم على طول. تكفون بسرعة!',0,'شهد تهديد بايع بسكين داخل محل قبل دقايق'],
['جارنا الجديد يدخّل صناديق أسلحة بالليل، شفتها بعيني من الشباك وأنا خايف على عيالي',1,'شاف جاره يدخّل أسلحة لبيته، ومعه ثلاث رجال'],
['أخوي محبوس في بيت مع ناس مسلحين يبون منه فلوس، أرسل لي رسالة يقول الحقني',1,'أخوه محتجز عند مسلحين يطالبونه بدين، وعنده رسالته في الجوال'],
['سمعنا إطلاق نار من المستودع اللي ورا بيتنا، وبعدها شفنا رجال ملثمين يسكّرون الباب',1,'سمع إطلاق نار من مستودع وشاف أربع ملثمين'],
['نسيت شنطتي في تكسي، فيها جوازات العايلة كلها ورحلتنا بكرة الفجر',2,'نسى شنطة سودا في تكسي وفيها خمس جوازات ورحلتهم بكرة'],
['لقيت هالشنطة تحت كرسي في الحديقة، فتحتها ولقيت فيها فلوس كثيرة. ما أبي ألمسها',2,'لقى شنطة فيها مبلغ كبير في الحديقة ويبي يسلّمها'],
['أمي عندها زهايمر وضاعت ساعتها الذهب، يمكن طاحت منها في السوق. هي ذكرى من أبوي الله يرحمه',2,'أمه ضيعت ساعة ذهب في السوق ولها قيمة عندهم'],
['واحد صدم سيارتي وهي واقفة وهرب، بس الكاميرا صورت اللوحة. وش الخطوة الجاية؟',3,'سيارته انصدمت وهي واقفة، ومعه تصوير واضح للوحة، ويبي يعرف كيف يرفع بلاغ حادث'],
['حولت خمسة آلاف لمتجر في الإنترنت وطلع نصاب، وحظرني. فيه أمل ترجع فلوسي؟',3,'انتصب عليه متجر وهمي بخمسة آلاف، ومعه إيصال التحويل والمحادثة'],
['جاني اتصال يقول إنه من البنك وأخذ مني رمز التحقق، وبعدها انسحب راتبي كله',3,'انسرق راتبه باحتيال هاتفي قبل ساعة ويحتاج يوقف حسابه ويرفع بلاغ احتيال'],
['طليقي ما يرجّع العيال في الموعد، وعندي حكم من المحكمة. وش أقدر أسوي؟',3,'عندها حكم حضانة وطليقها يخالفه، وتبي تعرف الإجراء النظامي']];
export const DESK=['أرسل الدورية فورًا','حوّله للتدخل السريع','سجّل محضر مفقودات','افتح بلاغ واشرح له الإجراء'];
let nr=45,nv=6,vt=0;
export function initBots(){const s=spots.station,d=spots.desk;S.bot=BN.map(([name,role],i)=>({i,id:'b'+i,bot:1,name,role,on:1,hid:0,an:0,car:-1,x:role==0?d.kx:s.x-6+i*1.5,z:role==0?d.kz:s.z+1.5,r:0}));
  S.sq=[{role:2,m:[6,7],car:0},{role:2,m:[8,9],car:1},{role:2,m:[10,11],car:2},{role:1,m:[2,3],car:3},{role:1,m:[4,5],car:4},{role:3,m:[12,13,14,15,16],car:5},{role:4,m:[17,18],car:6}].map((q,i)=>({...q,i,s:0,t:0}));nr=45;nv=6;S.vn=-1;S.vq=-1}
const post=b=>b.role==0?{x:spots.desk.kx+(b.i?-2.2:.4),z:spots.desk.kz}:{x:spots.station.x-7.6+((b.i-2)%9)*1.9,z:spots.station.z+.6+((b.i-2)/9|0)*1.7};
const mem=q=>q.m.map(i=>S.bot[i]).filter(b=>b.on);
const ph=(out,b,t)=>out('ph',b.name,t);
const any=l=>l[ri(l.length)];
// ---- squads: board the car, drive, get out
function go(q,x,z,rad,home){q.x=x;q.z=z;q.rad=rad;q.home=home;q.s=1;q.t=0;q.pa=null}
function drive(q,dt,out,pl){const c=S.cars[q.car],ms=mem(q);q.t+=dt;
  if(q.s==1){let ok=true;for(const b of ms){if(b.hid)continue;if(D(b,c)<2.6)b.hid=1;else{ok=false;to(b,c.x+Math.cos(c.r)*1.7,c.z-Math.sin(c.r)*1.7,5.2,dt);b.an=2}}
    const pr=S.npc.filter(n=>n.st==7&&ms.some(b=>b.id==n.o));for(const n of pr)if(D(n,c)<5||q.t>9){n.st=8;n.car=q.car}else ok=false;
    if(ok||q.t>10){for(const b of ms)b.hid=1;c.d='bot';c.v=0;q.s=2;q.t=0;q.on=0}return}
  // rolling: along the lanes, sirens on when answering a call
  c.s=q.home?0:1;for(const b of ms){b.x=c.x;b.z=c.z;b.r=c.r}
  if(!q.on){q.on=1;if(!c.P||Math.hypot(c.x-c.hx,c.z-c.hz)<1.5)leave(c);c.offT=0;c.pass=null;q.new=1}
  if(q.new||!q.home&&Math.hypot(q.px-q.x,q.pz-q.z)>22){q.new=0;q.px=q.x;q.pz=q.z;const G=q.home?bay(c):goal(q.x,q.z);if(q.role==1&&!q.home)for(const g of G)g.t=Math.min(23,g.t+4);route(c,G)}
  advance(c,dt,{cars:S.cars,people:people(pl),t:S.t,base:q.home?12:17,siren:!q.home});
  if(q.home&&c.arr==1&&!c.R)backIn(c);
  const far=![...pl.values()].some(p=>p.on&&D(p,c)<60),lost=q.t>150&&far;
  if(q.home?c.arr==2||lost:c.arr==1||lost&&q.t>170){if(q.home){c.x=c.hx;c.z=c.hz;c.r=c.hr;c.R=c.P=null}c.d='';c.v=0;c.s=0;c.idle=0;c.br=0;q.on=0;q.s=q.home?0:3;q.t=0;
    ms.forEach((b,i)=>{const f=.6-i*1.5;b.x=c.x-Math.cos(c.r)*1.8+Math.sin(c.r)*f;b.z=c.z+Math.sin(c.r)*1.8+Math.cos(c.r)*f;slide(b,.35);b.hid=0;b.pa=null});
    if(q.home)for(const n of S.npc)if(n.st==8&&n.car==q.car){n.x=spots.drop.x;n.z=spots.drop.z}}}
const goHome=q=>go(q,S.cars[q.car].hx,S.cars[q.car].hz,5,1);
const hold=(b,x,z,r,dt)=>{if(Math.hypot(b.x-x,b.z-z)>.6){to(b,x,z,3.2,dt);b.an=1}else{b.an=0;b.r=turn(b.r,r,dt*5);b.pa=null}};
// where to put a checkpoint: middle of a street close to the crime
export function street(x,z,min=0){let b=null,bd=1e9;for(let i=0;i<=N;i++)for(let j=0;j<N;j++)for(const v of[0,1]){const q=v?{x:bm(j)+20,z:rc(i),v}:{x:rc(i),z:bm(j)+20,v},d=Math.hypot(q.x-x,q.z-z);if(d>=min&&d<bd){bd=d;b=q}}return b}
function inspect(c,p,out){c.ins=S.t;c.wt=0;if(c.hide!=null){const n=S.npc[c.hide];c.hide=null;n.st=3;n.t=30;n.x=c.x+Math.cos(c.r)*1.8;n.z=c.z-Math.sin(c.r)*1.8;n.pa=null;n.tried=1;out('ph','التفتيش','لقينا الحرامي متخبّي في السيارة!');out('pts',p.id,250,'كشفت الحرامي! كلبشه')}
  else if(c.hot){c.hot=0;out('pts',p.id,120,'لقيت بضاعة مسروقة وصادرتها');if(p.bot)ph(out,p,'لقينا بضاعة مسروقة في سيارة وصادرناها')}else{out('pts',p.id,15,'السيارة نظيفة، خلّها تمشي')}c.hot=c.hot||0;setTimeout(()=>{if(rnd()<.2)c.hot=1},60000)}
export function startRaid(pl,out,force){if(S.raid)return false;const on=[...pl.values()].filter(p=>p.on),l=dens.filter(d=>on.every(p=>D(p,d)>22));if(!l.length)return false;const d=l[ri(l.length)],c=S.npc.filter(n=>n.st==0&&on.every(p=>D(p,n)>28)).slice(0,3+(on.length>2?1:0));if(c.length<2)return false;
  setDoor(d.i,0);c.forEach((n,i)=>{const g=d.g[i];place(n);n.x=g[0];n.z=g[1];n.r=d.d>0?0:Math.PI;n.st=13;n.raid=1;n.arm=1;n.w=1;n.hp=2;n.gt=1+rnd()*1.5});S.raid={den:d.i,st:0,t:0,ns:c.map(n=>n.i),left:c.length};out('raid',d.i);return true}
function breach(out){if(S.raid&&S.raid.st==0){S.raid.st=1;setDoor(S.raid.den,1);out('bang',S.raid.den);for(const i of S.raid.ns){const n=S.npc[i];n.gt=1.4+rnd()*1.2}}}
export function botTick(dt,pl,out){
  const on=[...pl.values()].filter(p=>p.on),hum=[0,0,0,0,0];for(const p of on)hum[p.role??2]++;
  const seen=[0,0,0,0,0];for(const b of S.bot){const k=seen[b.role]++,w=k<CAP[b.role]-hum[b.role]?1:0;if(b.on!=w){const q=S.sq.find(q=>q.m.includes(b.i));if(!w&&q&&q.s)continue;b.on=w;if(w){const h=post(b);b.x=h.x;b.z=h.z;b.hid=0;b.pa=null}}}
  for(const q of S.sq)S.cars[q.car].rs=mem(q).length?1:0;
  for(const q of S.sq){const ms=mem(q);if(!ms.length)continue;const c=S.cars[q.car];
    if(q.s==1||q.s==2){if(q.role==2&&!q.home&&!q.meet){const k=S.cr.find(k=>k.id==q.job);if(!k||k.s>=3)goHome(q);else{q.x=k.x;q.z=k.z}}drive(q,dt,out,pl);continue}
    if(q.s==0){for(const b of ms){const h=post(b);hold(b,h.x,h.z,0,dt)}}
    q.t+=dt;
    if(q.role==2)patrol(q,ms,c,dt,out,hum,pl);else if(q.role==1)checkpoint(q,ms,c,dt,out,hum,pl);else if(q.role==3)swat(q,ms,c,dt,out,hum,pl);else ferry(q,ms,c,dt,out,pl)}
  desk(dt,pl,out,hum);
  nr-=dt;if(!S.raid&&nr<0){if(startRaid(pl,out))nr=110+rnd()*60;else nr=8}
  const r=S.raid;if(r){r.t+=dt;r.left=r.ns.filter(i=>{const n=S.npc[i];return n.raid&&n.st!=7&&n.st!=8}).length;if(!r.left){for(const p of on)if(D(p,dens[r.den])<45)out('pts',p.id,350,'تم تطهير '+dens[r.den].name);out('ph','التدخل السريع','المكان آمن، قبضنا عليهم كلهم');S.raid=null;nr=80+rnd()*60}
    else if(r.t>300){for(const i of r.ns){const n=S.npc[i];if(n.raid&&n.st!=7&&n.st!=8)place(n)}S.raid=null;nr=60}}
  if(S.raid==null)for(const d of dens)if(d.open&&on.every(p=>D(p,d)>14)&&!S.npc.some(n=>D(n,d)<8)&&!S.bot.some(b=>b.on&&!b.hid&&D(b,d)<9))setDoor(d.i,0);
}
const arrest=(n,b,out)=>{n.st=7;n.o=n.by=b.id;n.ct=S.t;n.pa=null;n.arm=0;const k=crimeOf(n);if(k)k.s=3;out('say',n.i,'خلاص مسكتوني')};
// prisoner transport: collects whoever is in cuffs and takes them to the station
const waiting=()=>S.npc.filter(n=>n.st==7&&!FERRY.some(i=>S.bot[i].id==n.o)&&D(n,spots.drop)>30&&S.t-(n.ct||0)>2).sort((a,b)=>(a.ct||0)-(b.ct||0));
export const ferryOn=pl=>FERRY.some(i=>S.bot[i].on)||[...pl.values()].some(p=>p.on&&p.role==4);
function ferry(q,ms,c,dt,out,pl){const b=ms[0],l=waiting();
  if(q.s==0){const n=l[0];if(n){q.job=n.i;q.said=0;go(q,n.x,n.z,14,0);ph(out,b,'جاي آخذ المتهم، انتظروني')}return}
  for(const e of ms.slice(1))hold(e,c.x-Math.cos(c.r)*2.2,c.z+Math.sin(c.r)*2.2,c.r,dt);
  const got=S.npc.filter(n=>n.st==7&&ms.some(m=>m.id==n.o)),n=l.filter(n=>D(n,c)<45).sort((x,y)=>D(x,b)-D(y,b))[0];
  if(n&&q.t<40){if(D(n,b)<2.2){n.o=b.id;n.pa=null;out('say',n.i,'وين بتودوني؟');b.an=4}else{to(b,n.x,n.z,4.4,dt);b.an=2}return}
  if(!got.length&&l.length&&!q.said){q.said=1;go(q,l[0].x,l[0].z,14,0);return}
  if(got.length)ph(out,b,'استلمت المتهم، رايح للمركز');goHome(q)}
function patrol(q,ms,c,dt,out,hum,pl){const b=ms[0];
  if(q.s==0||q.idle){const wait=hum[2]?q.call?0:16:q.call?0:3;const k=S.cr.filter(k=>k.rep&&k.s<3&&S.npc[k.n].st!=12&&(k.tr||0)<3&&!S.sq.some(o=>o!=q&&o.job==k.id&&o.s)).sort((x,y)=>D(x,c)-D(y,c))[0];if(k){k.age=(k.age||0)+dt;if(k.age>wait){q.job=k.id;q.call=0;q.idle=0;k.tr=(k.tr||0)+1;go(q,k.x,k.z,20,0);if(k.tr==1)ph(out,b,any(['استلمنا بلاغ ','معنا بلاغ ','طالعين على بلاغ '])+KIND[k.k]+any(['، دقايق ونوصل','، بالطريق','']))}}
    else if(q.idle&&q.t>12){q.idle=0;goHome(q)}return}
  if(q.meet){const p=pl.get(q.meet);if(!p||q.t>40){q.meet=0;goHome(q);return}ms.forEach((m,i)=>{if(D(p,m)>2.4+i*1.1){to(m,p.x,p.z,5,dt);m.an=2}else{m.an=0;m.pa=null}});return}
  const pr=S.npc.find(n=>n.st==7&&ms.some(m=>m.id==n.o));if(pr){const h=ms.find(m=>m.id==pr.o);if(!q.hold){q.hold=S.t;ph(out,h,any(['مسكناه! نبي سيارة النقل','المتهم مكلبش، أرسلوا النقل','تم القبض عليه، ننتظر النقل']))}for(const m of ms){m.an=0;if(m!=h)hold(m,h.x+1.6,h.z+1,Math.atan2(pr.x-m.x,pr.z-m.z),dt)}if(!ferryOn(pl)||S.t-q.hold>80){q.hold=0;goHome(q)}return}q.hold=0;
  const k=S.cr.find(k=>k.id==q.job),n=k&&S.npc[k.n];if(!k||k.s>=3||n.st==7||n.st==8){q.idle=1;q.t=0;for(const m of ms)m.an=0;return}
  if(n.st==12||D(n,b)>70||q.t>55){if(q.t>55||n.st==12){q.idle=1;q.job=0;q.t=0;for(const m of ms)m.an=0}else go(q,n.x,n.z,20,0);return}
  ms.forEach((m,i)=>{const d=D(n,m);if(n.st==7)return;if(d<1.8&&[3,4,5,6,1].includes(n.st)){m.an=4;if((m.g=(m.g||0)+dt)>.5){m.g=0;arrest(n,m,out)}return}m.g=0;
    if(n.arm&&see(m,n,14)&&d>4){m.an=3;m.r=Math.atan2(n.x-m.x,n.z-m.z);fire(m,n,dt,out);if(n.st!=5)return}
    const e=i&&d>6?3.5:0;to(m,n.x+Math.sin(n.r)*e,n.z+Math.cos(n.r)*e,n.stam>0?5.5:5.9,dt);m.an=2})}
function fire(b,n,dt,out){if((b.gt=(b.gt??.9)-dt)>0)return;b.gt=1.1+rnd()*.7;const h=rnd()<.5;out('shot',Math.round(b.x*10),Math.round(b.z*10),Math.round((n.x+(h?0:rnd()-.5))*10),Math.round((n.z+(h?0:rnd()-.5))*10));if(h)shot(n,b,out)}
function checkpoint(q,ms,c,dt,out,hum,pl){let cp=S.cp.find(p=>p.by=='bot'+q.i);
  if(q.s==0){if(cp)S.cp=S.cp.filter(p=>p!=cp);const k=S.cr.find(k=>k.rep&&k.s<3&&k.id!=q.job&&!S.sq.some(o=>o!=q&&o.role==1&&o.job==k.id));const w=q.want;if(k||w){q.job=k?.id;q.want=null;const s=w||street(k.x,k.z,22);S.cp.unshift({...s,by:'bot'+q.i,on:0,t:100});go(q,s.x,s.z,9,0);ph(out,ms[0],w?'أبشر، جايين نحط نقطة تفتيش':any(['بنقفل الشارع القريب من البلاغ ونفتّش','رايحين نحط نقطة تفتيش قبل لا يهرب بسيارة']))}return}
  if(!cp){goHome(q);return}cp.on=1;cp.t-=dt;
  if(cp.t<0){S.cp=S.cp.filter(p=>p!=cp);for(const o of S.cars)o.wt=0;ph(out,ms[0],'خلصنا التفتيش، راجعين');goHome(q);return}
  const w=S.cars.filter(o=>o.wait&&D(o,cp)<16).sort((x,y)=>D(x,cp)-D(y,cp));ms.forEach((b,i)=>{const o=w[i];
    if(o){const sx=o.x+Math.cos(o.r)*1.75,sz=o.z-Math.sin(o.r)*1.75;if(Math.hypot(b.x-sx,b.z-sz)>1){to(b,sx,sz,3.6,dt);b.an=1}else{b.pa=null;b.r=turn(b.r,Math.atan2(o.x-b.x,o.z-b.z),dt*6);b.an=4;if((b.it=(b.it||0)+dt)>3.5){b.it=0;inspect(o,b,out);const n=S.npc.find(n=>n.st==3&&D(n,b)<4);if(n)arrest(n,b,out)}}}
    else{b.it=0;hold(b,cp.x+(cp.v?(i?1:-1)*1.2:(i?-1:1)*5.2),cp.z+(cp.v?(i?-1:1)*5.2:(i?1:-1)*1.2),cp.v?i?0:Math.PI:i?Math.PI/2:-Math.PI/2,dt)}});
  const pz=S.npc.find(n=>n.st==7&&ms.some(b=>b.id==n.o));if(pz&&(!ferryOn(pl)||S.t-pz.ct>80)){S.cp=S.cp.filter(p=>p!=cp);for(const o of S.cars)o.wt=0;goHome(q)}}
function swat(q,ms,c,dt,out,hum,pl){const r=S.raid;
  if(q.s==0){if(r&&r.t>4){const d=dens[r.den];q.ord=0;go(q,d.ox,d.oz,13,0);ph(out,ms[0],'الفرقة متحركة إلى '+d.name)}return}
  if(!r){for(const b of ms)b.an=0;q.w=(q.w||0)+dt;if(!S.npc.some(n=>n.st==7&&ms.some(b=>b.id==n.o))||!ferryOn(pl)||q.w>80){q.w=0;goHome(q)}return}q.w=0;const d=dens[r.den];
  if(r.st==0){let rdy=0;ms.forEach((b,i)=>{const x=d.dx+(i-2)*1.25,z=d.dz+d.d*(1.5+(i%2)*1);hold(b,x,z,d.d>0?Math.PI:0,dt);if(Math.hypot(b.x-x,b.z-z)<1.2)rdy++});if(rdy==ms.length){if(!q.said){q.said=1;ph(out,ms[0],hum[3]?'جاهزين عند الباب، ننتظر أمرك بالاقتحام':'جاهزين، بنقتحم الحين')}q.rt=(q.rt||0)+dt;if(q.ord||q.rt>(hum[3]?60:4)){q.rt=0;q.said=0;breach(out)}}return}
  const act=r.ns.map(i=>S.npc[i]).filter(n=>n.raid&&n.st!=7&&n.st!=8);
  ms.forEach((b,i)=>{const n=act.slice().sort((x,y)=>D(x,b)-D(y,b))[Math.min(i,act.length-1)];if(!n){b.an=0;return}const e=D(n,b);
    if(n.st==3||n.st==6){if(e<1.8){b.an=4;if((b.g=(b.g||0)+dt)>.7){b.g=0;arrest(n,b,out)}}else{to(b,n.x,n.z,3.6,dt);b.an=1}}
    else if(see(b,n,13)){b.an=3;b.pa=null;b.r=Math.atan2(n.x-b.x,n.z-b.z);fire(b,n,dt,out)}else{to(b,n.x,n.z,3.2,dt);b.an=1}})}
// ---- reception: people walk in with something to report
const slot=k=>({x:spots.desk.x,z:spots.desk.z+k*1.25});
function desk(dt,pl,out,hum){const v=S.npc.filter(n=>n.st==14).sort((a,b)=>a.vo-b.vo);nv-=dt;
  if(nv<0){nv=hum[0]?9+rnd()*9:26+rnd()*20;if(v.length<4){const n=S.npc.filter(n=>n.st==0&&n.keep==null&&![...pl.values()].some(p=>p.on&&D(p,n)<20)).sort((a,b)=>D(a,spots.desk)-D(b,spots.desk))[0];if(n){n.st=14;n.vo=S.t;n.pa=null;n.q=ri(CASES.length);n.at=0;n.life=0}}}
  S.vn=-1;S.vq=-1;v.forEach((n,k)=>{n.life+=dt;const s=slot(k);if(Math.hypot(n.x-s.x,n.z-s.z)>.5){n.mv=1;to(n,s.x,s.z,1.9,dt)}else{n.pa=null;n.mv=0;n.r=turn(n.r,Math.PI,dt*6);if(k==0){if(!n.at){n.at=1;n.life=0;out('say',n.i,CASES[n.q][0])}S.vn=n.i;S.vq=n.q;const b=S.bot[0].on?S.bot[0]:S.bot[1];if(b.on&&n.life>(hum[0]?22:7)){serve(n,CASES[n.q][1],b,pl,out)}}}
    if(n.life>(n.at?50:110)){n.st=0;n.pa=null;n.g=near(n.x,n.z);if(n.at&&hum[0])out('say',n.i,'طولتوا علي، بمشي')}});
  for(const i of[0,1]){const b=S.bot[i];if(b.on){const h=post(b);hold(b,h.x,h.z,0,dt)}}}
function serve(n,o,p,pl,out){const k=CASES[n.q][1],ok=k==o;n.st=0;n.pa=null;n.g=near(n.x,n.z);out('say',n.i,ok?['مشكورين ما قصرتوا','الله يعطيكم العافية'][ri(2)]:'مو هذا اللي أبيه…');if(!p.bot)out('pts',p.id,ok?70:-20,ok?'تصرف صحيح مع المراجع':'تصرف غلط مع المراجع');
  if(ok&&k==0)crime(pl);if(ok&&k==1&&startRaid(pl,out))nr=130;if(ok&&p.bot&&k<2)ph(out,p,k?'وصلنا بلاغ عن مسلحين، حوّلته للتدخل السريع':'مراجع بلّغ عن سرقة، حوّلته للدورية')}
// ---- what players ask of this part
export function botAct(p,a,out,pl){switch(a[0]){
  case'insp':{const c=S.cars[a[1]];if(c&&c.ai&&!c.d&&D(c,p)<5&&c.v<1.5)inspect(c,p,out);break}
  case'cp':{const o=S.cp.find(q=>q.by==p.id);if(o){S.cp=S.cp.filter(q=>q!=o);break}const s=street(p.x,p.z);if(D(s,p)<32)S.cp.unshift({...s,by:p.id,on:1,t:1e9});break}
  case'breach':if(S.raid&&D(p,{x:dens[S.raid.den].dx,z:dens[S.raid.den].dz})<4)breach(out);break;
  case'serve':{const n=S.npc[S.vn];if(n&&p.role===0&&D(p,spots.desk)<6)serve(n,a[1]|0,p,pl,out);break}
  case'phone':phone(p,String(a[1]),a[2]?(k,...v)=>k=='ph'?0:out(k,...v):out,pl);break}
  S.cp=S.cp.filter(q=>q.by.startsWith('bot')||pl.get(q.by)?.on)}
const nz=s=>s.replace(/[\u064B-\u0652ـ]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي');
export const where=o=>{const s=dens.map(d=>[D(d,o),d.name]).concat([[D(spots.station,o),'المركز']]).sort((a,b)=>a[0]-b[0])[0];const v=o.z<-55?'شمال':o.z>55?'جنوب':'وسط',h=o.x<-55?' غرب':o.x>55?' شرق':'';return s[0]<25?'عند '+s[1]:v+h+' المدينة'};
function phone(p,txt,out,pl){const s=nz(txt),L=S.bot.filter(b=>b.on);if(!L.length)return;const by=L.find(b=>s.includes(nz(b.name))),R=r=>L.find(b=>b.role==r),Q=r=>S.sq.find(q=>q.role==r&&mem(q).length&&(!by||q.m.includes(by.i)||by.role!=r));const later=(b,t,d=900)=>b&&setTimeout(()=>ph(out,b,t),d+rnd()*700);
  if(/(اقتح|ادخلو|الباب)/.test(s)){const b=R(3),q=Q(3);if(!b)return later(L[0],'ما فيه أحد من التدخل السريع غيركم');if(!S.raid)return later(b,'ما عندنا موقع نقتحمه الحين');q.ord=1;return later(b,q.s==3?'علم، نقتحم!':'علم، أول ما نوصل نقتحم')}
  if(/(تفتيش|فتش|نقطه|حاجز)/.test(s)){const b=R(1),q=Q(1);if(!b)return later(L[0],'المفتشين كلهم من أصحابك، كلّمهم');if(q.s==0){q.want=street(p.x,p.z);return later(b,'أبشر، جايينك بنقطة تفتيش')}return later(b,'عندنا نقطة شغالة الحين، نخلصها ونجيك')}
  if(/(تعال|الحق|ساعد|دعم|فزع|محتاج)/.test(s)){const q=S.sq.find(q=>q.role==2&&mem(q).length&&!S.npc.some(n=>n.st==8&&n.car==q.car));if(!q)return later(L[0],'ما فيه دورية فاضية، بس بنحاول');q.meet=p.id;q.job=-1;q.idle=0;go(q,p.x,p.z,14,0);return later(mem(q)[0],'جايك، دقيقة وأنا عندك')}
  if(/(بلاغ|سرق|حرامي|مهم)/.test(s)){for(const q of S.sq)q.call=1;const c=S.cr.filter(c=>c.rep&&c.s<3);return later(R(0)||L[0],c.length?'عندنا '+c.map(c=>KIND[c.k]+' '+where(c)).slice(0,2).join('، و'):S.raid?'فيه مسلحين في '+dens[S.raid.den].name:'ما فيه بلاغات الحين، المدينة هادية')}
  if(/(نقل|خذ|استلم|ودوه)/.test(s)){const b=R(4);return later(b||L[0],b?waiting().length?'جاي آخذ المتهم':'ما فيه متهم مكلبش الحين':'النقل عند زميلك')}
  if(/(وين|مكان|موقع)/.test(s)){for(const r of[2,1,3,4]){const b=by&&by.role!=r?null:R(r);if(b)later(b,'أنا '+where(b),500+r*600)}return}
  if(/(ارجع|المركز|خلاص)/.test(s)){for(const q of S.sq)if(q.s==3){goHome(q)}return later(L[0],'علم، راجعين المركز')}
  const g=[[/(سلام|هلا|مرحب)/,['وعليكم السلام يا بطل','هلا والله']],[/(كيف|شلون|اخبار)/,['بخير، والدوام ماشي','تمام دامك معنا']],[/(شكر|كفو|مشكور|بطل)/,['العفو يا غالي','كفو عليك أنت']],[/(جوع|قهوه|اكل)/,['قهوة المزاج على حسابك؟','مطعم البخاري بعد الدوام']],[/(هه|ضحك|نكت)/,['ههههه والله إنك فاضي','هههه ركّز في الدوام']]].find(q=>q[0].test(s));const l=g?g[1]:['علم','وصلت','تمام يا بطل','معك على الخط'];later(by||L[ri(L.length)],l[ri(l.length)])}
export function botTakeOver(){for(const q of S.sq){const c=S.cars[q.car];Object.assign(q,{s:0,t:0,pa:null,job:0,idle:0,meet:0,home:0});if(mem(q).length){c.x=c.hx;c.z=c.hz;c.r=c.hr;c.d='';c.v=0;c.P=c.R=null}q.on=0}for(const b of S.bot){b.hid=0;const h=post(b);b.x=h.x;b.z=h.z;b.pa=null}for(const n of S.npc)if(isBot(n.o)){n.o='';place(n)}for(const d of dens)setDoor(d.i,0);nr=40;nv=8}
