// Murder cases. The host runs them; everybody sees the file on the phone. Clues are facts about the killer that rule suspects out.
import {S,D,ri,near,see,to,turn,crimeOf,place,intel,GANG,rnode,onCase,onPack,isBot,KIND} from './sim.js';
import {shops,walk,cell,clear,spots,gy} from './world.js';
const rnd=Math.random;
export const NM=['سعد','فهد','ناصر','خالد','ماجد','سالم','تركي','بدر','سارة','نورة','هند'],FM=['العتيبي','الحربي','القحطاني','الشمري','الدوسري','الغامدي','الزهراني'];
export const civ=i=>(i*7+(i/11|0)*3)%11,fam=i=>(i*5+2)%7,nameOf=i=>NM[civ(i)]+' '+FM[fam(i)];
// what each character looks like: sex, top colour group, top, legs group, legs, hair group
const TR=[[0,'beige','قميص مخطط فاتح','short','شورت بيج','dark'],[0,'beige','بلوزة بيج','black','بنطلون أسود','dark'],[0,'grey','جاكيت رمادي','black','بنطلون غامق','grey'],[0,'beige','صدرية بيج','black','بنطلون غامق','grey'],[0,'blue','قميص أزرق','black','بنطلون غامق','dark'],[0,'black','قميص أسود','jeans','جينز','light'],[0,'grey','قميص رمادي','beige','بنطلون بيج','grey'],[0,'black','بدلة سوداء','black','بنطلون أسود','dark'],[1,'pink','بلوزة وردية','jeans','جينز','light'],[1,'purple','بلوزة بنفسجية','black','بنطلون أسود','dark'],[1,'pink','جاكيت وردي','jeans','جينز','dark']];
const TOP={beige:'شي لونه بيج أو فاتح',grey:'شي رمادي',blue:'شي أزرق',black:'أسود',pink:'وردي',purple:'بنفسجي'},LEG={short:'شورت قصير',black:'بنطلون غامق',jeans:'جينز',beige:'بنطلون بيج'},HAIR={dark:'شعره غامق',light:'شعره فاتح',grey:'شايب أو أصلع'};
export const looks=i=>{const t=TR[civ(i)];return(t[0]?'امرأة':'رجال')+' · '+t[2]+' · '+t[4]};
// clue numbers: 0 body, 1 shell, 2 footprint, 3 victim's phone, 4 first witness, 5 second witness, 6 shop camera
export const CLUE=['فحص الجثة','فارغة رصاص','أثر حذاء','جوال الضحية','الشاهد الأول','الشاهد الثاني','كاميرا المحل'];
export function clueText(k,c){const K=c.kill,t=TR[civ(K)];return[
  'طلقة وحدة من قريب، وما فيه آثار مقاومة. الأغلب إن الضحية تعرف القاتل. الوفاة قبل البلاغ بـ '+c.mins+' دقايق تقريبًا',
  'من نفس ذخيرة '+GANG[c.gn]+'. القاتل له علاقة فيهم',
  t[0]?'مقاس 38: القاتل امرأة':'مقاس 44: القاتل رجال',
  'آخر مكالمة كانت مع شخص من عايلة '+FM[fam(K)],
  'يقول: ما شفت وجهه زين، بس '+(t[0]?HAIR[t[5]].replace('شعره','شعرها').replace('شايب','كبيرة').replace(' أو أصلع',''):HAIR[t[5]]),
  'متردد، يقول: أظنه لابس '+LEG[t[3]],
  'طالع في التسجيل لابس '+TOP[t[1]]][k]}
