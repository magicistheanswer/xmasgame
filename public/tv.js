// Fernseher (Host): zeigt Lobby, Fragen, Auflösung und die Einbruch-Show. Steuert die Phasen.
(function(){
const $=s=>document.querySelector(s);
const {ROOMS,ROUTES,TRAP,BURG,SLOT_LABEL,SLOT_COLOR}=G;
const {house,burglarSVG}=HOUSE;
const BN=Object.fromEntries(BURG.map(b=>[b.id,b]));
const KEY='bescherung-host';

let S=null,rendered='',joinUrl='',cdTimer=null,SHOW=null;
let host={};try{host=JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){}

// ---------- Ton ----------
let actx=null,soundOn=false;
function tone(f,d=.15,type='square',v=.06,slide=0){
 if(!soundOn)return;
 try{
  actx=actx||new (window.AudioContext||window.webkitAudioContext)();
  const o=actx.createOscillator(),g=actx.createGain(),t=actx.currentTime;
  o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(slide,t+d);
  g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.connect(g).connect(actx.destination);o.start(t);o.stop(t+d+.02);
 }catch(e){}
}
const sfx={
 ok:()=>{tone(660,.12,'triangle',.08);setTimeout(()=>tone(990,.2,'triangle',.08),110)},
 tick:()=>tone(1200,.04,'square',.03),
 bonk:()=>tone(220,.22,'square',.07,70),
 step:()=>tone(140,.06,'triangle',.04),
 ko:()=>{[523,392,330,262].forEach((f,i)=>setTimeout(()=>tone(f,.18,'triangle',.07),i*140))},
 win:()=>{[523,659,784,1047].forEach((f,i)=>setTimeout(()=>tone(f,.2,'triangle',.08),i*130))},
 join:()=>tone(880,.08,'triangle',.06)
};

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
  render();
 }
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
  </div>
 </section>`;
}
function patchLobby(){
 $('#plist').innerHTML=S.players.length?S.players.map(p=>`<div class="pchip ${p.online?'':'off'}">${dot(p.color)}<span>${esc(p.name)}</span><button type="button" data-act="kick" data-pid="${p.id}" aria-label="${esc(p.name)} entfernen">✕</button></div>`).join('')
  :'<p class="mut">Noch niemand da. Scannt den QR-Code!</p>';
 $('#pcount').textContent=S.players.length?`(${S.players.length})`:'';
 $('#startbtn').disabled=!S.players.length;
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
  <div class="row" style="margin-top:14px"><button type="button" data-act="reveal">Jetzt auflösen</button><button type="button" class="ghost" data-act="endquiz">Quiz hier beenden</button></div>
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
   <p class="lead">${top?esc(top.name)+' kennt die Filme am besten. ':''}Jetzt wird es ernst: Heute Nacht brechen zwei Einbrecher in <b>jedes</b> eurer Häuser ein, und zwar überall auf den gleichen Wegen. Mit euren Talern kauft ihr Fallen und stellt sie auf dem Handy in euer eigenes Haus.</p>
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
  <div class="bgrid">${S.players.map(p=>`<div class="bcard ${p.ready?'done':''}"><h3>${dot(p.color)}${esc(p.name)}</h3>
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
   <p class="small mut" style="margin-bottom:10px">Punkte = Quiz-Taler + Schaden im eigenen Haus + Bonus (beide gefangen 40, einer 15)</p>
   ${rk.map((x,i)=>`<div class="sc"><span class="n">${i+1}</span>${dot(x.color)}<div><div><b>${esc(x.name)}</b> <span class="small mut">${x.earned} Quiz · ${x.dmg} Schaden · ${x.bonus} Bonus</span></div><div class="track"><i style="width:${x.total/max*100}%;background:${x.color}"></i></div></div><span class="money">${x.total}</span></div>`).join('')}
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
function vHouse(r,i,n){
 return `<div class="hh">${dot(r.color)}<h2>Haus von ${esc(r.name)}</h2><span class="mut" style="margin-left:auto">Haus ${i+1} von ${n}</span></div>
 <div class="split">
  <section id="housewrap">${house({traps:r.traps.map(t=>({...t,uses:1})),color:r.color,tokens:true})}</section>
  <aside class="card">
   ${BURG.map(b=>`<div class="hp"><div class="row" style="justify-content:space-between"><b>${b.full}</b><span id="hpt-${b.id}" class="money">–</span></div><div class="track"><i id="hpb-${b.id}" style="width:100%"></i></div></div>`).join('')}
   <div class="row" style="margin:6px 0 14px"><button type="button" id="speed" data-act="speed">${SHOW.speed===1?'Schneller':'Normal'}</button><button type="button" data-act="skiphouse">Haus überspringen</button><button type="button" class="ghost" data-act="skipall">Alles überspringen</button></div>
   <ul class="log" id="log" aria-live="polite"></ul>
  </aside>
 </div>`;
}
async function playHeist(){
 const H=S.heist,results=H.results,n=results.length;
 SHOW={speed:1,skipAll:false,skipHouse:false};
 for(let i=Math.max(0,H.cur);i<n;i++){
  const r=results[i];
  SHOW.skipHouse=false;
  net.send({t:'show',i});
  if(!SHOW.skipAll){
   $('#app').innerHTML=`<div class="inter">${dot(r.color)}<h2>Haus ${i+1} von ${n}</h2><h1 style="margin-top:10px">${esc(r.name)}</h1><p class="lead" style="margin:14px auto">Mitternacht. Bruno und Ferdi schleichen durch den Schnee …</p></div>`;
   await sleep(2200);
  }
  $('#app').innerHTML=vHouse(r,i,n);
  const bs={};BURG.forEach(b=>{bs[b.id]={hp:H.hp[b.id],max:H.hp[b.id],out:false,won:false};
   const r0=ROOMS[ROUTES[H.routes[b.id]].r[0]];moveTok(b.id,r0.c[0]<500?-80:1080,496);hpUI(b.id,bs[b.id])});
  logLine(`Mitternacht im Haus von ${esc(r.name)}. Alles still …`,true);
  await sleep(1000);
  const pill=id=>document.querySelector(`[data-pill="${id}"]`);
  const used={};r.traps.forEach(t=>used[t.id]=TRAP[t.type].u);
  for(const e of r.events){
   const b=BN[e.b],st=bs[e.b],off=e.b==='bruno'?-28:28;
   if(e.k==='enter'){
    const room=ROOMS[e.room];moveTok(e.b,room.c[0]+off,room.c[1]);if(!fastNow())sfx.step();
    logLine(`${b.n} schleicht ${e.first?'in den':'weiter:'} ${room.n}.`);
    await sleep(900);
   }else if(e.k==='hit'){
    const room=ROOMS[e.room],t=TRAP[e.type];st.hp=e.hp;
    if(--used[e.trap]<=0){const p=pill(e.trap);if(p)p.setAttribute('opacity','.35')}
    const g=$('#tok-'+e.b+' .body');if(g&&!fastNow()){g.classList.remove('hit');void g.getBBox();g.classList.add('hit')}
    pop(room.c[0]+off,room.c[1]-110,'−'+e.dmg,r.color);if(!fastNow())sfx.bonk();
    logLine(`${esc(t.x.replace('{b}',b.n))} <b>−${e.dmg}</b>`,false,r.color);
    hpUI(e.b,st);
    await sleep(1000);
   }else if(e.k==='out'){
    st.out=true;hpUI(e.b,st);if(!fastNow())sfx.ko();
    logLine(`${b.n} hat genug! Heulend kriecht er hinaus in den Schnee.`,true);
    moveTok(e.b,e.b==='bruno'?-80:1080,496);
    await sleep(900);
   }else if(e.k==='win'){
    st.won=true;hpUI(e.b,st);
    logLine(`${b.n} schnappt sich einen Sack voller Geschenke und verschwindet!`,true);
    await sleep(900);
    moveTok(e.b,e.b==='bruno'?-80:1080,496);
   }
  }
  const c=r.caught.length;
  if(c===2&&!SHOW.skipAll)sfx.win();
  logLine(`${c===2?'Beide gefangen!':c===1?'Einer gefangen.':'Beide entkommen.'} ${r.dmg} Schaden${r.bonus?` + ${r.bonus} Bonus`:''} für ${esc(r.name)}.`,true,r.color);
  SHOW.skipHouse=false;
  if(!SHOW.skipAll)await sleep(2600);
 }
 SHOW.done=true;
 net.send({t:'finish'});
}

// ---------- Rendern ----------
function render(){
 if(!S)return;
 const ph=S.phase;
 if(ph!=='question')clearInterval(cdTimer);
 if(ph!=='heist')SHOW=null;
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
 else if(a==='speed'&&SHOW){SHOW.speed=SHOW.speed===1?3:1;el.textContent=SHOW.speed===1?'Schneller':'Normal'}
 else if(a==='skiphouse'&&SHOW)SHOW.skipHouse=true;
 else if(a==='skipall'&&SHOW){SHOW.skipAll=true;SHOW.skipHouse=true}
 else if(['reveal','next','endquiz','build','heist','retry','new'].includes(a))net.send({t:a});
});
$('#mute').addEventListener('click',e=>{soundOn=!soundOn;e.currentTarget.textContent=soundOn?'Ton aus':'Ton an';if(soundOn)sfx.ok()});
$('#reset').addEventListener('click',()=>{
 if(!confirm('Neuen Raum eröffnen? Alle müssen dann neu beitreten.'))return;
 try{localStorage.removeItem(KEY)}catch(e){}
 location.reload();
});
})();
