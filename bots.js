// The rest of the station: robot officers, checkpoints, raids and the reception desk. Runs on the host, after tick().
import {cell as cellOf,shops,P,R,H,N,rc,bm,spots,dens,road,walk,wall,path,slide,setDoor,clear} from './world.js';
import {skip,respawn,atBay,advance,leave,bay,backIn,route,goal} from './traffic.js';
import {intel} from './sim.js';
import {detect,caseTick,caseAct,caseTakeOver} from './cases.js';
import {GANG,BOSS,gangs,isBot,people,S,D,ri,to,see,turn,crimeOf,crime,place,shot,near,KIND,who} from './sim.js';
const rnd=Math.random;
export const ROLE=['الاستقبال','التفتيش','الدورية','التدخل السريع','نقل المتهمين','المباحث السرية','الباحثين الجنائيين','الإسعاف'],JOBS=7,CAP=[2,4,8,8,3,4,4],BCAP=[1,2,4,4,1,2,2,2];
const BN=[['أبو فهد',0],['سلطان',1],['راكان',1],['عبدالله',2],['مشعل',2],['نواف',2],['طلال',2],['صقر',3],['ذيب',3],['جراح',3],['عزام',3],['حمد',4],['أبو ليل',5],['غازي',5],['المحقق فارس',6],['المحقق سيف',6],['د. ريان',7],['المسعف باسل',7]];
const FERRY=[11];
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
export function initBots(){const s=spots.station,d=spots.desk;S.bot=BN.map(([name,role],i)=>({i,id:'b'+i,bot:1,name,role,on:1,hid:0,an:0,car:-1,x:role==0?d.kx:s.x-6+i*1.3,z:role==0?d.kz:s.z+1.5,r:0}));
  S.sq=[{role:2,m:[3,4],car:0},{role:2,m:[5,6],car:1},{role:1,m:[1,2],car:3},{role:3,m:[7,8,9,10],car:5},{role:4,m:[11],car:6},{role:5,m:[12,13],car:S.und0},{role:6,m:[14,15],car:S.und0+1},{role:7,m:[16],car:S.amb0},{role:7,m:[17],car:S.amb0+1}].map((q,i)=>({...q,i,s:0,t:0}));nr=45;nv=6;S.vn=-1;S.vq=-1;S.call=null;S.ams=[0,0]}
const post=b=>b.role==0?{x:spots.desk.kx+.4,z:spots.desk.kz}:b.role==7?{x:spots.hosp.x-2+(b.i-16)*2.4,z:spots.hosp.z}:b.role==5||b.role==6?{x:spots.hosp.x-13+(b.i-12)*1.7,z:spots.hosp.z+2.4}:{x:spots.station.x-7.6+((b.i-1)%6)*2.2,z:spots.station.z+.6+((b.i-1)/6|0)*1.7};
const mem=q=>q.m.map(i=>S.bot[i]).filter(b=>b.on&&!b.dn);const cop=q=>q.role==2||q.role==5;
const cop2=q=>q.role!=7;// held up in a queue close to the scene: get out and run the rest
const ph=(out,b,t)=>out('ph',b.name,t);
const any=l=>l[ri(l.length)];
// ---- squads: board the car, drive, get out
function go(q,x,z,rad,home){q.x=x;q.z=z;q.rad=rad;q.home=home;q.s=1;q.t=0;q.pa=null}
function drive(q,dt,out,pl){const c=S.cars[q.car],ms=mem(q);q.t+=dt;
  if(q.s==1){let ok=true;for(const b of ms){if(b.hid)continue;if(D(b,c)<2.6)b.hid=1;else{ok=false;to(b,c.x+Math.cos(c.r)*1.7,c.z-Math.sin(c.r)*1.7,5.2,dt);b.an=2}}
    const pr=S.npc.filter(n=>n.st==7&&ms.some(b=>b.id==n.o));for(const n of pr)if(D(n,c)<5||q.t>9){n.st=8;n.car=q.car}else ok=false;
    if(ok||q.t>10){for(const b of ms)b.hid=1;c.d='bot';c.v=0;q.s=2;q.t=0;q.on=0}return}
  // rolling: along the lanes, sirens on when answering a call
  c.s=q.home||q.role==5?0:1;for(const b of ms){b.x=c.x;b.z=c.z;b.r=c.r}
  if(!q.on){q.on=1;if(!c.P||Math.hypot(c.x-c.hx,c.z-c.hz)<1.5)leave(c);c.offT=0;c.pass=null;q.new=1}
  if(q.new||!q.home&&Math.hypot(q.px-q.x,q.pz-q.z)>22){q.new=0;q.px=q.x;q.pz=q.z;const G=q.home?bay(c):goal(q.x,q.z);if(q.role==1&&!q.home)for(const g of G)g.t=Math.min(23,g.t+4);route(c,G);if(q.home)c.pull=0}
  advance(c,dt,{cars:S.cars,people:people(pl),t:S.t,base:q.home?12:17,siren:!q.home});
  if(q.home&&c.arr==1&&!c.R){c.arr=0;if(atBay(c))backIn(c);else q.new=1}
  const far=![...pl.values()].some(p=>p.on&&D(p,c)<60),lost=q.t>150&&far;q.stk=Math.abs(c.v)<.15&&!c.R?(q.stk||0)+dt:0;if(q.stk>14&&!c.arr){const L=[...pl.values()].filter(p=>p.on),g=c.T&&{x:q.home?c.hx:q.x,z:q.home?c.hz:q.z};if(L.every(p=>D(p,c)>45||D(p,c)>20&&!clear(wall,p.x,p.z,c.x,c.z,1))&&(!g||L.every(p=>D(p,g)>24||q.home))){if(skip(c,S.cars))q.stk=0}}
  // wedged for good: take another street, never where a player can watch it happen up close
  if(q.stk>22&&!c.arr){const L=[...pl.values()].filter(p=>p.on);if(L.every(p=>{const d=D(p,c);return d>45||d>20&&!clear(wall,p.x,p.z,c.x,c.z,1)||d>30&&q.stk>34||d>13&&q.stk>50})){const X=q.home?c.hx:q.x,Z=q.home?c.hz:q.z;for(let k=0;k<14;k++){if(respawn(c,S.cars,L,38)&&Math.hypot(c.x-X,c.z-Z)<70+k*10)break}q.stk=0;q.new=1;c.wg=0}}
  const walkIn=!q.home&&cop2(q)&&q.stk>3.5&&Math.hypot(c.x-q.x,c.z-q.z)<(q.stk>12?60:34);
  if(q.home?c.arr==2||lost:c.arr==1||walkIn||lost&&q.t>170){if(q.home){c.x=c.hx;c.z=c.hz;c.r=c.hr;c.R=c.P=null}c.d='';c.v=0;c.s=0;c.idle=0;c.br=0;q.on=0;q.s=q.home?0:3;q.t=0;
    ms.forEach((b,i)=>{const f=.6-i*1.5;b.x=c.x-Math.cos(c.r)*1.8+Math.sin(c.r)*f;b.z=c.z+Math.sin(c.r)*1.8+Math.cos(c.r)*f;slide(b,.35);b.hid=0;b.pa=null});
    if(q.home)for(const n of S.npc)if(n.st==8&&n.car==q.car){n.x=spots.drop.x;n.z=spots.drop.z;n.st=7;n.pa=null;n.o=ms[0].id}}}
