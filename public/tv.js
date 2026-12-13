// Fernseher (Host): zeigt Lobby, Fragen, Auflösung und die Einbruch-Show. Steuert die Phasen.
(function(){
const $=s=>document.querySelector(s);
const {ROOMS,ROUTES,TRAP,BURG,SLOT_LABEL,SLOT_COLOR}=G;
const {house,burglarSVG}=HOUSE;
const BN=Object.fromEntries(BURG.map(b=>[b.id,b]));
const KEY='bescherung-host';

let S=null,rendered='',joinUrl='',cdTimer=null,SHOW=null;
let host={};try{host=JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){}

// ---------- Ton (public/sound.js) ----------
const sfx={ok:()=>SFX.play('reveal'),tick:()=>SFX.play('tick'),step:()=>SFX.play('step'),ko:()=>SFX.play('ko'),
 win:()=>SFX.play('win'),join:()=>SFX.play('join'),grab:()=>SFX.play('grab'),escape:()=>SFX.play('escape'),answer:()=>SFX.play('answer')};

// ---------- Verbindung ----------
const net=NET(onMsg,()=>net.send({t:'host',code:host.code,token:host.token}),on=>{
 const el=$('#net');el.textContent=on?'verbunden':'Verbindung weg, verbinde neu …';el.className='status'+(on?'':' off');
});
function onMsg(m){
 if(m.t==='hosted'){
  host={code:m.code,token:m.token};try{localStorage.setItem(KEY,JSON.stringify(host))}catch(e){}
  makeJoinUrl(m.code);
 }else if(m.t==='state'){
  const prev=S;S=m;
  if(prev&&S.players.length>prev.players.length)sfx.join();
  if(prev&&prev.phase==='question'&&S.phase==='reveal')sfx.ok();
  if(prev&&S.phase==='question'&&prev.phase==='question'&&S.players.filter(p=>p.answered).length>prev.players.filter(p=>p.answered).length)sfx.answer();
  if(prev&&prev.phase!=='end'&&S.phase==='end')setTimeout(()=>SFX.play('fanfare'),300);
  SFX.music(['lobby','pause','build','end'].includes(S.phase));
  render();
 }else if(m.t==='events')feedIn(m);
}
async function makeJoinUrl(code){
 let base=location.origin;
 if(/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)){
  try{const i=await (await fetch('/api/info')).json();if(i.lan)base=`http://${i.lan}:${i.port}`}catch(e){}
 }
 joinUrl=`${base}/?r=${code}`;
 rendered='';render();
}

// ---------- Bausteine ----------
const dot=c=>`<i class="dot" style="background:${c}"></i>`;
function optsHTML(q,rev){
 return `<div class="opts">${q.a.map((a,i)=>`<div class="opt s${i} ${rev?(i===q.correct?'right':'wrong'):''}" style="background:${SLOT_COLOR[i]}"><span class="l">${SLOT_LABEL[i]}</span><span>${esc(a)}</span></div>`).join('')}</div>`;
}
function scoreList(players){
 const list=players.slice().sort((a,b)=>b.money-a.money);
 const max=Math.max(1,...list.map(p=>p.money));
 return `<div class="score">${list.map(p=>`<div class="sc">${dot(p.color)}<div><div>${esc(p.name)}</div><div class="track"><i style="width:${p.money/max*100}%;background:${p.color}"></i></div></div><span class="money">${p.money} T</span></div>`).join('')}</div>`;
}
const pname=id=>{const p=S.players.find(x=>x.id===id);return p?p.name:'?'};

// ---------- Bildschirme ----------
function vLobby(){
 const st=S.settings;
 return `<section class="lobby">
  <div>
   <h1>Die grosse Bescherung</h1>
   <p class="lead">Holt eure Handys raus! Erst kommt das Quiz rund um Weihnachtsfilme und Weihnachten, dann baut jede Person ihr eigenes Haus voller Fallen. Bruno und Ferdi brechen überall ein, auf den gleichen Wegen. Wer sie am härtesten erwischt, gewinnt.</p>
   <div class="joinbox">
    ${joinUrl?`<img src="/api/qr?u=${encodeURIComponent(joinUrl)}" alt="QR-Code zum Beitreten">`:''}
    <div><p class="mut">QR-Code scannen oder aufrufen:</p>
     <p class="url">${esc(joinUrl.replace(/\?r=.*/,''))||'…'}</p>
     <p class="mut" style="margin-top:10px">Raumcode</p><p class="code">${esc(S.code)}</p></div>
   </div>
  </div>
  <div class="card">
   <h3>Mit dabei <span id="pcount" class="mut" style="font-family:Nunito;font-weight:800;font-size:18px"></span></h3>
   <div id="plist" class="plist"></div>
   <div class="settings">
    <label>Fragen<select id="nq">${[10,15,20,999].map(n=>`<option value="${n}" ${st.nq==n?'selected':''}>${n===999?`alle (${S.qcount})`:n}</option>`).join('')}</select></label>
    <label>Zeit pro Frage<select id="qtime">${[10,15,20,30].map(n=>`<option value="${n}" ${st.qtime==n?'selected':''}>${n} Sekunden</option>`).join('')}</select></label>
   </div>
   <details><summary>Eigene Familienfragen hinzufügen</summary>
    <p class="small mut" style="margin-bottom:8px">Pro Zeile: Frage ; richtige Antwort ; falsch ; falsch ; falsch. Diese Fragen kommen immer dran.</p>
    <textarea id="custom" placeholder="Wer hat 2019 den Braten anbrennen lassen? ; Papa ; Mama ; Oma ; Der Hund">${esc(st.custom)}</textarea>
   </details>
   <p class="small mut" style="margin-top:14px">Richtig = 10 Taler (schwere Fragen 20), dazu bis zu 5 Taler Tempobonus. Startgeld 30 Taler.</p>
   <button id="startbtn" type="button" class="go" data-act="start" style="width:100%;margin-top:12px;font-size:21px">Los geht’s: das Quiz</button>
   <details class="testmode"><summary>Testmodus</summary>
    <p class="small mut" style="margin-bottom:10px">Zum Ausprobieren ohne ganzes Quiz. Testspieler antworten und bauen ihr Haus selbst.</p>
    <div class="row">
     <button type="button" data-act="testbots">+3 Testspieler</button>
     <button id="skipbtn" type="button" data-act="skipquiz">Quiz überspringen</button>
     <a href="/galerie" target="_blank" rel="noopener" class="ghost" style="display:inline-flex;align-items:center;min-height:44px;padding:10px 18px;border-radius:12px;color:var(--ink);text-decoration:none;font-weight:800">Fallen-Galerie ↗</a>
    </div>
    <p class="small mut" style="margin-top:8px">«Quiz überspringen» gibt allen 100–180 Taler und geht direkt zum Hausbau.</p>
   </details>
  </div>
 </section>`;
}
function patchLobby(){
 $('#plist').innerHTML=S.players.length?S.players.map(p=>`<div class="pchip ${p.online?'':'off'}">${dot(p.color)}<span>${esc(p.name)}${p.bot?' 🤖':''}</span><button type="button" data-act="kick" data-pid="${p.id}" aria-label="${esc(p.name)} entfernen">✕</button></div>`).join('')
  :'<p class="mut">Noch niemand da. Scannt den QR-Code!</p>';
 $('#pcount').textContent=S.players.length?`(${S.players.length})`:'';
 $('#startbtn').disabled=!S.players.length;
 const sk=$('#skipbtn');if(sk)sk.disabled=!S.players.length;
}

function vQuestion(){
 const q=S.q;
 return `<section>
  <div class="qtop"><div class="row" style="gap:8px"><span class="tag">${esc(q.t)}</span>${q.h?'<span class="tag hard">Schwer · 20 Taler</span>':''}</div><span class="mut">Frage ${q.i+1} von ${q.n}</span></div>
  ${q.z?`<p class="quote">${esc(q.z)}</p>`:''}
  <p class="q">${esc(q.q)}</p>
  ${optsHTML(q,false)}
  <div class="cd"><div class="track"><i id="cdbar" style="width:100%"></i></div><b id="cdtxt"></b></div>
  <div class="plist" style="grid-template-columns:repeat(auto-fill,minmax(200px,1fr))">${S.players.map(p=>`<div class="pchip ${p.answered?'done':''} ${p.online?'':'off'}">${dot(p.color)}<span>${esc(p.name)}</span><span class="st">${p.answered?'✓':'…'}</span></div>`).join('')}</div>
  <div class="row" style="margin-top:14px"><button type="button" data-act="reveal">Jetzt auflösen</button><button type="button" class="ghost" data-act="endquiz">Quiz hier beenden</button>${S.players.some(p=>p.bot)?'<button type="button" class="ghost" data-act="skipquiz">Quiz überspringen (Test)</button>':''}</div>
 </section>`;
}
function vReveal(){
 const q=S.q,res=Object.fromEntries(q.results.map(r=>[r.id,r]));
 const last=q.i+1>=q.n;
 return `<div class="split">
  <section>
   <div class="qtop"><span class="tag">${esc(q.t)}</span><span class="mut">Frage ${q.i+1} von ${q.n}</span></div>
   ${q.z?`<p class="quote" style="font-size:clamp(24px,2.6vw,36px)">${esc(q.z)}</p>`:''}
   <p class="q" style="font-size:clamp(22px,2.4vw,32px)">${esc(q.q)}</p>
   ${optsHTML(q,true)}
   ${q.fact?`<p class="fact">${esc(q.fact)}</p>`:''}
  </section>
  <aside class="card">
   <h3 style="margin-bottom:12px">So habt ihr getippt</h3>
   <div class="score" style="margin-bottom:20px">${S.players.map(p=>{const r=res[p.id]||{};return `<div class="sc">${dot(p.color)}<span>${esc(p.name)} <span class="mut small">${r.answer!=null?SLOT_LABEL[r.answer]:'keine Antwort'}</span></span>${r.gain?`<span class="gain">+${r.gain}</span>`:'<span class="miss">–</span>'}</div>`}).join('')}</div>
   <h3 style="margin-bottom:12px">Taler-Stand</h3>${scoreList(S.players)}
   <button type="button" class="go" data-act="next" style="width:100%;margin-top:20px;font-size:20px">${last?'Quiz beenden':'Nächste Frage'}</button>
  </aside>
 </div>`;
}
function vPause(){
 const top=S.players.slice().sort((a,b)=>b.money-a.money)[0];
 return `<div class="split">
  <section>
   <h2>Akt 1 geschafft!</h2>
   <p class="lead">${top?esc(top.name)+' kennt die Filme am besten. ':''}Jetzt wird es ernst: Heute Nacht brechen zwei Einbrecher in <b>jedes</b> eurer Häuser ein, und zwar überall auf den gleichen Wegen. Sie stopfen alles in ihre Säcke, was sie finden: Geschenke, Fernseher, Schmuck … Wird einer gefangen, lässt er den Sack fallen. Mit euren Talern kauft ihr Fallen und stellt sie auf dem Handy in euer eigenes Haus. Und wenn euer Haus dran ist, habt ihr drei Joker auf dem Handy: 💡 Licht an, 🐕 Hund bellt, 🚪 Tür zuknallen.</p>
   <div class="card">${scoreList(S.players)}</div>
   <button type="button" class="go" data-act="build" style="margin-top:18px;font-size:21px">Akt 2: Häuser bauen</button>
  </section>
  <aside>
   ${house({})}
   <div class="burgs">${BURG.map(b=>`<div class="burg"><svg viewBox="-40 -125 80 135" width="60" height="100" style="float:right">${burglarSVG(b.id)}</svg><h3>${b.full}</h3><p>${b.info}</p></div>`).join('')}</div>
   <p class="small mut" style="margin-top:10px">Mögliche Wege: Haustür, Hintertür, Kellerfenster oder übers Dach. Alle enden im Wohnzimmer bei den Geschenken.</p>
  </aside>
 </div>`;
}
function vBuild(){
 const ready=S.players.filter(p=>p.ready).length;
 return `<section>
  <h2>Alle bauen ihr Haus</h2>
  <p class="lead" style="margin-bottom:0">Auf dem Handy: Falle wählen, Zimmer antippen. Pro Zimmer haben 3 Fallen Platz, im Wohnzimmer 4. Wer fertig ist, drückt «Fertig».</p>
  <div class="bgrid">${S.players.map(p=>`<div class="bcard ${p.ready?'done':''}"><h3>${dot(p.color)}${esc(p.name)}${p.bot?' 🤖':''}</h3>
   <p style="margin-top:8px">${p.nTraps} ${p.nTraps===1?'Falle':'Fallen'} · <span class="money">${p.money} T</span> übrig</p>
   <p class="${p.ready?'gain':'mut'}" style="margin-top:4px">${p.ready?'✓ fertig':p.online?'baut noch …':'offline'}</p></div>`).join('')}</div>
  <div class="row"><button type="button" class="go" data-act="heist" style="font-size:22px">Einbrecher losschicken!</button>
   <span class="mut">${ready} von ${S.players.length} fertig${ready<S.players.length?'. Wer nicht fertig ist, verteidigt mit dem, was schon steht.':''}</span></div>
 </section>`;
}
function vEnd(){
 const H=S.heist,rk=S.ranking,max=Math.max(1,...rk.map(x=>x.total));
 let best=null;H.results.forEach(r=>{if(r.best&&(!best||r.best.dmg>best.dmg))best={...r.best,name:r.name}});
 const caughtAll=H.results.filter(r=>r.caught.length===2).length;
 const routes=BURG.map(b=>`${b.n} kam ${ROUTES[H.routes[b.id]].n}.`).join(' ');
 return `<section class="result"><h1>${esc(rk[0].name)} gewinnt!</h1>
  <p>${caughtAll?`In ${caughtAll} von ${H.results.length} Häusern sassen am Ende beide Einbrecher heulend im Schnee.`:'In keinem Haus wurden beide Einbrecher geschnappt. Diese Bescherung vergisst niemand so schnell.'}</p></section>
 <div class="split">
  <section class="card rank"><h3 style="margin-bottom:10px">Schlusswertung</h3>
   <p class="small mut" style="margin-bottom:10px">Punkte = Quiz-Taler + Schaden im eigenen Haus + Wert der geretteten Sachen (max. ${G.LOOT_TOTAL})</p>
   ${rk.map((x,i)=>`<div class="sc"><span class="n">${i+1}</span>${dot(x.color)}<div><div><b>${esc(x.name)}</b> <span class="small mut">${x.earned} Quiz · ${x.dmg} Schaden · ${x.saved} gerettet</span></div><div class="track"><i style="width:${x.total/max*100}%;background:${x.color}"></i></div></div><span class="money">${x.total}</span></div>`).join('')}
  </section>
  <aside class="card">
   ${best?`<h3>Falle des Abends</h3><p style="margin:8px 0 16px">${esc(TRAP[best.type].n)} von <b>${esc(best.name)}</b> mit ${best.dmg} Schaden.</p>`:''}
   <h3>Die Wege der Einbrecher</h3><p style="margin:8px 0 18px">${routes}</p>
   <div class="row"><button type="button" class="go" data-act="retry">Nochmal bauen</button><button type="button" data-act="new">Neues Spiel</button></div>
   <p class="small mut" style="margin-top:10px">«Nochmal bauen» gibt allen ihre Quiz-Taler zurück, und die Einbrecher wählen neue Wege. «Neues Spiel» startet mit denselben Leuten ein neues Quiz.</p>
  </aside>
 </div>`;
}

// ---------- Einbruch-Show ----------
function sleep(ms){return new Promise(res=>setTimeout(res,SHOW&&(SHOW.skipAll||SHOW.skipHouse)?0:ms/(SHOW?SHOW.speed:1)))}
const fastNow=()=>SHOW.skipAll||SHOW.skipHouse;
function moveTok(id,x,y){const g=$('#tok-'+id);if(!g)return;g.classList.toggle('fast',fastNow());g.style.transform=`translate(${x}px,${y}px)`}
function pop(x,y,txt,col){
 if(fastNow())return;const fx=$('#fx');if(!fx)return;
 const t=document.createElementNS('http://www.w3.org/2000/svg','text');
 t.setAttribute('x',x);t.setAttribute('y',y);t.setAttribute('class','pop');t.setAttribute('fill',col);t.textContent=txt;
 fx.appendChild(t);setTimeout(()=>t.remove(),1200);
}
function logLine(html,big,col){
 const ul=$('#log');if(!ul)return;
 const li=document.createElement('li');if(big)li.className='big';
 li.innerHTML=(col?dot(col):'')+`<span>${html}</span>`;
 ul.prepend(li);
}
function hpUI(id,b){
 const t=$('#hpt-'+id),bar=$('#hpb-'+id);
 if(t)t.textContent=b.out?'gibt auf':b.won?'entkommen':`${Math.max(0,b.hp)} / ${b.max} Nerven`;
 if(bar)bar.style.width=Math.max(0,b.hp)/b.max*100+'%';
}
const ITEM=Object.fromEntries(Object.values(G.LOOT).flat().map(i=>[i.id,i]));
const ICON=HOUSE.ICON;
const D=ms=>fastNow()?0:ms/SHOW.speed;
function vHouse(r,i,n){
 return `<div class="hh">${dot(r.color)}<h2>Haus von ${esc(r.name)}</h2><span class="mut" style="margin-left:auto">Haus ${i+1} von ${n}</span></div>
 <div class="split heist">
  <section id="housewrap"></section>
  <aside class="card">
   ${BURG.map(b=>`<div class="hp"><div class="row" style="justify-content:space-between"><b>${b.full}</b><span id="hpt-${b.id}" class="money">–</span></div><div class="track"><i id="hpb-${b.id}" style="width:100%"></i></div><div id="sack-${b.id}" class="sack" aria-label="Sack von ${b.n}"></div></div>`).join('')}
   <div class="row" style="margin:6px 0 14px"><button type="button" id="speed" data-act="speed">${SHOW.speed===1?'Schneller':'Normal'}</button><button type="button" data-act="skiphouse">Haus überspringen</button><button type="button" class="ghost" data-act="skipall">Alles überspringen</button></div>
   <ul class="log" id="log" aria-live="polite"></ul>
  </aside>
 </div>`;
}
// Ansicht 3D (WebGL) oder 2D (SVG) mit gleicher Schnittstelle
function makeView(r){
 const wrap=$('#housewrap');
 const v3=window.HOUSE3D&&HOUSE3D.create(wrap,{traps:r.traps,color:r.color});
 if(v3)return{
  intro:()=>v3.intro(D(3400)),
  start:(id,side)=>v3.start(id,side),
  enter:(id,room)=>v3.enter(id,room,D(900)),
  hit:(id,e,cb)=>{if(!fastNow())SFX.trapStart(e.type,D(1800)/1800);return v3.hit(id,e.trap,e.dmg,D(1800),()=>{if(!fastNow())SFX.trapHit(e.type);cb()})},
  grab:(id,e)=>v3.grab(id,e.item,D(800)),
  out:(id)=>v3.out(id,D(900)),
  win:(id)=>v3.win(id,D(900)),
  lights:()=>v3.lights(D(1400)),
  jolt:(id,dmg)=>v3.jolt(id,dmg,D(700)),
  dog:(id)=>{if(!fastNow())SFX.play('bark',D(550)/1000);return v3.dog(id,D(2200))},
  door:(id)=>{if(!fastNow())SFX.play('slam',D(1600)*.43/1000);return v3.door(id,D(1600))},
  hesitate:(id)=>v3.hesitate(id,D(800)),
  dispose:()=>v3.dispose()
 };
 wrap.innerHTML=house({traps:r.traps.map(t=>({...t,uses:1})),color:r.color,tokens:true});
 const used={};r.traps.forEach(t=>used[t.id]=TRAP[t.type].u);
 const off=id=>id==='bruno'?-28:28,side=id=>id==='bruno'?-80:1080;
 const at={};
 const popAt=(id,txt,col)=>{const R=at[id]&&ROOMS[at[id]];if(R)pop(R.c[0]+off(id),R.c[1]-110,txt,col)};
 return{
  intro:async()=>{},
  start:(id,s)=>moveTok(id,s<0?-80:1080,496),
  async enter(id,room){const R=ROOMS[room];at[id]=room;moveTok(id,R.c[0]+off(id),R.c[1]);await sleep(900)},
  async hit(id,e,cb){const R=ROOMS[e.room];if(!fastNow())SFX.trapHit(e.type);cb();
   if(--used[e.trap]<=0){const p=document.querySelector(`[data-pill="${e.trap}"]`);if(p)p.setAttribute('opacity','.35')}
   const g=$('#tok-'+id+' .body');if(g&&!fastNow()){g.classList.remove('hit');void g.getBBox();g.classList.add('hit')}
   pop(R.c[0]+off(id),R.c[1]-110,'−'+e.dmg,r.color);await sleep(1000)},
  async grab(id,e){const l=document.querySelector(`[data-loot="${e.item}"]`);if(l)l.setAttribute('opacity','.25');await sleep(700)},
  async out(id){at[id]=null;moveTok(id,side(id),496);await sleep(900)},
  async win(id){at[id]=null;await sleep(500);moveTok(id,side(id),496);await sleep(500)},
  async lights(){const w=$('#housewrap');if(w&&!fastNow()){w.classList.remove('flash2d');void w.offsetWidth;w.classList.add('flash2d')}await sleep(1000)},
  async jolt(id,dmg){popAt(id,'−'+dmg,r.color);await sleep(700)},
  async dog(id){popAt(id,'🐕 WAU!','#ffd34d');if(!fastNow())SFX.play('bark');await sleep(1200)},
  async door(id){popAt(id,'🚪 RUMMS!','#ff9a9a');if(!fastNow())SFX.play('slam');await sleep(1000)},
  async hesitate(id){popAt(id,'?!','#ffd34d');await sleep(700)},
  dispose(){}
 };
}
function sackUI(id,sack){const el=$('#sack-'+id);if(el)el.textContent=sack.map(i=>ICON[i]).join(' ')}
// Live-Ereignisse: der Server rechnet erst, wenn der Fernseher den nächsten Schritt abholt.
// Joker vom Handy kommen zwischendurch als eigene Pakete an und werden der Reihe nach gezeigt.
let FEED=null;
function feedIn(m){
 if(!FEED||m.i!==FEED.i)return;
 if(m.from>FEED.nb){FEED.ask();return} // Lücke: nochmal ab dem fehlenden Paket holen
 const fresh=m.batches.slice(FEED.nb-m.from);
 if(!fresh.length){if(FEED.waiting)FEED.ask();return}
 for(const ev of fresh)FEED.queue.push(...ev);
 FEED.nb+=fresh.length;
 if(FEED.wake){const w=FEED.wake;FEED.wake=null;w()}
}
async function nextEvent(){
 for(let tries=0;;tries++){
  if(FEED.queue.length)return FEED.queue.shift();
  if(!SHOW||SHOW.stop)return null;
  FEED.waiting=true;FEED.ask();
  await new Promise(res=>{FEED.wake=res;FEED.to=setTimeout(res,4000)}); // ohne Antwort: nochmal fragen
  clearTimeout(FEED.to);FEED.wake=null;FEED.waiting=false;
 }
}
const JTXT={licht:'💡 {p} macht das Licht an!',hund:'🐕 {p} lässt den Hund bellen!',tuer:'🚪 {p} knallt die Tür zu!'};
function jokerBanner(e){
 const w=$('#housewrap');if(!w||fastNow())return;
 const el=document.createElement('div');el.className='jbanner';el.textContent=JTXT[e.kind].replace('{p}',e.by||'Jemand');
 w.appendChild(el);setTimeout(()=>el.remove(),2600);
}
async function playHeist(){
 const H=S.heist,houses=H.houses,n=houses.length;
 SHOW={speed:1,skipAll:false,skipHouse:false};
 const me=SHOW;
 for(let i=Math.max(0,H.cur);i<n&&!me.stop;i++){
  const r=houses[i];
  SHOW.skipHouse=false;
  FEED={i,nb:0,queue:[],wake:null,waiting:false,ask:()=>net.send({t:'step',i,from:FEED.nb})};
  net.send({t:'show',i});
  if(SHOW.skipAll)break;
  $('#app').innerHTML=`<div class="inter">${dot(r.color)}<h2>Haus ${i+1} von ${n}</h2><h1 style="margin-top:10px">${esc(r.name)}</h1><p class="lead" style="margin:14px auto">Mitternacht. Bruno und Ferdi schleichen mit leeren Säcken durch den Schnee …</p><p class="mut" style="margin-top:6px">${esc(r.name)}: Halte dein Handy bereit, du hast drei Joker!</p></div>`;
  await sleep(2200);
  $('#app').innerHTML=vHouse(r,i,n);
  const view=makeView(r);SHOW.view=view;
  const bs={};BURG.forEach(b=>{bs[b.id]={hp:H.hp[b.id],max:H.hp[b.id],out:false,won:false,sack:[]};
   const r0=ROOMS[ROUTES[H.routes[b.id]].r[0]];view.start(b.id,r0.c[0]<500?-1:1);hpUI(b.id,bs[b.id])});
  logLine(`Mitternacht im Haus von ${esc(r.name)}. Alles still …`,true);
  await view.intro();
  await sleep(600);
  let res=null;
  for(;;){
   if(SHOW.skipAll||me.stop)break;
   const e=await nextEvent();if(!e||me.stop)break;
   const b=BN[e.b],st=bs[e.b];
   if(e.k==='done'){res=e.result;break}
   if(e.k==='enter'){
    if(!fastNow())sfx.step();
    logLine(e.back?`${b.n} weicht zurück: ${ROOMS[e.room].n}.`:`${b.n} schleicht ${e.first?'in den':'weiter:'} ${ROOMS[e.room].n}.`);
    await view.enter(e.b,e.room);
   }else if(e.k==='hit'){
    const t=TRAP[e.type];st.hp=e.hp;
    logLine(`${esc(t.x.replace('{b}',b.n))} <b>−${e.dmg}</b>`,false,r.color);
    await view.hit(e.b,e,()=>hpUI(e.b,st));
   }else if(e.k==='grab'){
    st.sack.push(e.item);sackUI(e.b,st.sack);
    if(!fastNow())sfx.grab();
    logLine(`${b.n} stopft ${ICON[e.item]} ${esc(ITEM[e.item].n)} in seinen Sack.`);
    await view.grab(e.b,e);
   }else if(e.k==='out'){
    st.out=true;hpUI(e.b,st);if(!fastNow())sfx.ko();
    const saved=st.sack.map(id=>ICON[id]+' '+esc(ITEM[id].n)).join(', ');
    logLine(`${b.n} hat genug! Er lässt den Sack fallen und kriecht hinaus in den Schnee.${saved?` Gerettet: ${saved}.`:''}`,true);
    st.sack=[];sackUI(e.b,st.sack);
    await view.out(e.b);
   }else if(e.k==='win'){
    st.won=true;hpUI(e.b,st);
    if(!fastNow())sfx.escape();
    logLine(st.sack.length?`${b.n} verschwindet mit vollem Sack: ${st.sack.map(id=>ICON[id]).join(' ')}`:`${b.n} verschwindet – mit leerem Sack.`,true);
    await view.win(e.b);
   }else if(e.k==='joker'){
    if(!fastNow())SFX.play('joker');
    jokerBanner(e);
    logLine(`<b>Joker!</b> ${esc(JTXT[e.kind].replace('{p}',e.by||'Jemand'))}`,true,r.color);
    if(e.kind==='licht'){if(!fastNow())SFX.play('lightswitch');await view.lights()}
    else if(e.kind==='hund'){logLine(`Der Hund bellt ${b.n} an. Beim nächsten Schritt weicht er zurück.`);await view.dog(e.b)}
    else if(e.kind==='tuer')await view.door(e.b);
   }else if(e.k==='scare'||e.k==='door'){
    st.hp=e.hp;hpUI(e.b,st);
    if(!fastNow())SFX.play(e.k==='scare'?'gasp':'thud');
    logLine(e.k==='scare'?`${b.n} erschrickt fürchterlich. <b>−${e.dmg}</b>`:`Die Tür knallt ${b.n} an den Kopf. <b>−${e.dmg}</b>`,false,r.color);
    await view.jolt(e.b,e.dmg);
   }else if(e.k==='retreat'){
    logLine(`${b.n} hat Angst vor dem Hund und weicht zurück …`);
   }else if(e.k==='hesitate'){
    logLine(`${b.n} traut sich wegen des Hundes nicht hinein und wartet draussen.`);
    await view.hesitate(e.b);
   }
  }
  if(me.stop){view.dispose();return}
  if(res){
   const c=res.caught.length;
   if(c===2&&!SHOW.skipAll)sfx.win();
   logLine(`${c===2?'Beide gefangen!':c===1?'Einer gefangen.':'Beide entkommen.'} ${res.dmg} Schaden, ${res.saved} von ${G.LOOT_TOTAL} gerettet. (${esc(r.name)})`,true,r.color);
  }
  SHOW.skipHouse=false;
  if(!SHOW.skipAll)await sleep(2800);
  view.dispose();SHOW.view=null;
 }
 FEED=null;
 if(me.stop)return;
 SHOW.done=true;
 net.send({t:'finish'});
}

// ---------- Rendern ----------
function render(){
 if(!S)return;
 const ph=S.phase;
 if(ph!=='question')clearInterval(cdTimer);
 if(ph!=='heist'){if(SHOW){SHOW.stop=true;if(SHOW.view)SHOW.view.dispose()}SHOW=null;FEED=null}
 if(ph==='heist'){
  if(!SHOW){rendered='heist';playHeist()}
  return;
 }
 if(ph==='lobby'&&rendered==='lobby'){patchLobby();return}
 const v={lobby:vLobby,question:vQuestion,reveal:vReveal,pause:vPause,build:vBuild,end:vEnd}[ph];
 $('#app').innerHTML=v();
 if(rendered!==ph)window.scrollTo(0,0);
 rendered=ph;
 if(ph==='lobby')patchLobby();
 if(ph==='question')startCountdown();
}
function startCountdown(){
 clearInterval(cdTimer);
 let lastSec=null;
 const upd=()=>{
  if(!S||!S.q||S.phase!=='question')return clearInterval(cdTimer);
  const left=Math.max(0,S.q.deadline-net.now()),sec=Math.ceil(left/1000);
  const bar=$('#cdbar'),txt=$('#cdtxt');
  if(bar)bar.style.width=left/(S.q.qtime*1000)*100+'%';
  if(txt)txt.textContent=sec;
  if(sec!==lastSec&&sec<=5&&sec>0)sfx.tick();
  lastSec=sec;
 };
 upd();cdTimer=setInterval(upd,200);
}

// ---------- Eingaben ----------
let customTimer=null;
function sendSettings(){net.send({t:'settings',nq:+$('#nq').value,qtime:+$('#qtime').value,custom:$('#custom').value})}
document.addEventListener('change',e=>{if(['nq','qtime'].includes(e.target.id))sendSettings()});
document.addEventListener('input',e=>{if(e.target.id==='custom'){clearTimeout(customTimer);customTimer=setTimeout(sendSettings,400)}});
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-act]');if(!el)return;
 const a=el.dataset.act;
 if(a==='start'){clearTimeout(customTimer);sendSettings();net.send({t:'start'})}
 else if(a==='kick')net.send({t:'kick',pid:+el.dataset.pid});
 else if(a==='testbots')net.send({t:'testbots',n:3});
 else if(a==='skipquiz')net.send({t:'skipquiz'});
 else if(a==='speed'&&SHOW){SHOW.speed=SHOW.speed===1?3:1;el.textContent=SHOW.speed===1?'Schneller':'Normal'}
 else if(a==='skiphouse'&&SHOW)SHOW.skipHouse=true;
 else if(a==='skipall'&&SHOW){SHOW.skipAll=true;SHOW.skipHouse=true}
 else if(['reveal','next','endquiz','build','heist','retry','new'].includes(a))net.send({t:a});
});
$('#mute').addEventListener('click',e=>{const v=!SFX.isOn();SFX.setOn(v);e.currentTarget.textContent=v?'Ton aus':'Ton an';if(v)SFX.play('join')});
$('#reset').addEventListener('click',()=>{
 if(!confirm('Neuen Raum eröffnen? Alle müssen dann neu beitreten.'))return;
 try{localStorage.removeItem(KEY)}catch(e){}
 location.reload();
});
})();
