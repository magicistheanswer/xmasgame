// Automatischer Durchlauf: Fernseher + 3 Handys über WebSocket, ganzes Spiel.
// Aufruf: npm test
const {spawn}=require('child_process');
const path=require('path');
const assert=require('assert');
const WebSocket=require('ws');
const G=require('../shared/data.js');

const PORT=3000+Math.floor(Math.random()*2000)+2000;
const srv=spawn(process.execPath,[path.join(__dirname,'..','server.js')],{env:{...process.env,PORT}});
srv.stderr.on('data',d=>process.stderr.write(d));

const wait=ms=>new Promise(r=>setTimeout(r,ms));
function client(){
 return new Promise((res,rej)=>{
  const ws=new WebSocket(`ws://localhost:${PORT}/ws`);
  const c={ws,state:null,msgs:[],waiters:[]};
  c.send=m=>ws.send(JSON.stringify(m));
  c.next=(pred,ms=4000)=>new Promise((ok,fail)=>{
   const hit=c.msgs.find(pred);if(hit){c.msgs.splice(c.msgs.indexOf(hit),1);return ok(hit)}
   const w={pred,ok};c.waiters.push(w);
   setTimeout(()=>{if(c.waiters.includes(w)){c.waiters.splice(c.waiters.indexOf(w),1);fail(new Error('Timeout beim Warten auf: '+pred.toString().slice(0,120)))}},ms);
  });
  c.until=(pred,ms)=>c.state&&pred(c.state)?Promise.resolve(c.state):c.next(m=>m.t==='state'&&pred(m),ms).catch(e=>{throw new Error('Timeout: '+pred.toString()+' | Phase '+(c.state&&c.state.phase)+(c.state&&c.state.me?' Fallen '+JSON.stringify(c.state.me.traps)+' Geld '+c.state.me.money+' Name '+c.state.me.name:'')+' Fehler '+JSON.stringify(c.msgs.filter(m=>m.t==='error')))});
  ws.on('message',buf=>{
   const m=JSON.parse(buf);if(m.t==='state')c.state=m;
   const w=c.waiters.find(w=>w.pred(m));
   if(w){c.waiters.splice(c.waiters.indexOf(w),1);w.ok(m)}else if(m.t!=='state')c.msgs.push(m);
   if(c.msgs.length>200)c.msgs.splice(0,100);
  });
  ws.on('open',()=>res(c));ws.on('error',rej);
 });
}

