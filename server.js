// Die grosse Bescherung, Handy-Version: Server (Spielzustand, Regeln, Simulation).
const http=require('http'),fs=require('fs'),path=require('path'),os=require('os'),crypto=require('crypto');
const {WebSocketServer}=require('ws');
const QR=require('qrcode');
const G=require('./shared/data.js');
const SIM=require('./shared/sim.js');

const PORT=+process.env.PORT||3000;
const ROOT=__dirname;
const MAX_PLAYERS=8;

// ---------- Statische Dateien ----------
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon','.json':'application/json'};
const ROUTES_HTTP={'/':'public/index.html','/tv':'public/tv.html','/classic':'public/classic.html','/galerie':'public/galerie.html'};

function lanIp(){
 for(const list of Object.values(os.networkInterfaces()))for(const i of list||[])
  if(i.family==='IPv4'&&!i.internal&&!/^169\.254\./.test(i.address))return i.address;
 return null;
}

function serveFile(res,rel){
 const file=path.normalize(path.join(ROOT,rel));
 const ok=[path.join(ROOT,'public'),path.join(ROOT,'shared'),path.join(ROOT,'node_modules','three','build'),path.join(ROOT,'node_modules','three','examples','jsm')].some(d=>file.startsWith(d+path.sep));
 if(!ok)return notFound(res);
 fs.readFile(file,(err,buf)=>{
  if(err)return notFound(res);
  res.writeHead(200,{'Content-Type':TYPES[path.extname(file)]||'application/octet-stream','Cache-Control':'no-cache'});
  res.end(buf);
 });
}
function notFound(res){res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'});res.end('Nicht gefunden')}

const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://x');
 const p=url.pathname;
 if(p==='/api/info'){
  res.writeHead(200,{'Content-Type':'application/json'});
  return res.end(JSON.stringify({lan:lanIp(),port:PORT}));
 }
 if(p==='/api/qr'){
  const text=(url.searchParams.get('u')||'').slice(0,300);
  try{
   const svg=await QR.toString(text,{type:'svg',margin:1,color:{dark:'#2a0a10',light:'#fbf4ec'}});
   res.writeHead(200,{'Content-Type':'image/svg+xml'});return res.end(svg);
  }catch(e){return notFound(res)}
 }
 if(ROUTES_HTTP[p])return serveFile(res,ROUTES_HTTP[p]);
 if(p.startsWith('/shared/'))return serveFile(res,p.slice(1));
 if(p.startsWith('/vendor/addons/'))return serveFile(res,path.join('node_modules','three','examples','jsm',p.slice(15)));
 if(p.startsWith('/vendor/'))return serveFile(res,path.join('node_modules','three','build',p.slice(8)));
 return serveFile(res,path.join('public',p));
});

// ---------- Räume ----------
const rooms=new Map();
const CODE_CHARS='ABCDEFGHJKLMNPQRSTUVWXYZ';
const token=()=>crypto.randomBytes(12).toString('hex');
function newCode(){let c;do{c=Array.from({length:4},()=>CODE_CHARS[crypto.randomInt(CODE_CHARS.length)]).join('')}while(rooms.has(c));return c}

function createRoom(){
 const room={code:newCode(),hostToken:token(),phase:'lobby',settings:{nq:15,qtime:20,custom:''},
  players:[],pool:[],qi:0,q:null,timer:null,heist:null,nextPid:1,nextTrap:1,touched:Date.now(),sockets:new Set()};
 rooms.set(room.code,room);return room;
}
function resetPlayer(p){Object.assign(p,{money:G.START_MONEY,earned:G.START_MONEY,start:G.START_MONEY,dmg:0,saved:0,traps:[],ready:false,answer:null,answerAt:0,gain:null,right:0})}

// Aufräumen: Räume ohne Aktivität seit 12 Stunden
setInterval(()=>{const lim=Date.now()-12*3600e3;for(const [c,r] of rooms)if(r.touched<lim&&!r.sockets.size){clearTimeout(r.timer);rooms.delete(c)}},3600e3).unref();