const goHome=q=>{const c=S.cars[q.car];if(Math.hypot(c.x-c.hx,c.z-c.hz)<1.5&&!S.npc.some(n=>n.st==7&&mem(q).some(b=>b.id==n.o))){for(const b of mem(q)){if(b.hid){b.hid=0;b.x=c.x+Math.cos(c.r)*1.8;b.z=c.z;b.pa=null}}q.s=0;q.t=0;q.on=0;c.d='';c.v=0;c.P=c.R=null;return}go(q,c.hx,c.hz,5,1)};
const hold=(b,x,z,r,dt)=>{if(Math.hypot(b.x-x,b.z-z)>.6){to(b,x,z,3.2,dt);b.an=1}else{b.an=0;b.r=turn(b.r,r,dt*5);b.pa=null}};
// where to put a checkpoint: middle of a street close to the crime
export function street(x,z,min=0){let b=null,bd=1e9;for(let i=0;i<=N;i++)for(let j=0;j<N;j++)for(const v of[0,1]){const q=v?{x:bm(j)+20,z:rc(i),v}:{x:rc(i),z:bm(j)+20,v},d=Math.hypot(q.x-x,q.z-z);if(d>=min&&d<bd){bd=d;b=q}}return b}
function inspect(c,p,out){c.ins=S.t;c.wt=0;if(c.hide!=null){const n=S.npc[c.hide];c.hide=null;n.st=3;n.t=30;n.x=c.x+Math.cos(c.r)*1.8;n.z=c.z-Math.sin(c.r)*1.8;n.pa=null;n.tried=1;out('ph','التفتيش','لقينا الحرامي متخبّي في السيارة!');out('pts',p.id,250,'كشفت الحرامي! كلبشه')}
  else if(c.hot){c.hot=0;out('pts',p.id,120,'لقيت بضاعة مسروقة وصادرتها');if(p.bot)ph(out,p,'لقينا بضاعة مسروقة في سيارة وصادرناها')}else{out('pts',p.id,15,'السيارة نظيفة، خلّها تمشي')}c.hot=c.hot||0;setTimeout(()=>{if(rnd()<.2)c.hot=1},60000)}
// hideouts hold a whole gang now: eight to ten armed men, more when more officers are on duty
function spotsIn(d,n){const o=[];for(let k=0;k<900&&o.length<n;k++){const x=d.x+(rnd()-.5)*13.4,z=d.z+(rnd()-.5)*13.4;if(walk[cellOf(x,z)]||Math.hypot(x-d.dx,z-d.dz)<3.2||o.some(p=>Math.hypot(p[0]-x,p[1]-z)<1.7))continue;o.push([x,z])}return o}
export function startRaid(pl,out,force){if(S.raid)return false;const bs=S.bs&&S.bs.st==0?S.bs:null;const on=[...pl.values()].filter(p=>p.on),l=dens.filter(d=>on.every(p=>D(p,d)>22));if(!l.length)return false;const d=l[ri(l.length)],g=spotsIn(d,bs?14:Math.min(12,7+on.length*2)),c=S.npc.filter(n=>n.st==0&&n.keep==null&&!n.sus&&!n.wit&&on.every(p=>D(p,n)>28)).slice(0,g.length);if(c.length<4)return false;
  const fr=[0,1,2,3,4,5].filter(i=>!(S.off[i]>S.t)),gn=bs?bs.gn:fr.length?fr[ri(fr.length)]:0;setDoor(d.i,0);c.forEach((n,i)=>{place(n);n.x=g[i][0];n.z=g[i][1];n.r=Math.atan2(d.dx-n.x,d.dz-n.z);n.st=13;n.raid=1;n.arm=1;n.w=1;n.hp=3;n.gt=1+rnd()*2;n.rg=gn});if(bs){bs.st=1;const b=S.npc[c[0].i];b.boss=gn+1;b.hp=12;const q=g.slice().sort((u,v)=>(v[1]-d.dz)**2-(u[1]-d.dz)**2)[0];const o=S.npc.find(n=>n!=b&&n.raid&&n.x==q[0]&&n.z==q[1]);if(o){o.x=b.x;o.z=b.z}b.x=q[0];b.z=q[1]}S.raid={den:d.i,st:0,t:0,ns:c.map(n=>n.i),left:c.length,gn,boss:bs?1:0};out('raid',d.i,c.length,S.int[gn]>0||bs?gn:-1,bs?1:0);return true}
