// Rooms for the public website. Browsers connect straight to each other (WebRTC, through PeerJS): the first player in a
// room is its hub, everyone sends their state to the hub, and the hub passes it on. If the hub leaves, another takes over.
(()=>{
  window.DAWRIYA_WEB=1;
  const opt=window.__peer||{debug:0},hubId=n=>'dawriya-hsn2-'+n,rid=()=>'p'+Math.random().toString(36).slice(2,11),wait=ms=>new Promise(r=>setTimeout(r,ms));
  const open=(id)=>new Promise((ok,no)=>{const p=id?new Peer(id,opt):new Peer(opt),t=setTimeout(()=>{p.destroy();no({code:'timeout'})},12000);p.on('open',()=>{clearTimeout(t);ok(p)});p.on('error',e=>{clearTimeout(t);if(!p.open){p.destroy();no({code:e.type})}})});
  const clean=o=>o&&typeof o=='object'&&!Array.isArray(o)?o:{};
  async function join(name,{create=false}={}){
    const me=rid(),P=new Map(),L=[],E=[];let my={},peer=null,hub=null,conns=new Map(),dead=false,timer=0,moving=false;
    const self=()=>({peer:me,isMe:true,sameTab:true,kind:'viewer',guest:false,presence:my}),all=()=>[self(),...P.values()];
    const fire=(left=[])=>{const c={peers:all(),joined:[],left,updated:[]};for(const f of L)f(c)};
    const put=(id,pr)=>{if(id!=me)P.set(id,{peer:id,isMe:false,sameTab:false,kind:'viewer',guest:false,presence:clean(pr)})};
    const gone=id=>{const q=P.get(id);if(q){P.delete(id);fire([q])}};
    const send=(c,m)=>{if(c.open&&(c.dataChannel?.bufferedAmount||0)<120000)try{c.send(m)}catch{}};
    // hub: one bundle to everybody, about 15 times a second
    const asHub=p=>{peer=p;hub=null;p.on('connection',c=>{let id=null;c.on('data',m=>{if(!m||typeof m!='object')return;if(typeof m.i=='string'&&/^p[a-z0-9]{4,14}$/.test(m.i)){if(!id){id=m.i;conns.set(id,c)}c.at=Date.now();put(id,m.p);fire()}});const bye=()=>{if(id&&conns.get(id)==c){conns.delete(id);gone(id)}};c.on('close',bye);c.on('error',bye)});p.on('disconnected',()=>{if(!dead)setTimeout(()=>{try{p.reconnect()}catch{}},1500)})};
    const asGuest=p=>new Promise((ok,no)=>{peer=p;const c=p.connect(hubId(name),{reliable:true,serialization:'json'});const t=setTimeout(()=>{p.destroy();no({code:'timeout'})},14000);p.on('error',e=>{clearTimeout(t);if(!hub){p.destroy();no({code:e.type=='peer-unavailable'?'no_room':e.type})}});
      c.on('open',()=>{clearTimeout(t);hub=c;c.at=Date.now();send(c,{i:me,p:my});ok()});c.on('data',m=>{c.at=Date.now();if(!Array.isArray(m?.a))return;const seen=new Set();for(const[i,pr]of m.a)if(typeof i=='string'){seen.add(i);put(i,pr)}const left=[...P.values()].filter(q=>!seen.has(q.peer));for(const q of left)P.delete(q.peer);fire(left)});
      const lost=()=>{if(hub==c&&!dead){hub=null;move()}};c.on('close',lost);c.on('error',lost)});
    // the hub is gone: whoever has been here longest claims the room name first, the others reconnect
    async function move(){if(moving||dead)return;moving=true;try{peer?.destroy()}catch{}const old=[...P.values()];P.clear();fire(old);for(let k=0;k<14&&!dead;k++){const order=old.filter(q=>(q.presence.t||0)<(my.t||0)).length;await wait(k?700+Math.random()*900:200+Math.min(order,6)*900);try{asHub(await open(hubId(name)));moving=false;return}catch(e){if(dead)return;if(e.code=='unavailable-id')try{await asGuest(await open());moving=false;return}catch{}}}moving=false;for(const f of E)f({code:'upstream_error'})}
    if(create){try{asHub(await open(hubId(name)))}catch(e){throw e.code=='unavailable-id'?{code:'taken'}:e}}else await asGuest(await open());
    timer=setInterval(()=>{const now=Date.now();if(hub){send(hub,{i:me,p:my});if(now-hub.at>9000){const c=hub;hub=null;try{c.close()}catch{}move()}}else if(!moving){for(const[id,c]of conns)if(now-c.at>12000){conns.delete(id);try{c.close()}catch{}gone(id)}const a=all().map(q=>[q.peer,q.presence]);for(const[id,c]of conns)send(c,{a:a.filter(q=>q[0]!=id)})}},66);
    return{presence(x){my={...my};for(const k in x)if(x[k]===null)delete my[k];else my[k]=x[k];return Promise.resolve()},peers:all,onPeers(f,e){L.push(f);if(e)E.push(e);setTimeout(()=>f({peers:all(),joined:all(),left:[],updated:[]}),0);return()=>L.splice(L.indexOf(f),1)},async leave(){dead=true;clearInterval(timer);try{peer.destroy()}catch{}}}
  }
  addEventListener('pagehide',()=>{});
  const lobby={join,presence:()=>Promise.resolve(),onPeers:()=>()=>{},onConnection:f=>{setTimeout(()=>f(true),0);return()=>{}}};
  window.claude={use:async n=>n=='room'&&window.Peer&&window.RTCPeerConnection?lobby:null};
})();