async function main(){
 await wait(600);
 const tv=await client();
 tv.send({t:'host'});
 const hosted=await tv.next(m=>m.t==='hosted');
 const code=hosted.code;
 assert.match(code,/^[A-Z]{4}$/);

 // Beitreten
 const names=['Anna','Beat','Chrigi'];
 const P=[];
 for(const n of names){const c=await client();c.send({t:'join',code,name:n});c.joined=await c.next(m=>m.t==='joined');P.push(c)}
 const dup=await client();dup.send({t:'join',code,name:'anna'});
 assert.match((await dup.next(m=>m.t==='error')).msg,/Namen/);
 const bad=await client();bad.send({t:'join',code:'ZZZZ',name:'X'});
 assert.match((await bad.next(m=>m.t==='error')).msg,/Raumcode/);
 await tv.until(s=>s.players.length===3);
 console.log('✓ Lobby: 3 Personen, Duplikat und falscher Code abgelehnt');

 // Quiz: 10 Fragen, 10 Sekunden
 tv.send({t:'settings',nq:10,qtime:10,custom:'Wer isst am meisten Guetzli? ; Grosi ; Papi ; Mami ; Hund'});
 await tv.until(s=>s.settings.nq===10&&s.settings.qtime===10);
 tv.send({t:'start'});
 let sawCustom=false;
 for(let qi=0;qi<10;qi++){
  const s=await tv.until(s=>s.phase==='question'&&s.q.i===qi);
  assert.strictEqual(s.q.correct,undefined,'richtige Antwort darf vor der Auflösung nicht sichtbar sein');
  if(s.q.t==='Familie')sawCustom=true;
  const before=P.map(p=>p.state.me.money);
  P.forEach((p,i)=>p.send({t:'answer',i:(qi+i)%4}));
  P[0].send({t:'answer',i:3}); // zweite Antwort wird ignoriert
  const r=await tv.until(s=>s.phase==='reveal'&&s.q.i===qi,3000); // alle haben geantwortet: früh auflösen
  for(const [i,p] of P.entries()){
   const st=await p.until(s=>s.phase==='reveal'&&s.q.i===qi);
   const right=(qi+i)%4===r.q.correct;
   assert.strictEqual(st.me.answer,(qi+i)%4);
   if(right){assert.ok(st.me.gain>=r.q.value&&st.me.gain<=r.q.value+G.SPEED_BONUS,'Gewinn mit Tempobonus')}
   else assert.strictEqual(st.me.gain,0);
   assert.strictEqual(st.me.money,before[i]+st.me.gain);
  }
  tv.send({t:'next'});
 }
 assert.ok(sawCustom,'Familienfrage kam dran');
 await tv.until(s=>s.phase==='pause');
 console.log('✓ Quiz: 10 Fragen, Wertung inkl. Tempobonus, Familienfrage dabei');

 // Zeitablauf ohne Antworten testen wir mit «Neues Spiel» später nicht; hier: Bauen
 tv.send({t:'build'});
 await Promise.all(P.map(p=>p.until(s=>s.phase==='build')));
 const late=await client();late.send({t:'join',code,name:'Zu Spät'});
 assert.match((await late.next(m=>m.t==='error')).msg,/läuft schon/);

 // Regeln beim Kaufen
 const p0=P[0];
 p0.send({t:'buy',type:'eis',room:'wohnzimmer'}); // Glatteis nur draussen
 assert.match((await p0.next(m=>m.t==='error')).msg,/geht hier nicht/);
 for(let k=0;k<3;k++)p0.send({t:'buy',type:'murmel',room:'kinder'});
 await p0.until(s=>s.me.traps.length===3);
 p0.send({t:'buy',type:'murmel',room:'kinder'});
 const e2=await p0.next(m=>m.t==='error');
 assert.ok(/voll|geht hier nicht/.test(e2.msg));
 const sold=p0.state.me.traps[0];
 p0.send({t:'sell',id:sold.id});
 await p0.until(s=>s.me.traps.length===2);
 // Rest ausgeben
 for(const p of P){
  let guard=0;
  while(guard++<30){
   const m=p.state.me;
   const options=[];
   for(const t of G.TRAPS)if(t.p<=m.money)for(const r of Object.keys(G.ROOMS))
    if(G.okIn(t,r)&&m.traps.filter(x=>x.room===r).length<G.ROOMS[r].cap)options.push([t.id,r]);
   if(!options.length)break;
   const [type,room]=options[Math.floor(Math.random()*options.length)];
   const n=m.traps.length;p.lastBuy=[type,room];p.send({t:'buy',type,room});await p.until(s=>s.me.traps.length===n+1);
  }
  p.send({t:'ready',v:true});
 }
 await tv.until(s=>s.players.every(p=>p.ready));
 const startMoney=P.map(p=>p.state.me.start);
 console.log('✓ Bauen: falscher Ort, volles Zimmer, Zurücknehmen, Fertig-Status');

 // Reconnect mit Token
 P[1].ws.close();
 await tv.until(s=>s.players.some(p=>p.name==='Beat'&&!p.online));
 const re=await client();re.send({t:'join',code,token:P[1].joined.token});
 await re.next(m=>m.t==='joined');
 const rs=await re.until(s=>s.me&&s.me.name==='Beat');
 assert.ok(rs.me.traps.length>0,'Fallen nach Reconnect noch da');
 P[1]=re;
 await tv.until(s=>s.players.some(p=>p.name==='Beat'&&p.online));
 console.log('✓ Reconnect: Spieler per Token wiedergefunden, Haus erhalten');

 // Einbruch: live, Schritt für Schritt
 tv.send({t:'heist'});
 const hs=await tv.until(s=>s.phase==='heist');
 assert.strictEqual(hs.heist.houses.length,3);
 assert.ok(hs.heist.results.every(r=>r===null),'nichts vorberechnet');
 const ps=await P[0].until(s=>s.phase==='heist');
 assert.strictEqual(ps.heist.results,undefined,'Handys sehen fremde Ergebnisse nicht');
 assert.strictEqual(ps.heist.routes,null,'Handys sehen die Routen nicht');
 const order=hs.heist.order;
 // Reihenfolge: wenigstes Startgeld zuerst
 const byPid=id=>P.find(p=>p.state.me.id===id);
 const st=order.map(id=>byPid(id).state.me.start);
 for(let i=1;i<st.length;i++)assert.ok(st[i-1]<=st[i]);

 // Haus i abspielen wie der Fernseher: Pakete holen, bis «done» kommt. onStep darf Joker drücken.
 async function playHouse(T,i,onStep){
  T.send({t:'show',i});
  await T.until(s=>s.heist.cur===i);
  const got=[];let n=0,nb=0;
  while(!got.some(e=>e.k==='done')){
   T.send({t:'step',i,from:nb});
   const m=await T.next(m=>m.t==='events'&&m.i===i);
   if(m.from<=nb){for(const ev of m.batches.slice(nb-m.from))got.push(...ev);nb=Math.max(nb,m.from+m.batches.length)}
   if(onStep&&n++<40)await onStep(got);
  }
  // Joker-Pakete, die nach «done» noch unterwegs sind, gibt es nicht
  return got;
 }
 function checkResult(r,events){
  const sum=events.filter(e=>['hit','scare','door'].includes(e.k)).reduce((a,e)=>a+e.dmg,0);
  assert.strictEqual(sum,r.dmg,'Schaden = Treffer + Joker');
  assert.strictEqual(r.caught.length+r.escaped.length,2);
  const lootV=Object.fromEntries(Object.values(G.LOOT).flat().map(i=>[i.id,i.v]));
  assert.strictEqual(r.saved,G.LOOT_TOTAL-r.stolen.reduce((a,id)=>a+lootV[id],0));
  const grabbed=events.filter(e=>e.k==='grab').map(e=>e.item);
  assert.strictEqual(new Set(grabbed).size,grabbed.length,'jede Wertsache nur einmal geklaut');
  for(const e of events.filter(e=>e.k==='out'))for(const id of e.dropped)assert.ok(!r.stolen.includes(id),'fallengelassene Beute ist gerettet');
 }

 // Haus 1 mit Jokern vom Handy
 const owner=byPid(order[0]),other=byPid(order[1]);
 tv.send({t:'show',i:0});
 await owner.until(s=>s.me.jokers&&s.me.jokers.licht&&!s.me.jokers.live);
 owner.send({t:'joker',kind:'licht'});
 assert.match((await owner.next(m=>m.t==='error')).msg,/Joker/,'vor dem ersten Schritt kein Joker');
 const used=[];
 const ev0=await playHouse(tv,0,async got=>{
  if(got.some(e=>e.k==='done'))return;
  const kind=['licht','hund','tuer'][used.length];if(!kind)return;
  await owner.until(s=>s.me.jokers&&s.me.jokers.live);
  owner.send({t:'joker',kind});used.push(kind);
  await owner.until(s=>!s.me.jokers||s.me.jokers[kind]===false);
  if(kind==='licht'){
   other.send({t:'joker',kind:'tuer'});
   assert.match((await other.next(m=>m.t==='error')).msg,/Joker/,'fremdes Haus: kein Joker');
   owner.send({t:'joker',kind:'licht'});
   assert.match((await owner.next(m=>m.t==='error')).msg,/Joker/,'jeder Joker nur einmal');
  }
 });
 const jk=ev0.filter(e=>e.k==='joker');
 assert.ok(jk.length>=1&&jk.every(e=>e.by===owner.state.me.name),'Joker kommen am Fernseher an');
 assert.ok(ev0.some(e=>e.k==='scare'),'Licht an erschreckt');
 const r0=(await tv.until(s=>s.heist.results[0])).heist.results[0];
 checkResult(r0,ev0);
 console.log(`✓ Live-Einbruch: Joker ${used.join(', ')} eingesetzt, Fremde und doppelte Joker abgelehnt`);

 // Haus 2 normal, dann Haus 3 per «finish» vorspulen
 const ev1=await playHouse(tv,1);
 await owner.until(s=>s.me.result);
 assert.ok(!byPid(order[2]).state.me.result,'Ergebnis erst, wenn das Haus gezeigt wurde');
 checkResult((await tv.until(s=>s.heist.results[1])).heist.results[1],ev1);
 // doppelte Anfrage: Fernseher bekommt fehlende Pakete nochmal statt neuer Schritte
 tv.send({t:'show',i:2});await tv.until(s=>s.heist.cur===2);
 tv.send({t:'step',i:2,from:0});const a1=await tv.next(m=>m.t==='events'&&m.i===2);
 tv.send({t:'step',i:2,from:0});const a2=await tv.next(m=>m.t==='events'&&m.i===2);
 assert.deepStrictEqual(a2.batches[0],a1.batches[0],'Wiederholung liefert dasselbe Paket');
 tv.send({t:'finish'});
 const es=await tv.until(s=>s.phase==='end');
 assert.ok(es.heist.results.every(r=>r),'alle Häuser fertig gerechnet');
 for(const x of es.ranking){
  const r=es.heist.results.find(r=>r.pid===x.id);
  assert.strictEqual(x.total,x.earned+r.dmg+r.saved);
 }
 assert.strictEqual(es.heist.results[0].dmg,r0.dmg,'Joker-Schaden bleibt in der Wertung');
 for(let i=1;i<es.ranking.length;i++)assert.ok(es.ranking[i-1].total>=es.ranking[i].total);
 assert.ok(es.heist.routes.bruno&&es.heist.routes.ferdi);
 console.log('✓ Einbruch: Schaden = Treffer + Joker, Spoiler-Schutz, Reihenfolge, Wertung');
 console.log('  '+es.ranking.map(x=>`${x.name} ${x.total} (${x.earned}+${x.dmg}+${x.saved})`).join(' · '));

 // Nochmal bauen
 tv.send({t:'retry'});
 await tv.until(s=>s.phase==='build');
 for(const [i,p] of P.entries()){const s=await p.until(s=>s.phase==='build');assert.strictEqual(s.me.money,startMoney[i]);assert.strictEqual(s.me.traps.length,0)}
 console.log('✓ Nochmal bauen: Geld zurück, Häuser leer');

 // Neues Spiel und Zeitablauf
 tv.send({t:'new'});
 await tv.until(s=>s.phase==='lobby'&&s.players.length===3);
 tv.send({t:'settings',nq:10,qtime:10,custom:''});
 tv.send({t:'start'});
 await tv.until(s=>s.phase==='question'&&s.q.i===0);
 P[0].send({t:'answer',i:0});
 tv.send({t:'reveal'});
 const rv=await tv.until(s=>s.phase==='reveal');
 assert.strictEqual(rv.q.results.find(r=>r.id===P[1].state.me.id).answer,null);
 console.log('✓ Neues Spiel, manuelles Auflösen ohne alle Antworten');

 // TV-Reconnect
 tv.ws.close();
 const tv2=await client();tv2.send({t:'host',code,token:hosted.token});
 const h2=await tv2.next(m=>m.t==='hosted');
 assert.strictEqual(h2.code,code);
 await tv2.until(s=>s.phase==='reveal');
 console.log('✓ Fernseher-Reconnect: gleicher Raum, gleicher Stand');

 // Testmodus: Bots und Quiz überspringen, in einem eigenen Raum
 const tv3=await client();tv3.send({t:'host'});await tv3.next(m=>m.t==='hosted');
 tv3.send({t:'testbots',n:3});
 const bs=await tv3.until(s=>s.players.length===3&&s.players.every(p=>p.bot));
 tv3.send({t:'start'});
 await tv3.until(s=>s.phase==='reveal',15000); // Bots antworten von selbst, dann wird früh aufgelöst
 tv3.send({t:'skipquiz'});
 const b3=await tv3.until(s=>s.phase==='build'&&s.players.every(p=>p.ready));
 assert.ok(b3.players.every(p=>p.nTraps>0&&p.money<10),'Bots haben ihr Geld verbaut');
 tv3.send({t:'heist'});
 const h3=await tv3.until(s=>s.phase==='heist');
 assert.strictEqual(h3.heist.houses.length,3);
 let botJ=0;
 for(let i=0;i<3;i++){const ev=await playHouse(tv3,i);botJ+=ev.filter(e=>e.k==='joker').length;checkResult((await tv3.until(s=>s.heist.results[i])).heist.results[i],ev)}
 console.log(`✓ Testmodus: Bots antworten, bauen und setzen Joker (${botJ}) selbst, Quiz überspringen`);

 console.log('\nAlle Tests bestanden.');
}

main().then(()=>{srv.kill();process.exit(0)}).catch(e=>{console.error('✗',e);srv.kill();process.exit(1)});