function breach(out){if(S.raid&&S.raid.st==0){S.raid.st=1;setDoor(S.raid.den,1);out('bang',S.raid.den);for(const i of S.raid.ns){const n=S.npc[i];n.gt=1.6+rnd()*2.6}}}
export function botTick(dt,pl,out){
  const on=[...pl.values()].filter(p=>p.on),hum=[0,0,0,0,0,0,0,0];for(const p of on)hum[p.role??2]++;
  const seen=[0,0,0,0,0,0,0,0];for(const b of S.bot){const k=seen[b.role]++,w=b.role==7||k<BCAP[b.role]-hum[b.role]?1:0;if(b.on!=w&&!b.dn){const q=S.sq.find(q=>q.m.includes(b.i));if(!w&&q&&q.s)continue;b.on=w;if(w){const h=post(b);b.x=h.x;b.z=h.z;b.hid=0;b.pa=null}}}
  for(const b of S.bot)if(b.dn&&!(b.amb>=0)&&S.t-b.dt>260&&on.every(p=>D(p,b)>50)){b.dn=0;b.hp=null;b.an=0;const h=post(b);b.x=h.x;b.z=h.z}
  for(const q of S.sq)S.cars[q.car].rs=q.m.some(i=>S.bot[i].on)?1:0;
  for(const q of S.sq){const ms=mem(q),c=S.cars[q.car];if(!ms.length)continue;
    // back from hospital while the car still stands at the scene: it is fetched once nobody can see it
    if(q.s==3&&q.role!=7&&ms.every(b=>!b.hid&&D(b,post(b))<9)&&Math.hypot(c.x-c.hx,c.z-c.hz)>40){if(on.every(p=>D(p,c)>50)){c.x=c.hx;c.z=c.hz;c.r=c.hr;c.P=c.R=null;c.d='';c.s=0;q.s=0;q.meet=0;q.pt=null;q.idle=0;q.job=0}else for(const b of ms){const h=post(b);hold(b,h.x,h.z,0,dt)}continue}
    if(q.s==1||q.s==2){if(cop(q)&&!q.home&&!q.meet&&!q.pt){const k=S.cr.find(k=>k.id==q.job);if(!k||k.s>=3)goHome(q);else{q.x=k.x;q.z=k.z;q.gid=k.g}}drive(q,dt,out,pl);continue}
    if(q.s==0){for(const b of ms){const h=post(b);hold(b,h.x,h.z,0,dt)}}
    q.t+=dt;
    if(q.s==3&&(q.meet||q.pt))escort(q,ms,dt,out,pl);else if(cop(q))patrol(q,ms,c,dt,out,hum,pl);else if(q.role==1)checkpoint(q,ms,c,dt,out,hum,pl);else if(q.role==3)swat(q,ms,c,dt,out,hum,pl);else if(q.role==4)ferry(q,ms,c,dt,out,pl);else if(q.role==6)detect(q,ms,c,dt,out,hum,go,goHome,hold);else medic(q,ms,c,dt,out,pl)}
  S.ams=S.sq.filter(q=>q.role==7).map(q=>q.s==0?0:q.home?3:q.s==3?2:1);
  desk(dt,pl,out,hum);caseTick(dt,pl,out);
  nr-=dt;if(!S.raid&&nr<0){if(startRaid(pl,out))nr=110+rnd()*60;else nr=8}
  const r=S.raid;if(r){r.t+=dt;r.left=r.ns.filter(i=>{const n=S.npc[i];return n.raid&&n.st!=7&&n.st!=8}).length;if(!r.left){for(const p of on)if(D(p,dens[r.den])<45)out('pts',p.id,350,'تم تطهير '+dens[r.den].name);{const h=S.bot.filter(b=>b.on&&b.dn&&D(b,dens[r.den])<60).length+on.filter(p=>p.dn&&D(p,dens[r.den])<60).length;out('ph','التدخل السريع',h?'سيطرنا على المكان، بس عندنا '+h+' مصابين! كلّموا الإسعاف':'المكان آمن، قبضنا عليهم كلهم')}intel(r.gn,r.boss?0:22,out);S.raid=null;nr=110+rnd()*80}
    else if(r.t>420){if(r.boss&&S.bs)S.bs.st=0;for(const i of r.ns){const n=S.npc[i];if(n.raid&&n.st!=7&&n.st!=8)place(n)}S.raid=null;nr=60}}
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
// an order from a player: stand by him, follow him, or guard a place until told otherwise or the time is up. Any suspect nearby is arrested, then the order goes on
function escort(q,ms,dt,out,pl){const b=ms[0],p=q.meet?pl.get(q.meet):q.pt;q.left=(q.left??50)-dt;if(!p||q.left<0){q.meet=0;q.pt=null;q.left=null;goHome(q);return}
  if(D(p,b)>62&&(q.meet?!(Math.abs(p.v||0)>14):1)){const l=q.left;go(q,p.x,p.z,14,0);q.left=l;return}
  const thr=S.npc.filter(n=>(n.st==4||n.st==5)&&D(n,p)<32).sort((x,y)=>D(x,b)-D(y,b))[0];if(thr&&!(q.still>S.t)){nab(thr,ms,dt,out);return}
  ms.forEach((m,i)=>{const a=i*2.6+q.i,r=q.pt?3.2:1.9+(i>1?1:0),x=p.x+Math.sin(a)*r,z=p.z+Math.cos(a)*r;if(Math.hypot(m.x-x,m.z-z)>1.5+(q.meet?.8:0)){to(m,x,z,D(p,m)>9?5.8:3.2,dt);m.an=D(p,m)>9?2:1}else{m.an=0;m.pa=null}})}
function patrol(q,ms,c,dt,out,hum,pl){const b=ms[0];
  if(q.s==0||q.idle){const wait=q.call?0:hum[2]+hum[5]?16:3;const k=S.cr.filter(k=>k.rep&&k.s<3&&S.npc[k.n].st!=12&&(k.tr||0)<3&&!S.sq.some(o=>o!=q&&o.s&&(o.job==k.id||o.gid==k.g||S.cr.find(c=>c.id==o.job)?.g==k.g))).sort((x,y)=>D(x,c)-D(y,c))[0];if(k){k.age=(k.age||0)+dt;if(k.age>wait){q.job=k.id;q.call=0;q.idle=0;k.tr=(k.tr||0)+1;go(q,k.x,k.z,20,0);if(k.tr==1)ph(out,b,any(['استلمنا بلاغ ','معنا بلاغ ','طالعين على بلاغ '])+KIND[k.k]+any(['، دقايق ونوصل','، بالطريق','']))}}
    else if(q.idle&&q.t>12){q.idle=0;goHome(q)}return}
  const pr=S.npc.find(n=>n.st==7&&ms.some(m=>m.id==n.o));if(pr){const h=ms.find(m=>m.id==pr.o);if(!q.hold){q.hold=S.t;ph(out,h,any(['مسكناه! نبي سيارة النقل','المتهم مكلبش، أرسلوا النقل','تم القبض عليه، ننتظر النقل']))}for(const m of ms){m.an=0;if(m!=h)hold(m,h.x+1.6,h.z+1,Math.atan2(pr.x-m.x,pr.z-m.z),dt)}if(!ferryOn(pl)||S.t-q.hold>80){q.hold=0;goHome(q)}return}q.hold=0;
  const j0=S.cr.find(k=>k.id==q.job)||S.cr.find(k=>k.g==q.gid&&k.s<3);if(!j0){q.idle=1;q.t=0;q.gid=0;for(const m of ms)m.an=0;return}q.gid=j0.g;
  const G=S.cr.filter(k=>k.g==j0.g&&k.s<3&&![7,8,12].includes(S.npc[k.n].st)),n=G.map(k=>S.npc[k.n]).filter(n=>ms.some(m=>see(m,n,D(m,n)<12?14:40))).sort((x,y)=>D(x,b)-D(y,b))[0];
  if(!n){if(q.t>38||!G.length&&q.t>6){q.idle=1;q.job=0;q.gid=0;q.t=0;for(const m of ms)m.an=0;return}if(D(j0,b)>62){go(q,j0.x,j0.z,20,0);return}
    ms.forEach((m,i)=>{if(!m.sx||D({x:m.sx,z:m.sz},m)<2.5||(m.st0=(m.st0||0)+dt)>7){m.st0=0;const r=Math.min(26,(j0.kr??12)+6),a=rnd()*6.283;m.sx=j0.x+Math.cos(a)*r*rnd();m.sz=j0.z+Math.sin(a)*r*rnd()}to(m,m.sx,m.sz,3.4,dt);m.an=2});return}
  q.t=Math.min(q.t,20);q.job=S.cr.find(k=>k.n==n.i)?.id??q.job;
  nab(n,ms,dt,out)}
const nab=(n,ms,dt,out)=>{ms.forEach((m,i)=>{const d=D(n,m);if(n.st==7)return;if(d<1.8&&[3,4,5,6,1].includes(n.st)){m.an=4;if((m.g=(m.g||0)+dt)>(n.st==5?1.3:.7)){m.g=0;if(n.st==5&&rnd()<(n.arm?.45:.25))n.stam=Math.max(0,(n.stam??1)-.3);else arrest(n,m,out)}return}m.g=0;
    if(n.arm&&see(m,n,14)&&d>4){m.an=3;m.r=Math.atan2(n.x-m.x,n.z-m.z);fire(m,n,dt,out);if(n.st!=5)return}
    const e=i&&d>6?3.5:0;to(m,n.x+Math.sin(n.r)*e,n.z+Math.cos(n.r)*e,n.stam>0?5.5:5.9,dt);m.an=2})};
function fire(b,n,dt,out){if((b.gt=(b.gt??.9)-dt)>0)return;b.gt=1.1+rnd()*.7;const h=rnd()<.42;out('shot',Math.round(b.x*10),Math.round(b.z*10),Math.round((n.x+(h?0:rnd()-.5))*10),Math.round((n.z+(h?0:rnd()-.5))*10));if(h)shot(n,b,out)}
function checkpoint(q,ms,c,dt,out,hum,pl){let cp=S.cp.find(p=>p.by=='bot'+q.i);
  if(q.s==0){if(cp)S.cp=S.cp.filter(p=>p!=cp);const k=S.cr.find(k=>k.rep&&k.s<3&&k.id!=q.job&&!S.sq.some(o=>o!=q&&o.role==1&&o.job==k.id));const w=q.want;if(k||w){q.job=k?.id;q.want=null;const s=w||street(k.x,k.z,22);S.cp.unshift({...s,by:'bot'+q.i,on:0,t:100});go(q,s.x,s.z,9,0);ph(out,ms[0],w?'أبشر، جايين نحط نقطة تفتيش':any(['بنقفل الشارع القريب من البلاغ ونفتّش','رايحين نحط نقطة تفتيش قبل لا يهرب بسيارة']))}return}
  if(!cp){goHome(q);return}cp.on=1;cp.t-=dt;
  if(cp.t<0){S.cp=S.cp.filter(p=>p!=cp);for(const o of S.cars)o.wt=0;ph(out,ms[0],'خلصنا التفتيش، راجعين');goHome(q);return}
  const w=S.cars.filter(o=>o.wait&&D(o,cp)<16).sort((x,y)=>D(x,cp)-D(y,cp));ms.forEach((b,i)=>{const o=w[i];
    if(o){const sx=o.x+Math.cos(o.r)*1.75,sz=o.z-Math.sin(o.r)*1.75;if(Math.hypot(b.x-sx,b.z-sz)>1){to(b,sx,sz,3.6,dt);b.an=1}else{b.pa=null;b.r=turn(b.r,Math.atan2(o.x-b.x,o.z-b.z),dt*6);b.an=4;if((b.it=(b.it||0)+dt)>3.5){b.it=0;inspect(o,b,out);const n=S.npc.find(n=>n.st==3&&D(n,b)<4);if(n)arrest(n,b,out)}}}
    else{b.it=0;hold(b,cp.x+(cp.v?(i?1:-1)*1.2:(i?-1:1)*5.2),cp.z+(cp.v?(i?-1:1)*5.2:(i?1:-1)*1.2),cp.v?i?0:Math.PI:i?Math.PI/2:-Math.PI/2,dt)}});
  const pz=S.npc.find(n=>n.st==7&&ms.some(b=>b.id==n.o));if(pz&&(!ferryOn(pl)||S.t-pz.ct>80)){S.cp=S.cp.filter(p=>p!=cp);for(const o of S.cars)o.wt=0;goHome(q)}}
// ambulance crews: go to whoever is down, treat players on the spot, carry officers to hospital
export const hurtList=pl=>[...S.bot.filter(b=>b.on&&b.dn&&!(b.amb>=0)),...[...pl.values()].filter(p=>p.on&&p.dn)];
const mname=q=>S.bot[q.m[0]].name,am=(out,q,t,to='*')=>out('am',to,mname(q),t);
function medic(q,ms,c,dt,out,pl){const L=hurtList(pl),other=S.sq.find(o=>o.role==7&&o!=q);
  if(q.s==0){for(const p of S.bot)if(p.dn&&p.amb==q.i){p.dn=0;p.hid=0;p.amb=-1;p.hp=null;p.an=0;const h=post(p);p.x=h.x;p.z=h.z;p.pa=null}
    const k=S.call;if(k){S.call=null;q.n=0;q.idle=0;go(q,k.x,k.z,11,0);return}
    const n=L.filter(p=>!(other.s&&!other.home&&Math.hypot(other.x-p.x,other.z-p.z)<45&&L.length<4)).sort((x,y)=>D(x,c)-D(y,c))[0];if(!n)q.see=0;else if((q.see=(q.see||0)+dt)>7){q.see=0;q.n=0;q.idle=0;go(q,n.x,n.z,11,0);am(out,q,'وصلنا بلاغ عن مصاب، طالعين له الحين')}return}
  const near=L.filter(p=>D(p,c)<48);let busy=false;
  ms.forEach((m,i)=>{const n=near.slice().sort((x,y)=>D(x,m)-D(y,m))[Math.min(i,near.length-1)];if(!n){hold(m,c.x-Math.cos(c.r)*2-Math.sin(c.r)*i*1.4,c.z+Math.sin(c.r)*2-Math.cos(c.r)*i*1.4,c.r,dt);m.tr=0;return}busy=true;
    if(D(n,m)<1.9){m.an=4;m.pa=null;m.try=0;m.r=turn(m.r,Math.atan2(n.x-m.x,n.z-m.z),dt*7);if((m.tr=(m.tr||0)+dt)>3.6){m.tr=0;q.n++;if(n.bot){n.amb=q.i;n.hid=1}else{n.dn=0;out('heal',n.id)}}}else{to(m,n.x,n.z,4.6,dt);m.an=2;m.try=(m.try||0)+dt;if(m.try>9&&D(n,m)<6||m.try>25){m.try=0;m.x=n.x+.9;m.z=n.z}}});
  if(q.t>150){goHome(q);return}if(busy)q.idle=0;else if((q.idle=(q.idle||0)+dt)>3.5){q.idle=0;const f=L.sort((x,y)=>D(x,c)-D(y,c))[0];if(f&&q.n<5)go(q,f.x,f.z,11,0);else{am(out,q,q.n?'خلصنا، عالجنا '+q.n+' وراجعين للمستشفى':'ما لقينا مصابين، راجعين');goHome(q)}}}
function amb(p,type,out,pl){const L=hurtList(pl),Q=S.sq.filter(q=>q.role==7),fr=Q.find(q=>q.s==0),say=(q,t)=>setTimeout(()=>am(out,q||Q[0],t,p.id),600+rnd()*500),eta=(q,x,z)=>Math.max(5,Math.round(Math.hypot(S.cars[q.car].x-x,S.cars[q.car].z-z)/5/5)*5+(q.s==0?15:0));
  if(type=='come'){const near=L.filter(o=>Math.hypot(o.x-p.x,o.z-p.z)<60);S.call={x:p.x,z:p.z};if(!fr)return say(null,'كل سياراتنا في مهمات الحين. سجلت موقعك وأول سيارة تفضى تجيك');return say(fr,near.length?'استلمت، عندكم '+near.length+' مصابين. نوصلكم خلال '+eta(fr,p.x,p.z)+' ثانية تقريبًا، لا تحركونهم':'تمام، جايين لموقعك خلال '+eta(fr,p.x,p.z)+' ثانية تقريبًا')}
  if(type=='where'){for(const q of Q)say(q,q.s==0?(S.call&&q==fr?'جهزنا السيارة وطالعين لكم الحين':'واقفين عند المستشفى وجاهزين'):q.home?'راجعين للمستشفى':q.s==3?'في الموقع ونعالج المصابين':'بالطريق، باقي '+eta(q,q.x,q.z)+' ثانية تقريبًا');return}
  if(type=='count')return say(fr,L.length?'المصابين الحين '+L.length+': '+L.slice(0,4).map(o=>o.name).join('، '):'الحمدلله، ما فيه مصابين مسجلين عندنا');
  if(type=='cancel'){S.call=null;return say(fr,'تمام، لغينا الطلب. سلامتكم')}
  say(fr,'أسمعك. تبي سيارة إسعاف لموقعك، ولا تسأل عن المصابين؟')}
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
  S.vn=-1;S.vq=-1;v.forEach((n,k)=>{n.life+=dt;const s=slot(k);if(Math.hypot(n.x-s.x,n.z-s.z)>.5){n.mv=1;to(n,s.x,s.z,1.9,dt)}else{n.pa=null;n.mv=0;n.r=turn(n.r,Math.PI,dt*6);if(k==0){if(!n.at){n.at=1;n.life=0;out('say',n.i,CASES[n.q][0])}S.vn=n.i;S.vq=n.q;const b=S.bot[0];if(b.on&&n.life>(hum[0]?22:7)){serve(n,CASES[n.q][1],b,pl,out)}}}
    if(n.life>(n.at?50:110)){n.st=0;n.pa=null;n.g=near(n.x,n.z);if(n.at&&hum[0])out('say',n.i,'طولتوا علي، بمشي')}});
  for(const i of[0]){const b=S.bot[i];if(b.on){const h=post(b);hold(b,h.x,h.z,0,dt)}}}