// ---------- Ansichten ----------
function publicPlayers(room){
 return room.players.map(p=>({id:p.id,name:p.name,color:p.color,money:p.money,earned:p.earned,online:p.online,
  answered:p.answer!=null,ready:p.ready,bot:!!p.bot,nTraps:p.traps.length,spent:p.start-p.money}));
}
function questionView(room,forTv){
 const q=room.q;if(!q)return null;
 const rev=room.phase==='reveal';
 const v={i:room.qi,n:room.pool.length,t:q.t,z:q.z||null,q:q.q,h:!!q.h,value:G.qValue(q),a:q.order.map(i=>q.a[i]),
  deadline:q.deadline,qtime:room.settings.qtime};
 if(rev){
  v.correct=q.order.indexOf(0);v.fact=q.x||null;
  v.results=room.players.map(p=>({id:p.id,answer:p.answer,gain:p.gain||0}));
 }
 return v;
}
function ranking(room){
 return room.players.map(p=>({id:p.id,name:p.name,color:p.color,earned:p.earned,dmg:p.dmg,saved:p.saved,total:p.earned+p.dmg+p.saved}))
  .sort((a,b)=>b.total-a.total);
}
function viewFor(room,ws){
 const tv=ws.meta.role==='tv';
 const v={t:'state',now:Date.now(),code:room.code,phase:room.phase,players:publicPlayers(room),q:questionView(room,tv)};
 const h=room.heist;
 if(h){
  v.heist={routes:room.phase==='end'?h.routes:null,hp:h.hp,cur:h.cur,order:h.order};
  if(tv){v.heist.routes=h.routes;v.heist.results=h.results;v.heist.houses=h.houses}
 }
 if(room.phase==='end')v.ranking=ranking(room);
 if(tv){v.settings=room.settings;v.qcount=G.Q.length}
 else{
  const p=room.players.find(x=>x.id===ws.meta.pid);
  if(p){
   v.me={id:p.id,name:p.name,color:p.color,money:p.money,earned:p.earned,start:p.start,traps:p.traps,ready:p.ready,answer:p.answer,gain:p.gain};
   if(h){const idx=h.order.indexOf(p.id);v.me.houseIdx=idx;
    if(idx>=0&&(h.cur>idx||room.phase==='end')&&h.results[idx]){const r=h.results[idx];v.me.result={dmg:r.dmg,caught:r.caught,escaped:r.escaped,saved:r.saved,stolen:r.stolen,best:r.best}}
    else if(idx>=0&&idx===h.cur&&h.jokers[idx]){const s=h.sims[idx];v.me.jokers={...h.jokers[idx],live:!!(h.live[idx]&&s&&!s.done)}}}
  }
 }
 return v;
}
function send(ws,msg){if(ws.readyState===1)ws.send(JSON.stringify(msg))}
function broadcast(room){room.touched=Date.now();for(const ws of room.sockets)send(ws,viewFor(room,ws))}