// does suspect i still fit clue k?
export function fits(i,k,c){const a=TR[civ(i)],b=TR[civ(c.kill)];return k==0||k==1&&!!(c.rec>>c.sus.indexOf(i)&1)||k==2&&a[0]==b[0]||k==3&&fam(i)==fam(c.kill)||k==4&&a[5]==b[5]||k==5&&a[3]==b[3]||k==6&&a[1]==b[1]}
export const found=(c,k)=>c.mask>>k&1;
export const clueAt=(c,k)=>k==0?S.npc[c.v]:k<4?{x:c.ev[k-1][0],z:c.ev[k-1][1]}:k<6?S.npc[c.wit[k-4]]:{x:shops[c.shop].kx,z:shops[c.shop].kz+shops[c.shop].d*2.4};
let nextCase=70,cid=1;
function open(pl){const ps=[...pl.values()].filter(p=>p.on),busy=n=>n.st!=0||n.keep!=null||n.sus||n.w||crimeOf(n);
  const L=S.npc.filter(n=>!busy(n)&&ps.every(p=>D(p,n)>45)&&!walk[cell(n.x,n.z)]&&gy(n.x,n.z)>0&&Math.abs(n.x)<150&&Math.abs(n.z)<150);if(L.length<16)return false;
  const v=L[ri(L.length)],kill=L.filter(n=>n!=v).sort((a,b)=>D(a,v)-D(b,v))[ri(3)];const free=[0,1,2,3,4,5].filter(i=>!(S.off[i]>S.t));if(!free.length)return false;
  const sus=[kill],pool=L.filter(n=>n!=v&&n!=kill).sort(()=>rnd()-.5);for(const same of[1,1,0])for(const n of pool){if(sus.includes(n)||sus.some(q=>civ(q.i)==civ(n.i)))continue;const a=TR[civ(n.i)],b=TR[civ(kill.i)],m=(a[0]==b[0])+(a[1]==b[1])+(a[3]==b[3])+(a[5]==b[5]);if(same&&m<2||fam(n.i)==fam(kill.i)&&sus.some(q=>q!=kill&&fam(q.i)==fam(kill.i)))continue;sus.push(n);break}
  while(sus.length<4){const n=pool.find(n=>sus.every(q=>civ(q.i)!=civ(n.i)));if(!n)return false;sus.push(n)}
  const ev=[];for(let k=0;k<500&&ev.length<3;k++){const a=rnd()*6.283,r=2.2+rnd()*5,x=v.x+Math.cos(a)*r,z=v.z+Math.sin(a)*r;if(!walk[cell(x,z)]&&(k>250||gy(x,z)>0)&&clear(walk,v.x,v.z,x,z)&&ev.every(q=>Math.hypot(q[0]-x,q[1]-z)>1.8))ev.push([Math.round(x*10)/10,Math.round(z*10)/10])}if(ev.length<3)return false;
  const order=sus.map(n=>n.i).sort(()=>rnd()-.5);let rec=1<<order.indexOf(kill.i);const o=ri(4);rec|=1<<o;const shop=shops.map((q,i)=>[Math.hypot(q.fx-v.x,q.fz-v.z),i]).sort((a,b)=>a[0]-b[0])[0][1];
  S.cs={id:cid++,st:0,x:v.x,z:v.z,v:v.i,kill:kill.i,sus:order,rec,ev,mask:0,out:0,wit:[],shop,gn:free[ri(free.length)],mins:3+ri(6),t:0,bt:0};
  v.st=11;v.pa=null;v.mv=0;v.o='';kill.kl=S.cs.id;kill.w=0;for(const n of sus)n.sus=S.cs.id;return true}
function close(st){const c=S.cs;if(!c)return;for(const n of S.npc)if(n.sus==c.id||n.wit==c.id){n.sus=n.wit=n.kl=0;if(n.st==1&&n.t>1e5)n.t=0}const v=S.npc[c.v];if(v.st==11)place(v);S.cs=null;nextCase=110+rnd()*110}
onCase((n,by,out,pl)=>{const c=S.cs;if(!c)return false;if(n.i!=c.kill){c.out|=1<<c.sus.indexOf(n.i);n.sus=0;return false}
  const k=[1,2,3,4,5,6].filter(k=>found(c,k)).length;intel(c.gn,24,out);out('solved',n.i,k);for(const p of pl.values())if(p.on)out('pts',p.id,p.id==by?800+k*60:p.role==6?600+k*60:250,'انحلت قضية القتل! القاتل '+nameOf(n.i));n.kl=0;close();return true});