function serve(n,o,p,pl,out){const k=CASES[n.q][1],ok=k==o;n.st=0;n.pa=null;n.g=near(n.x,n.z);out('say',n.i,ok?['مشكورين ما قصرتوا','الله يعطيكم العافية'][ri(2)]:'مو هذا اللي أبيه…');if(!p.bot)out('pts',p.id,ok?70:-20,ok?'تصرف صحيح مع المراجع':'تصرف غلط مع المراجع');
  if(ok&&k==0)crime(pl);if(ok&&k==1&&startRaid(pl,out))nr=130;if(ok&&p.bot&&k<2)ph(out,p,k?'وصلنا بلاغ عن مسلحين، حوّلته للتدخل السريع':'مراجع بلّغ عن سرقة، حوّلته للدورية')}
// ---- what players ask of this part
export function botAct(p,a,out,pl){switch(a[0]){
  case'insp':{const c=S.cars[a[1]];if(c&&c.ai&&!c.d&&D(c,p)<5&&c.v<1.5)inspect(c,p,out);break}
  case'cp':{const o=S.cp.find(q=>q.by==p.id);if(o){S.cp=S.cp.filter(q=>q!=o);break}const s=street(p.x,p.z);if(D(s,p)<32)S.cp.unshift({...s,by:p.id,on:1,t:1e9});break}
  case'breach':if(S.raid&&D(p,{x:dens[S.raid.den].dx,z:dens[S.raid.den].dz})<4)breach(out);break;
  case'serve':{const n=S.npc[S.vn];if(n&&p.role===0&&D(p,spots.desk)<6)serve(n,a[1]|0,p,pl,out);break}
  case'amb':amb(p,String(a[1]),out,pl);break;
  case'clue':case'where':case'accuse':caseAct(p,a,out);break;
  case'phone':phone(p,String(a[1]),a[2]?(k,...v)=>k=='ph'?0:out(k,...v):out,pl);break}
  S.cp=S.cp.filter(q=>q.by.startsWith('bot')||pl.get(q.by)?.on)}