// ---------- Quiz ----------
function parseCustom(text){
 return String(text||'').split('\n').map(l=>l.split(';').map(s=>s.trim())).filter(a=>a.length>=3&&a[0]&&a[1]&&a[2])
  .map(a=>({t:'Familie',q:a[0].slice(0,200),a:a.slice(1,5).map(s=>s.slice(0,80))}));
}
function startQuiz(room){
 const custom=parseCustom(room.settings.custom);
 const n=Math.min(room.settings.nq,G.Q.length+custom.length);
 const shuffle=a=>SIM.shuffleWith(Math.random,a);
 room.pool=shuffle(custom.concat(shuffle(G.Q).slice(0,Math.max(0,n-custom.length))));
 room.players.forEach(resetPlayer);
 room.heist=null;room.qi=0;askQuestion(room);
}
function askQuestion(room){
 clearTimeout(room.timer);
 const base=room.pool[room.qi];
 const ms=room.settings.qtime*1000;
 room.q={...base,order:SIM.shuffleWith(Math.random,base.a.map((_,i)=>i)),start:Date.now(),deadline:Date.now()+ms};
 room.players.forEach(p=>{p.answer=null;p.answerAt=0;p.gain=null});
 room.phase='question';
 room.timer=setTimeout(()=>reveal(room),ms+400);
 botsAnswer(room,ms);
 broadcast(room);
}
function reveal(room){
 if(room.phase!=='question')return;
 clearTimeout(room.timer);
 clearBotTimers(room);
 const q=room.q,correct=q.order.indexOf(0),ms=room.settings.qtime*1000;
 for(const p of room.players){
  if(p.answer===correct){
   const left=Math.max(0,Math.min(1,(q.deadline-p.answerAt)/ms));
   p.gain=G.qValue(q)+Math.round(G.SPEED_BONUS*left);
   p.money+=p.gain;p.earned+=p.gain;p.right++;
  }else p.gain=0;
 }
 room.phase='reveal';broadcast(room);
}
function maybeAllAnswered(room){
 const active=room.players.filter(p=>p.online);
 if(room.phase==='question'&&active.length&&active.every(p=>p.answer!=null)){
  clearTimeout(room.timer);room.timer=setTimeout(()=>reveal(room),700);
 }
}

// ---------- Testmodus: Bots ----------
const BOT_NAMES=['Testbot Rudi','Testbot Gritli','Testbot Housi','Testbot Vreni','Testbot Kari','Testbot Trudi','Testbot Sepp','Testbot Heidi'];
function addBot(room){
 if(room.players.length>=MAX_PLAYERS)return;
 const used=new Set(room.players.map(x=>x.color)),names=new Set(room.players.map(x=>x.name));
 const p={id:room.nextPid++,token:null,bot:true,name:BOT_NAMES.find(n=>!names.has(n))||'Testbot '+room.nextPid,color:G.COLORS.find(c=>!used.has(c))||'#fff',online:true};
 resetPlayer(p);room.players.push(p);
}
function clearBotTimers(room){(room.botTimers||[]).forEach(clearTimeout);room.botTimers=[]}
function botsAnswer(room,ms){
 clearBotTimers(room);
 const qi=room.qi;
 for(const p of room.players.filter(p=>p.bot)){
  room.botTimers.push(setTimeout(()=>{
   if(room.phase!=='question'||room.qi!==qi||p.answer!=null)return;
   // Bots liegen etwa jedes zweite Mal richtig
   p.answer=Math.random()<.5?room.q.order.indexOf(0):crypto.randomInt(room.q.order.length);
   p.answerAt=Date.now();broadcast(room);maybeAllAnswered(room);
  },1200+crypto.randomInt(Math.max(1,Math.floor(ms*.6)))));
 }
}
function botBuild(room,p){
 // Zufällig Fallen kaufen, bis das Geld nicht mehr reicht
 for(let guard=0;guard<40;guard++){
  const opts=[];
  for(const t of G.TRAPS)if(t.p<=p.money)for(const r of Object.keys(G.ROOMS))
   if(G.okIn(t,r)&&p.traps.filter(x=>x.room===r).length<G.ROOMS[r].cap)opts.push([t.id,r]);
  if(!opts.length)break;
  const [type,r]=opts[crypto.randomInt(opts.length)];buy(room,p,type,r);
 }
 p.ready=true;
}