export const wanted=(c,out)=>{if(c.st>=3)return;c.st=3;const n=S.npc[c.kill],id=9e4+c.id;if(!crimeOf(n)&&![7,8].includes(n.st)){S.gr.push({g:id,k:'kill',gn:c.gn,x:n.x,z:n.z,kx:n.x+rnd()*30-15,kz:n.z+rnd()*30-15,kr:30,rep:1,tg:'k',n0:1,t:0,call:null,wt:0,cars:[],drv:0,gone:1});S.cr.push({id,g:id,gn:c.gn,m:0,k:'kill',n:n.i,s:2,t:0,seen:-99,x:n.x,z:n.z,rep:1});n.c=id;n.arm=1;n.hp=4;n.stam=1;n.gc=null;if(n.st<3){n.st=5;n.t2=0;n.pa=null}}out('wanted',n.i)};
export function caseTick(dt,pl,out){const on=[...pl.values()].filter(p=>p.on);nextCase-=dt;const c=S.cs;if(!c){if(nextCase<0)nextCase=on.length&&open(pl)?1e9:6;return}c.t+=dt;
  // the killer got away in a car, was arrested as part of the gang, or left the city
  const kn=S.npc[c.kill];if(kn.kl!=c.id){close();return}if(c.st==3&&!crimeOf(kn)&&![7,8].includes(kn.st)){c.st=2;out('ph','التحقيق','القاتل اختفى من جديد. راجعوا الأدلة');c.bt=-60}
  if(c.st==0){ // nobody knows until somebody walks past
    if(c.t>18&&c.call==null){const w=S.npc.find(n=>n.st==0&&!n.sus&&!crimeOf(n)&&n.keep==null&&D(n,c)<9&&see(n,c,9)),o=on.find(p=>D(p,c)<12&&see(p,c,12));if(o)c.call=.1;else if(w){w.st=1;w.t=30;w.pa=null;w.r=Math.atan2(c.x-w.x,c.z-w.z);c.call=12+rnd()*10}else if(c.t>75)c.call=8}
    if(c.call!=null&&(c.call-=dt)<0){c.st=1;c.wit=[];const L=S.npc.filter(n=>(n.st==0||n.st==1)&&n.keep==null&&!n.sus&&!n.w&&!crimeOf(n)).sort((a,b)=>D(a,c)-D(b,c)).slice(0,2);L.forEach((n,i)=>{const a=1.2+i*2.6;let x=c.x+Math.cos(a)*7,z=c.z+Math.sin(a)*7;for(let k=0;k<24&&(walk[cell(x,z)]||!clear(walk,c.x,c.z,x,z));k++){const b=rnd()*6.283,r=4+rnd()*4;x=c.x+Math.cos(b)*r;z=c.z+Math.sin(b)*r}if(on.every(p=>D(p,n)>40)&&D(n,c)>14){n.x=x;n.z=z}n.st=1;n.t=1e6;n.pa=null;n.wit=c.id;n.wx=x;n.wz=z;c.wit.push(n.i)});out('murder',Math.round(c.x),Math.round(c.z))}return}
  for(const i of c.wit){const n=S.npc[i];if(n.wit!=c.id)continue;if(n.st!=1&&n.st<3){n.st=1;n.t=1e6}if(n.st==1){n.t=1e6;if(Math.hypot(n.x-n.wx,n.z-n.wz)>1.2){to(n,n.wx,n.wz,1.8,dt);n.mv=1}else n.r=turn(n.r,Math.atan2(c.x-n.x,c.z-n.z),dt*4)}}
  if(c.st==1&&(on.some(p=>D(p,c)<14)||S.bot.some(b=>b.on&&!b.hid&&!b.dn&&b.role==6&&D(b,c)<12)))c.st=2;
  if(c.t>660&&c.st<3){out('cold');close()}}