const nz=s=>s.replace(/[\u064B-\u0652ـ]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي');
export const where=o=>{const s=dens.map(d=>[D(d,o),d.name]).concat([[D(spots.station,o),'المركز']]).sort((a,b)=>a[0]-b[0])[0];const v=o.z<-55?'شمال':o.z>55?'جنوب':'وسط',h=o.x<-55?' غرب':o.x>55?' شرق':'';return s[0]<25?'عند '+s[1]:v+h+' المدينة'};
// places a player can name in an order
const PLACES=()=>[...shops.map(q=>[q.name,q.fx,q.fz]),...dens.map(d=>[d.name,d.ox,d.oz]),['المستشفى',spots.hosp.x,spots.hosp.z],['المركز',spots.station.x,spots.station.z],['دار الحكومة',rc(3)+27,bm(2)+36],['الحديقة',rc(3)+27,rc(3)+27]];
const findPlace=s=>{let b=null,bs=0;for(const q of PLACES()){let k=0;for(const w of nz(q[0]).split(' ')){const e=w.replace(/^ال/,'');if(e.length>2&&s.includes(e))k+=e.length}if(k>bs){bs=k;b=q}}return b};
const ORD=[['leave',/(^|\s)لا (تمسك|ترم|تطلق|تقرب|تتدخل|تلحق|تطارد|تسو)/],['come',/جيبو.{0,6}سيار/],['free',/(اتركوه|اتركوهم|فكوه|فكوهم|خلوه يروح|اطلقو سراح)/],['raid',/(اقتحم|نقتحم|داهم|ادخلو|اكسرو|هجوم|اهجم)/],['cp',/((?<!ال)تفتيش|(^|\s)فتش|نقطه|حاجز|سكرو|سكر الشارع|قفلو|اقفلو)/],['case',/(حققو|حقق في|القاتل|الجثه|جريمه القتل|الادله|المشتبه)/],['amb',/(اسعاف|عالجو|اسعفو|مصاب|طايح)/],['follow',/(اتبع|الحقوني|تبعوني|معاي|معي|يلا نروح|يلا نمشي|لاحقوني|امشو معي|خلكم معي|ورا?ي)/],['chase',/(امسك|مسكو|قبضو|ارمو|ارمي|اطلق|اضرب|اقتلو|صعق|كلبش|اعتقل|هاتو|دورو|دوروا|ابحث|لا يهرب|لا يهربون|لا تخلون|الحقوه|الحقوهم|روحو له|روحو لهم|طارد|لاحق|اقبض|جيبو|الحقو ال|العصابه|الحراميه)/],['spread',/(انتشر|توزع|دوريات|لفو|جولو)/],['come',/(تعال|تعالو|قربو|جوني|تجون|جو عندي|ابيكم|ابغاكم|امبيكم|احتاج|غطوني|احموني|الحق|ساعد|دعم|فزع|محتاج|عندي|جيبو احد)/],['ferry',/(نقل|خذو|استلم|ودوه|ودوهم)/],['home',/(ارجع|رجعو|ارتاحو|استريحو|انسحب|خلاص رجع|للمركز|وقفو المهمه)/],['guard',/(راقب|احرس|احمو|روح|توجه|اذهب|حاصر|طوق|وقفو|انتظرو|خلكم|ابقو|ثبتو|غطو|امنو|شوفو|شيكو)/]];
export const orderOf=t=>{const s=nz(t);if(/(وين|(^|\s)كم |ليش|متى|\?|؟)/.test(s)&&!/(اقتح|تعال|امسك)/.test(s))return null;return ORD.find(o=>o[1].test(s))?.[0]||null};
function phone(p,txt,out,pl){const s=nz(txt),L=S.bot.filter(b=>b.on&&!b.dn&&b.role!=7);if(!L.length)return;const by=L.find(b=>s.includes(nz(b.name))),R=r=>L.find(b=>b.role==r);
  const later=(b,t,d=350)=>b&&setTimeout(()=>ph(out,b,t),d+rnd()*350),busyQ=q=>S.npc.some(n=>(n.st==8&&n.car==q.car)||n.st==7&&q.m.some(i=>S.bot[i].id==n.o));
  // which crews take the order: a named officer's crew, a named branch, or every free patrol
  let F=S.sq.filter(q=>cop(q)&&mem(q).length);const all=/(كلكم|كل |جميع|الكل|كلهم)/.test(s),any3=S.sq.filter(q=>[1,2,3,5,6].includes(q.role)&&mem(q).length),nm=by&&any3.filter(q=>q.m.includes(by.i));if(nm?.length)F=nm;else if(/(اقتحام|تدخل)/.test(s))F=any3.filter(q=>q.role==3);else if(/(مفتش|التفتيش)/.test(s))F=any3.filter(q=>q.role==1);else if(all)F=any3;else if(/(باحث|محقق|جنائي)/.test(s))F=any3.filter(q=>q.role==6);else if(/(سري|مباحث)/.test(s))F=F.filter(q=>q.role==5);else if(/(دوري)/.test(s)&&!/دوريات/.test(s))F=F.filter(q=>q.role==2);
  const by2=q=>q.meet&&q.meet!=p.id&&pl.get(q.meet)?.on;if(!nm?.length&&!all&&F.length&&F.every(by2)){const x=any3.filter(q=>!by2(q));if(x.length)F=x}
  const lead=q=>mem(q)[0],load=q=>(q.meet&&q.meet!=p.id||q.pt?4:0)+(busyQ(q)?2:0)+(q.s?1:0),pick=n=>F.slice().sort((a,b)=>load(a)-load(b)||D(S.cars[a.car],p)-D(S.cars[b.car],p)).filter((q,i)=>!i||all||load(q)<4).slice(0,all?9:n);
  const free=q=>{if(q.role==1){S.cp=S.cp.filter(c=>c.by!='bot'+q.i);for(const o of S.cars)o.wt=0}},send=(q,x,z,o)=>{free(q);q.want=null;q.job=-1;q.idle=0;q.meet=o.id||0;q.pt=o.id?null:{x,z};q.still=0;if((q.s==0||q.s==3)&&D(mem(q)[0],{x,z})<38){q.s=3;q.t=0;q.home=0}else go(q,x,z,14,0);q.left=o.t},dr=/(يمين|يسار|قدام|شمال|جنوب|شرق|غرب|الجهه الثانيه)/.exec(s)?.[0],pc=findPlace(s)||(dr?(()=>{const f=[Math.sin(p.r),Math.cos(p.r)],v={'يمين':[-f[1],f[0]],'يسار':[f[1],-f[0]],'قدام':f,'الجهه الثانيه':[-f[0],-f[1]],'شمال':[0,-1],'جنوب':[0,1],'شرق':[1,0],'غرب':[-1,0]}[dr],c=q=>Math.max(-H+12,Math.min(H-12,q));return[dr=='الجهه الثانيه'?'للجهة الثانية':/شمال|جنوب|شرق|غرب/.test(dr)?'ناحية ال'+dr:dr,c(p.x+v[0]*48),c(p.z+v[1]*48)]})():null);let o=orderOf(txt);if(pc&&(o=='come'&&!/(تعال|عندي|جوني|جايين)/.test(s)||o=='follow'&&!/(اتبع|معي|معاي)/.test(s)))o='guard';
  if(!o&&/^(طيب|تمام|اوكي|اوك|ok|زين|حلو|يلا|اي|ايه|نعم|لا|خلاص|ماشي)[ .!]*$/i.test(s))return later(by||L[0],any(['حاضر يا قائد','تم يا قائد','على أمرك']));
  if(o=='leave'){const Q=pick(9).filter(q=>D(S.cars[q.car],p)<90||D(lead(q),p)<90);Q.forEach(q=>{send(q,p.x,p.z,{id:p.id,t:120});q.still=S.t+45});return later(Q[0]?lead(Q[0]):L[0],'علم! تاركينه لك يا قائد')}
  if(o=='amb'){amb(p,'come',out,pl);return later(by||L[0],'علم! طلبنا الإسعاف لموقعك')}
  if(o=='free'){const n=S.npc.filter(n=>n.st==7&&(isBot(n.o)||n.o==p.id)).sort((a,b)=>D(a,p)-D(b,p))[0];if(n){n.st=0;n.o='';n.pa=null;n.g=near(n.x,n.z)}return later(by||L[0],n?'علم! فكّيناه':'علم! ما نمسك أحد')}
  if(o=='case'){const k=S.cs?.st>0?S.cs:null,T=any3.filter(q=>q.role==6),q=T[0]||pick(1)[0];if(k&&q){if(q.role==6){q.see=99;q.meet=0;q.pt=null;q.csi=0;if(q.s!=3||D(S.cars[q.car],k)>30)go(q,k.x,k.z,13,0)}else send(q,k.x,k.z,{t:150});return later(lead(q),'علم! رايحين مسرح الجريمة')}if(q)return later(lead(q),'علم! جاهزين، أول ما يجي بلاغ قتل نطلع له')}
  if(o=='raid'){const b=R(3),q=S.sq.find(q=>q.role==3);if(!S.raid||!b){const Q=pick(2);Q.forEach(q=>send(q,p.x,p.z,{id:p.id,t:240}));return later(Q[0]?lead(Q[0]):L[0],'علم! جايينك وندخل معك')}q.ord=1;return later(b,q.s==3?'علم! نقتحم الحين':'علم! أول ما نوصل '+dens[S.raid.den].name+' نقتحم على طول')}
  if(o=='cp'){const Q=S.sq.filter(q=>q.role==1&&mem(q).length),q=Q.find(q=>q.s==0)||Q[0];if(!q){const Q=pick(1);Q.forEach(q=>send(q,p.x,p.z,{t:150}));return later(Q[0]?lead(Q[0]):L[0],'علم! جايين نسكّر الشارع معك')}const at=pc&&!/(هنا|عندي)/.test(s)?{x:pc[1],z:pc[2]}:p;q.want=street(at.x,at.z);if(q.s==3&&!q.home){S.cp=S.cp.filter(c=>c.by!='bot'+q.i);go(q,q.want.x,q.want.z,9,0);S.cp.unshift({...q.want,by:'bot'+q.i,on:0,t:110});q.want=null}return later(mem(q)[0],'علم! بنسكّر الشارع '+(pc&&at!=p?'عند '+pc[0]:'عندك')+' ونفتّش كل سيارة')}
  if(o=='ferry'){const b=R(4);return later(b||L[0],waiting().length?'علم! جايين ناخذهم':'علم! جاهزين، أول ما تكلبش أحد نجي ناخذه')}
  if(o=='follow'){const Q=pick(1);if(!Q.length)return later(L[0],'علم! بس كلنا مصابين الحين، كلّم الإسعاف');Q.forEach((q,i)=>{send(q,p.x,p.z,{id:p.id,t:600});later(lead(q),i?'وحنا بعد معك':busyQ(q)?'علم! المتهم معنا في السيارة وجايين وراك':'علم! معك وين ما تروح',350+i*500)});return}
  if(o=='come'){const Q=pick(2);if(!Q.length)return later(L[0],'علم! بس كلنا مصابين الحين، كلّم الإسعاف');Q.forEach((q,i)=>{send(q,p.x,p.z,{id:p.id,t:all?240:90});later(lead(q),i?'وحنا جايين بعد':busyQ(q)?'علم! ركّبنا المتهم وجايينك الحين':'علم! جايينك الحين',350+i*500)});return}
  if(o=='chase'){const g=S.cr.filter(c=>c.rep&&c.s<3&&S.npc[c.n].st!=12).sort((a,b)=>D(a,p)-D(b,p));if(!g.length){for(const q of F)q.call=1;return later(R(2)||L[0],'علم! ندور عليهم، وأول ما نشوفهم نمسكهم')}pick(9).forEach((q,i)=>{const k=g[i%g.length];if(!cop(q)){send(q,k.x,k.z,{t:120});return}q.meet=0;q.pt=null;q.idle=0;q.job=k.id;k.tr=0;go(q,k.x,k.z,20,0);later(lead(q),i?['وحنا من الجهة الثانية','معكم، بنطوقهم','بالطريق'][i%3]:'علم! طالعين على '+(S.int[g[0].gn]>0?GANG[g[0].gn]:'العصابة')+' وما نرجع إلا فيهم',350+i*450)});return}
  if(o=='spread'){const Q=pick(9),pts=[[1,1],[4,1],[1,4],[4,4],[3,5]];Q.forEach((q,i)=>{const[a,b]=pts[i%5];send(q,bm(a)+20,rc(b),{t:120})});return later(Q[0]?lead(Q[0]):L[0],'علم! توزعنا على أحياء المدينة')}
  if(o=='home'){for(const q of S.sq)if((q.s==3||q.s==2&&!q.home)&&q.role!=7){q.meet=0;q.pt=null;q.left=null;q.job=0;q.idle=0;if(q.role==1)S.cp=S.cp.filter(c=>c.by!='bot'+q.i);if(q.role!=3||!S.raid)goHome(q)}return later(by||L[0],'علم! الكل راجع للمركز')}
  if(o=='guard'||pc&&!/(وين|(^|\s)كم |\?|؟)/.test(s)){const at=pc||['موقعك',p.x,p.z],Q=pick(1);if(!Q.length)return later(L[0],'علم! بس كلنا مصابين الحين، كلّم الإسعاف');Q.forEach((q,i)=>{send(q,at[1],at[2],{t:150});later(lead(q),i?'وحنا نغطي الجهة الثانية':pc?'علم! رايحين '+pc[0]+' ونبلغك بأي شي':'علم! نأمّن موقعك وما نتحرك منه',350+i*450)});return}
  if(/(بلاغ|سرق|حرامي|مهم|وضع)/.test(s)){const c=S.cr.filter(c=>c.rep&&c.s<3).filter((q,i,l)=>l.findIndex(o=>o.g==q.g)==i);return later(R(0)||L[0],c.length?'عندنا '+c.map(c=>(S.int[c.gn]>0?GANG[c.gn]:'ملثمين')+': '+KIND[c.k]+' '+where(c)).slice(0,2).join('، و'):S.raid?'فيه '+S.raid.left+' مسلحين في '+dens[S.raid.den].name:'ما فيه بلاغات الحين، المدينة هادية')}
  if(/(وين|مكانكم|موقعكم)/.test(s)){[2,5,1,3,4,6].map(r=>by&&by.role!=r?null:R(r)).filter(Boolean).forEach((b,i)=>later(b,'أنا '+where(b),350+i*500));return}
  if(/(\?|؟|ليش|متى|(^|\s)كم |وش |ايش |شنو )/.test(s)&&!/(كيف|شلون|اخبار)/.test(s)){const c=S.gr.filter(g=>g.rep);return later(by||L[0],c.length?'البلاغات المفتوحة '+c.length+' يا قائد، أقربها '+KIND[c.sort((a,b)=>Math.hypot(a.kx-p.x,a.kz-p.z)-Math.hypot(b.kx-p.x,b.kz-p.z))[0].k]+' '+where({x:c[0].kx,z:c[0].kz}):'الوضع هادي يا قائد، '+L.length+' ضباط جاهزين لأوامرك')}
  const g=[[/(سلام|هلا|مرحب)/,['وعليكم السلام يا قائد','هلا والله بالقائد']],[/(كيف|شلون|اخبار)/,['بخير، ننتظر أوامرك','تمام يا قائد، والدوام ماشي']],[/(شكر|كفو|مشكور|بطل|ممتاز)/,['كفو عليك أنت','واجبنا يا قائد']],[/(جوع|قهوه|اكل)/,['قهوة المزاج على حسابك؟','مطعم البخاري بعد الدوام']],[/(هه|ضحك|نكت)/,['ههههه والله إنك فاضي','هههه ركّز في الدوام']]].find(q=>q[0].test(s));
  if(g)return later(by||L[ri(L.length)],g[1][ri(g[1].length)]);
{const Q=pick(1);if(Q.length)send(Q[0],p.x,p.z,{id:p.id,t:180});later(Q[0]?lead(Q[0]):by||L[0],any(['علم يا قائد! جايينك وننفذ','تم يا قائد، حنا معك','أبشر! جايينك الحين','حاضر يا قائد، على طول']))}}
export function botTakeOver(){caseTakeOver();for(const q of S.sq){const c=S.cars[q.car];Object.assign(q,{s:0,t:0,pa:null,job:0,idle:0,meet:0,home:0,pt:null,left:null,call:0});if(mem(q).length){c.x=c.hx;c.z=c.hz;c.r=c.hr;c.d='';c.v=0;c.P=c.R=null}q.on=0}for(const b of S.bot){b.hid=0;b.dn=0;b.hp=null;b.amb=-1;const h=post(b);b.x=h.x;b.z=h.z;b.pa=null}for(const n of S.npc)if(isBot(n.o)){n.o='';place(n)}for(const d of dens)setDoor(d.i,0);nr=40;nv=8}