// ---------- Bauen und Einbruch ----------
function toBuild(room){
 clearTimeout(room.timer);
 room.players.forEach(p=>{p.start=p.money;p.traps=[];p.ready=false;p.dmg=0;p.saved=0});
 room.heist=null;room.phase='build';
 room.players.filter(p=>p.bot).forEach(p=>botBuild(room,p));
 broadcast(room);
}
function buy(room,p,type,roomId){
 const t=G.TRAP[type];
 if(room.phase!=='build'||!t||!G.ROOMS[roomId]||p.money<t.p||!G.okIn(t,roomId))return 'Das geht hier nicht.';
 if(p.traps.filter(x=>x.room===roomId).length>=G.ROOMS[roomId].cap)return 'Dieses Zimmer ist voll.';
 p.traps.push({id:room.nextTrap++,type,room:roomId});p.money-=t.p;p.ready=false;
}
function sell(room,p,id){
 if(room.phase!=='build')return;
 const tr=p.traps.find(t=>t.id===id);if(!tr)return;
 p.traps=p.traps.filter(t=>t.id!==id);p.money+=G.TRAP[tr.type].p;p.ready=false;
}
function startHeist(room){
 if(room.phase!=='build'||!room.players.length)return;
 const routes={};G.BURG.forEach(b=>routes[b.id]=SIM.pickRoute(b.w));
 const avg=room.players.reduce((a,p)=>a+p.start,0)/room.players.length;
 const hp={};G.BURG.forEach(b=>hp[b.id]=G.hpFor(b,avg));
 // Reihenfolge: wenigste Quiz-Taler zuerst, die Quiz-Sieger zum Schluss
 const order=room.players.slice().sort((a,b)=>a.start-b.start||a.id-b.id).map(p=>p.id);
 const houses=order.map(pid=>{const p=room.players.find(x=>x.id===pid);p.dmg=0;p.saved=0;return {pid,name:p.name,color:p.color,traps:p.traps}});
 room.heist={routes,hp,order,houses,seed:crypto.randomInt(2**31),results:order.map(()=>null),sims:[],log:[],jokers:[],live:[],cur:0};
 room.phase='heist';broadcast(room);
}
// Jedes Haus läuft live: der Fernseher holt Schritt für Schritt ab, Joker vom Handy greifen sofort ein.
// h.log[i] ist die Liste aller Ereignis-Pakete von Haus i (Schritte und Joker), damit der Fernseher nichts verpasst.
function startHouse(h,i){
 h.sims[i]=new SIM.HouseSim(h.houses[i].traps,h.routes,h.hp,h.seed+i*7919);
 h.log[i]=[];h.jokers[i]={licht:true,hund:true,tuer:true};h.live[i]=false;h.results[i]=null;
}
function finishHouse(room,i){
 const h=room.heist,r=h.sims[i].result();
 h.results[i]={...h.houses[i],...r};
 const p=room.players.find(x=>x.id===h.order[i]);if(p){p.dmg=r.dmg;p.saved=r.saved}
}
function completeHouse(room,i){
 const h=room.heist;if(h.results[i])return;
 if(!h.sims[i])startHouse(h,i);
 const s=h.sims[i];while(!s.done)h.log[i].push(s.step());
 finishHouse(room,i);
}
function pushEvents(room,i,ev){
 const h=room.heist;h.log[i].push(ev);
 if(h.sims[i].done&&!h.results[i]){finishHouse(room,i);const d=ev.find(e=>e.k==='done');if(d)d.result=h.results[i]}
 for(const ws of room.sockets)if(ws.meta.role==='tv')send(ws,{t:'events',i,from:h.log[i].length-1,batches:[ev]});
}
function useJoker(room,i,kind,by){
 const h=room.heist,s=h.sims[i],j=h.jokers[i];
 if(!s||s.done||!h.live[i]||!j||!j[kind])return false;
 const ev=s.joker(kind);if(!ev)return false;
 j[kind]=false;ev[0].by=by;pushEvents(room,i,ev);return true;
}
function stepHouse(room,i,from){
 const h=room.heist;
 if(room.phase!=='heist'||i!==h.cur||!h.sims[i]||!Number.isInteger(from)||from<0)return;
 const log=h.log[i];
 if(from<log.length){
  // Fernseher hinkt hinterher (Neuverbindung, doppelte Anfrage): fehlende Pakete nochmal schicken
  for(const ws of room.sockets)if(ws.meta.role==='tv')send(ws,{t:'events',i,from,batches:log.slice(from)});
  return;
 }
 const s=h.sims[i];if(s.done)return;
 h.live[i]=true;
 pushEvents(room,i,s.step());
 // Testspieler setzen ihre Joker zufällig ein
 const p=room.players.find(x=>x.id===h.order[i]);
 if(p&&p.bot&&!s.done&&Math.random()<.3){
  const left=Object.keys(h.jokers[i]).filter(k=>h.jokers[i][k]);
  if(left.length)useJoker(room,i,left[crypto.randomInt(left.length)],p.name);
 }
 broadcast(room);
}