export function takeClue(k,p,out){const c=S.cs;if(!c||c.st<1||found(c,k))return false;c.mask|=1<<k;if(c.st==1)c.st=2;if(k==1)intel(c.gn,12,out);if(k>3&&k<6){const n=S.npc[c.wit[k-4]];n.wit=0;if(n.st==1)n.t=4}out('clue',k,p.bot?p.name:p.id);if(!p.bot)out('pts',p.id,60,CLUE[k]);return true}
export function caseAct(p,a,out){const c=S.cs;if(!c)return;if(a[0]=='clue'){const k=a[1]|0;if(p.role==6&&k>=0&&k<7&&D(p,clueAt(c,k))<(k==6?5:3.6))takeClue(k,p,out)}
  if(a[0]=='where'){const n=S.npc[c.sus[a[1]|0]];if(n)out('mark',p.id,Math.round(n.x+rnd()*24-12),Math.round(n.z+rnd()*24-12))}
  if(a[0]=='accuse'&&p.role==6&&c.st==2){const i=a[1]|0,n=c.sus[i];if(n==null||c.out>>i&1)return;if(S.t-(c.at||-99)<20){out('note',p.id,'النيابة تراجع طلبك السابق، انتظر شوي');return}if([1,2,3,4,5,6].filter(k=>found(c,k)).length<3){out('note',p.id,'النيابة رفضت: تحتاج 3 أدلة على الأقل');return}c.at=S.t;if(n==c.kill){out('pts',p.id,300,'النيابة وافقت على أمر القبض');wanted(c,out)}else{c.out|=1<<i;out('pts',p.id,-150,nameOf(n)+' عنده دليل براءة. ركّز في الأدلة')}}}
// ---- robot investigators: they work the scene step by step. With a player on the job they only keep people away
export function detect(q,ms,c,dt,out,hum,go,goHome,hold){const k=S.cs,b=ms[0];
  if(q.s==0){if(k&&k.st>=1&&k.st<3&&!hum[6]){q.see=(q.see||0)+dt;if(q.see>9){q.see=0;q.csi=0;go(q,k.x,k.z,13,0);out('ph',b.name,'استلمنا بلاغ الجثة، رايحين نعاين الموقع')}}return}
  if(!k||k.st<1||k.st>2){goHome(q);return}if(q.t>420){goHome(q);return}
  const left=[0,1,2,3,4,5].filter(i=>!found(k,i)&&(i<4||S.npc[k.wit[i-4]]?.st==1)),slow=hum[6]?1e9:11;
  ms.forEach((m,i)=>{const e=hum[6]?null:left[i%Math.max(1,left.length)];if(e==null){const a=i*3+1;hold(m,k.x+Math.cos(a)*2.6,k.z+Math.sin(a)*2.6,Math.atan2(k.x-m.x,k.z-m.z),dt);return}const g=clueAt(k,e);if(D(m,g)>1.5){to(m,g.x+.7,g.z+.7,2.6,dt);m.an=1;m.tr=0}else{m.an=4;m.pa=null;m.r=turn(m.r,Math.atan2(g.x-m.x,g.z-m.z),dt*6);if((m.tr=(m.tr||0)+dt)>slow){m.tr=0;takeClue(e,m,out)}}});
  if(!left.length&&!hum[6]){k.bt+=dt;if(k.bt>14&&!found(k,6))takeClue(6,b,out);if(k.bt>34){k.bt=0;out('ph',b.name,'راجعنا الأدلة كلها. القاتل '+nameOf(k.kill)+'، '+looks(k.kill)+'. طلع أمر القبض');wanted(k,out);goHome(q)}}}
// ---- snapshot
onPack(()=>{const c=S.cs;return c&&c.st?[c.id,c.st,Math.round(c.x*10),Math.round(c.z*10),c.v,c.kill,c.sus,c.rec,c.ev.flat().map(v=>Math.round(v*10)),c.mask,c.out,c.wit,c.shop,c.gn,c.mins,Math.round(c.t)]:0},h=>{S.cs=h?{id:h[0],st:h[1],x:h[2]/10,z:h[3]/10,v:h[4],kill:h[5],sus:h[6],rec:h[7],ev:[0,1,2].map(i=>[h[8][i*2]/10,h[8][i*2+1]/10]),mask:h[9],out:h[10],wit:h[11],shop:h[12],gn:h[13],mins:h[14],t:h[15],bt:0}:null});
export function caseTakeOver(){const c=S.cs;cid=1+(c?.id||0);nextCase=90;if(!c)return;for(const i of c.sus)S.npc[i].sus=c.id;S.npc[c.kill].kl=c.id;S.npc[c.v].st=11;for(const i of c.wit){const n=S.npc[i];n.wit=c.id;n.wx=n.x;n.wz=n.z}}
export const caseReset=()=>{nextCase=70};