// ---------- Nachrichten ----------
function handle(ws,m){
 const meta=ws.meta;
 if(m.t==='host'){
  let room=null;
  if(m.code&&m.token){const r=rooms.get(String(m.code).toUpperCase());if(r&&r.hostToken===m.token)room=r}
  if(!room)room=createRoom();
  detach(ws);meta.room=room;meta.role='tv';room.sockets.add(ws);
  send(ws,{t:'hosted',code:room.code,token:room.hostToken});
  return broadcast(room);
 }
 if(m.t==='join'){
  const room=rooms.get(String(m.code||'').trim().toUpperCase());
  if(!room)return send(ws,{t:'error',msg:'Diesen Raumcode gibt es nicht.'});
  let p=m.token&&room.players.find(x=>x.token===m.token);
  if(!p){
   const name=String(m.name||'').trim().slice(0,18);
   if(!name)return send(ws,{t:'error',msg:'Bitte gib deinen Namen ein.'});
   if(['build','heist','end'].includes(room.phase))return send(ws,{t:'error',msg:'Das Spiel läuft schon. Mitmachen geht nur bis zum Ende des Quiz.'});
   if(room.players.length>=MAX_PLAYERS)return send(ws,{t:'error',msg:'Der Raum ist voll (8 Personen).'});
   if(room.players.some(x=>x.name.toLowerCase()===name.toLowerCase()))return send(ws,{t:'error',msg:'Diesen Namen gibt es schon. Nimm einen anderen.'});
   const used=new Set(room.players.map(x=>x.color));
   p={id:room.nextPid++,token:token(),name,color:G.COLORS.find(c=>!used.has(c))||'#fff',online:true};
   resetPlayer(p);room.players.push(p);
  }
  detach(ws);meta.room=room;meta.role='player';meta.pid=p.id;room.sockets.add(ws);p.online=true;
  send(ws,{t:'joined',code:room.code,token:p.token,pid:p.id});
  return broadcast(room);
 }
 const room=meta.room;if(!room)return;
 if(meta.role==='tv'){
  switch(m.t){
   case 'settings':
    if(room.phase!=='lobby')return;
    if([10,15,20,999].includes(+m.nq))room.settings.nq=+m.nq;
    if([10,15,20,30].includes(+m.qtime))room.settings.qtime=+m.qtime;
    if(typeof m.custom==='string')room.settings.custom=m.custom.slice(0,8000);
    return broadcast(room);
   case 'testbots':{
    if(room.phase!=='lobby')return;
    const n=Math.max(1,Math.min(+m.n||3,MAX_PLAYERS-room.players.length));
    for(let i=0;i<n;i++)addBot(room);
    return broadcast(room);}
   case 'skipquiz':{
    if(!['lobby','question','reveal','pause'].includes(room.phase)||!room.players.length)return;
    clearTimeout(room.timer);clearBotTimers(room);
    if(room.phase==='lobby')room.players.forEach(resetPlayer);
    room.players.forEach(p=>{const g=100+crypto.randomInt(81);p.money+=g;p.earned+=g});
    return toBuild(room);}
   case 'kick':
    if(room.phase!=='lobby')return;
    room.players=room.players.filter(p=>p.id!==m.pid);
    for(const s of room.sockets)if(s.meta.pid===m.pid){send(s,{t:'kicked'});s.meta.pid=null}
    return broadcast(room);
   case 'start':if(room.phase==='lobby'&&room.players.length)startQuiz(room);return;
   case 'reveal':return reveal(room);
   case 'next':
    if(room.phase!=='reveal')return;
    if(room.qi+1<room.pool.length){room.qi++;askQuestion(room)}else{room.phase='pause';broadcast(room)}
    return;
   case 'endquiz':
    if(room.phase!=='question'&&room.phase!=='reveal')return;
    clearTimeout(room.timer);room.phase='pause';return broadcast(room);
   case 'build':if(room.phase==='pause')toBuild(room);return;
   case 'heist':return startHeist(room);
   case 'show':{
    // Fernseher beginnt mit Haus i (auch nach Neuladen): übersprungene Häuser fertig rechnen, Haus i frisch starten
    const h=room.heist;
    if(room.phase!=='heist'||!Number.isInteger(m.i)||m.i<h.cur||m.i>=h.order.length)return;
    for(let j=0;j<m.i;j++)completeHouse(room,j);
    h.cur=m.i;startHouse(h,m.i);return broadcast(room);}
   case 'step':return stepHouse(room,m.i,m.from);
   case 'finish':
    if(room.phase!=='heist')return;
    room.heist.order.forEach((_,j)=>completeHouse(room,j));
    room.heist.cur=room.heist.order.length;room.phase='end';return broadcast(room);
   case 'retry':
    if(room.phase!=='end')return;
    room.players.forEach(p=>{p.money=p.start});toBuild(room);return;
   case 'new':
    clearTimeout(room.timer);room.players.forEach(resetPlayer);room.heist=null;room.q=null;room.phase='lobby';return broadcast(room);
  }
  return;
 }
 const p=room.players.find(x=>x.id===meta.pid);if(!p)return;
 switch(m.t){
  case 'answer':
   if(room.phase!=='question'||p.answer!=null||!Number.isInteger(m.i)||m.i<0||m.i>=room.q.order.length)return;
   p.answer=m.i;p.answerAt=Date.now();broadcast(room);maybeAllAnswered(room);return;
  case 'buy':{const err=buy(room,p,m.type,m.room);if(err)send(ws,{t:'error',msg:err});return broadcast(room)}
  case 'sell':sell(room,p,m.id);return broadcast(room);
  case 'ready':if(room.phase==='build'){p.ready=!!m.v;broadcast(room)}return;
  case 'joker':{
   const h=room.heist;if(room.phase!=='heist'||!SIM.JOKERS[m.kind])return;
   const i=h.order.indexOf(p.id);
   if(i<0||i!==h.cur||!useJoker(room,i,m.kind,p.name))send(ws,{t:'error',msg:'Dieser Joker geht gerade nicht.'});
   return broadcast(room);}
 }
}

function detach(ws){
 const room=ws.meta.room;if(!room)return;
 room.sockets.delete(ws);
 if(ws.meta.role==='player'){
  const pid=ws.meta.pid;
  const still=[...room.sockets].some(s=>s.meta.pid===pid);
  const p=room.players.find(x=>x.id===pid);
  if(p&&!still){p.online=false;maybeAllAnswered(room)}
 }
 ws.meta={};broadcast(room);
}

const wss=new WebSocketServer({server,path:'/ws',maxPayload:16*1024});
wss.on('connection',ws=>{
 ws.meta={};ws.alive=true;
 ws.on('pong',()=>ws.alive=true);
 ws.on('message',buf=>{let m;try{m=JSON.parse(buf)}catch(e){return}if(m&&typeof m.t==='string'){try{handle(ws,m)}catch(e){console.error(e)}}});
 ws.on('close',()=>detach(ws));
});
// Tote Verbindungen (Handy im Standby) erkennen
setInterval(()=>{for(const ws of wss.clients){if(!ws.alive){ws.terminate();continue}ws.alive=false;ws.ping()}},15000).unref();

server.listen(PORT,()=>{
 const ip=lanIp();
 console.log(`\n  Die grosse Bescherung läuft!\n`);
 console.log(`  Fernseher:  http://localhost:${PORT}/tv`);
 if(ip)console.log(`  Handys:     http://${ip}:${PORT}  (gleiches WLAN)`);
 console.log(`  Klassisch:  http://localhost:${PORT}/classic\n`);
});
