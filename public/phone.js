// Handy: beitreten, Fragen beantworten, eigenes Haus mit Fallen bauen.
(function(){
const $=s=>document.querySelector(s);
const {ROOMS,TRAPS,TRAP,WHERE,BURG,SLOT_LABEL,SLOT_COLOR,okIn,LOOT,LOOT_TOTAL,JOKERS}=G;
const {house,ICON}=HOUSE;
const ITEM=Object.fromEntries(Object.values(LOOT).flat().map(i=>[i.id,i]));
const KEY='bescherung-player';

let me={};try{me=JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){}
const urlCode=new URLSearchParams(location.search).get('r');
if(urlCode&&urlCode.toUpperCase()!==me.code){me={name:me.name}} // neuer Raum per QR-Code
let S=null,joined=false,sel=null,cdTimer=null,lastPhase='',lastQ=-1,joinShown=false,lastHtml='',myTurn=false,pressed={};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(me))}catch(e){}};

const net=NET(onMsg,()=>{if(me.token&&me.code)net.send({t:'join',code:me.code,token:me.token});else showJoin()},on=>{
 const el=$('#net');el.textContent=on?'':'Verbindung weg …';el.className='status'+(on?'':' off');
});

function onMsg(m){
 if(m.t==='joined'){joined=true;me.code=m.code;me.token=m.token;save();keepAwake()}
 else if(m.t==='error'){
  if(!joined&&me.token){me.token=null;save();showJoin(m.msg);return} // alter Raum existiert nicht mehr
  if(!joined)showJoin(m.msg);
  else if(S&&S.phase==='heist'){pressed={};lastHtml='';render();flash(m.msg)}
  else flash(m.msg);
 }
 else if(m.t==='kicked'){joined=false;me.token=null;save();S=null;showJoin('Du wurdest aus dem Raum entfernt.')}
 else if(m.t==='state'&&joined){S=m;if(!S.me){joined=false;showJoin();return}render()}
}

// Bildschirm wach halten (wo der Browser es kann)
let lock=null;
async function keepAwake(){try{if('wakeLock' in navigator&&!lock){lock=await navigator.wakeLock.request('screen');lock.addEventListener('release',()=>lock=null)}}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&joined)keepAwake()});

// ---------- Beitreten ----------
function showJoin(err){
 if(!joinShown){
  joinShown=true;lastPhase='';lastHtml='';
  $('#app').innerHTML=`<div class="center" style="padding-top:4vh">
   <h1>Die grosse<br>Bescherung</h1>
   <p class="mut big" style="margin:12px 0 24px">Weihnachts-Quiz und Fallenbau. Der Raumcode steht auf dem Fernseher.</p></div>
   <form id="joinform" class="card" autocomplete="off">
    <label class="field">Raumcode<input id="code" class="codein" maxlength="4" inputmode="text" autocapitalize="characters" value="${esc((urlCode||me.code||'').toUpperCase())}"></label>
    <label class="field">Dein Name<input id="name" maxlength="18" value="${esc(me.name||'')}" autocomplete="given-name"></label>
    <div id="err"></div>
    <button class="go" type="submit" style="width:100%;font-size:20px">Mitspielen</button>
   </form>`;
 }
 const e=$('#err');if(e)e.innerHTML=err?`<p class="err">${esc(err)}</p>`:'';
}
document.addEventListener('submit',e=>{
 if(e.target.id!=='joinform')return;
 e.preventDefault();
 const code=$('#code').value.trim().toUpperCase(),name=$('#name').value.trim();
 if(code.length!==4)return showJoin('Der Raumcode hat 4 Buchstaben.');
 if(!name)return showJoin('Bitte gib deinen Namen ein.');
 me.name=name;save();
 net.send({t:'join',code,name});
});

function flash(msg){const el=$('#flash');if(el){el.innerHTML=`<p class="err">${esc(msg)}</p>`;setTimeout(()=>{if(el)el.innerHTML=''},2500)}}

// ---------- Bildschirme ----------
const dot=c=>`<i class="dot" style="background:${c}"></i>`;
function vLobby(){
 return `<div class="center"><i class="dot" style="width:56px;height:56px;background:${S.me.color}"></i>
  <h2>Hallo ${esc(S.me.name)}!</h2>
  <p class="mut big">Du bist drin. Schau auf den Fernseher, gleich geht es los.</p>
  <p class="mut" style="margin-top:24px">${S.players.length} ${S.players.length===1?'Person':'Personen'} im Raum: ${S.players.map(p=>esc(p.name)).join(', ')}</p></div>`;
}
function vQuestion(){
 const q=S.q;
 if(S.me.answer!=null){
  const i=S.me.answer;
  return `<div class="center"><p class="mut">Frage ${q.i+1} von ${q.n}</p>
   <div class="chosen s${i}" style="background:${SLOT_COLOR[i]}">${SLOT_LABEL[i]}</div>
   <h2>Antwort ist drin!</h2><p class="mut big">${esc(q.a[i])}</p>
   <p class="mut" style="margin-top:20px">${S.players.filter(p=>p.answered).length} von ${S.players.length} haben geantwortet.</p></div>`;
 }
 return `<p class="mut small">Frage ${q.i+1} von ${q.n}${q.h?' · <b style="color:var(--gold)">Schwer, 20 Taler</b>':''}</p>
  ${q.z?`<p class="qquote">${esc(q.z)}</p>`:''}
  <p class="qtext">${esc(q.q)}</p>
  <div class="cdm"><i id="cdbar" style="width:100%"></i></div>
  <div class="answers">${q.a.map((a,i)=>`<button type="button" class="ans s${i}" style="background:${SLOT_COLOR[i]}" data-act="answer" data-i="${i}"><span class="l">${SLOT_LABEL[i]}</span><span>${esc(a)}</span></button>`).join('')}</div>`;
}
function vReveal(){
 const q=S.q,mine=S.me.answer,ok=mine!=null&&mine===q.correct;
 return `<div class="center">
  <p class="verdict ${ok?'ok':''}" style="font-family:'Lilita One',sans-serif">${ok?'Richtig!':mine==null?'Zu spät!':'Leider falsch'}</p>
  ${ok?`<h2 class="money">+${S.me.gain} Taler</h2>${S.me.gain>q.value?`<p class="mut">davon ${S.me.gain-q.value} Tempobonus</p>`:''}`
   :`<p class="big" style="margin-top:10px">Richtig war <b style="color:${SLOT_COLOR[q.correct]}">${SLOT_LABEL[q.correct]}</b>: ${esc(q.a[q.correct])}</p>`}
  <p class="mut big" style="margin-top:24px">Du hast jetzt <span class="money">${S.me.money} Taler</span> · Platz ${rankOf()} von ${S.players.length}</p></div>`;
}
function rankOf(){return S.players.filter(p=>p.money>S.me.money).length+1}
function vPause(){
 return `<div class="center"><h2>Quiz vorbei!</h2>
  <p class="big">Du hast <span class="money">${S.me.money} Taler</span> gesammelt (Platz ${rankOf()} von ${S.players.length}).</p>
  <p class="mut big" style="margin-top:18px">Gleich baust du damit dein eigenes Haus voller Fallen. Bruno und Ferdi brechen in jedes Haus ein, auf den gleichen Wegen, und stopfen alles in ihre Säcke, was sie finden.</p></div>`;
}
function vBuild(){
 const m=S.me,t=sel&&TRAP[sel];
 const count={};m.traps.forEach(x=>count[x.room]=(count[x.room]||0)+1);
 const full=new Set(Object.keys(ROOMS).filter(r=>(count[r]||0)>=ROOMS[r].cap));
 const hl=new Set(t&&m.money>=t.p?Object.keys(ROOMS).filter(r=>okIn(t,r)&&!full.has(r)):[]);
 return `<div class="sticky"><span class="money">${m.money} Taler</span>
   <button type="button" class="ready ${m.ready?'on':'go'}" data-act="ready">${m.ready?'✓ Fertig':'Fertig'}</button></div>
  <div id="flash"></div>
  ${house({hl,full,traps:m.traps,color:m.color})}
  <section id="place" class="card" style="margin-top:12px">
   ${t?`<p><b>${esc(t.n)}</b> (${t.p} T) gewählt. ${hl.size?'Wohin damit? Zimmer antippen:':m.money<t.p?'Dafür reicht dein Geld nicht mehr.':'Kein passendes Zimmer frei.'}</p>
    <div class="rooms">${Object.entries(ROOMS).filter(([id])=>okIn(t,id)).map(([id,r])=>`<button type="button" data-act="place" data-room="${id}" class="${hl.has(id)?'yes':''}" ${hl.has(id)?'':'disabled'}>${esc(r.n)} <span style="opacity:.7">${count[id]||0}/${r.cap}</span></button>`).join('')}</div>`
   :`<p>Wähle unten eine Falle und stelle sie in ein Zimmer. Pro Zimmer 3 Fallen, im Wohnzimmer 4. Alle Wege enden im Wohnzimmer.</p>`}
  </section>
  <section><h3 class="sec">Fallen-Katalog</h3>
   <div class="cat">${TRAPS.map(x=>`<button type="button" class="trap ${sel===x.id?'sel':''}" data-act="pick" data-t="${x.id}" ${m.money<x.p?'disabled':''}><b>${esc(x.n)}</b><span class="p">${x.p} Taler</span><span class="w">Schaden ${x.d[0]}–${x.d[1]}${x.u>1?' · 2× nutzbar':''}${x.k?' · Kombo':''}</span><span class="w">${x.w.map(w=>WHERE[w]).join(', ')}</span></button>`).join('')}</div>
   <p class="small mut" style="margin-top:8px">«2× nutzbar»: trifft beide Einbrecher. «Kombo» (Kleister): alle weiteren Fallen im selben Zimmer machen 50 % mehr Schaden.</p>
  </section>
  <section><h3 class="sec">Dein Haus (${m.traps.length} ${m.traps.length===1?'Falle':'Fallen'})</h3>
   ${m.traps.length?`<ul class="mine">${m.traps.map(x=>`<li>${dot(m.color)}<span><b>${esc(TRAP[x.type].n)}</b><br><span class="small mut">${esc(ROOMS[x.room].n)}</span></span><button type="button" class="ghost" data-act="sell" data-id="${x.id}">Weg (+${TRAP[x.type].p})</button></li>`).join('')}</ul>`:'<p class="mut">Noch leer.</p>'}
  </section>
  <section><h3 class="sec">Deine Wertsachen (${LOOT_TOTAL} Punkte)</h3>
   <p class="small mut" style="margin-bottom:8px">Wer ein Zimmer übersteht, steckt etwas in den Sack, im Wohnzimmer gleich zwei Dinge. Was weggetragen wird, kostet dich Punkte. Wird ein Einbrecher gefangen, lässt er den Sack fallen, und alles ist gerettet.</p>
   <ul class="mine">${Object.entries(LOOT).map(([r,l])=>`<li><span><b>${esc(ROOMS[r].n)}</b><br><span class="small mut">${l.map(i=>`${ICON[i.id]} ${esc(i.n)} (${i.v})`).join(', ')}</span></span></li>`).join('')}</ul>
  </section>
  <section><h3 class="sec">Deine Joker beim Einbruch</h3>
   <p class="small mut" style="margin-bottom:8px">Wenn dein Haus am Fernseher läuft, erscheinen hier drei Knöpfe. Jeder geht einmal, der richtige Moment zählt.</p>
   <ul class="mine">${Object.values(JOKERS).map(x=>`<li><span><b>${x.icon} ${esc(x.n)}</b><br><span class="small mut">${esc(x.info)}</span></span></li>`).join('')}</ul>
  </section>
  <section><h3 class="sec">Die Einbrecher</h3>${BURG.map(b=>`<div class="burg" style="margin-bottom:8px"><h3>${b.full}</h3><p>${b.info}</p></div>`).join('')}</section>`;
}
function vHeist(){
 const h=S.heist,idx=S.me.houseIdx,r=S.me.result,j=S.me.jokers;
 if(r)return vResult(r,'Dein Haus ist durch!');
 if(idx===h.cur&&j){
  const any=Object.keys(JOKERS).some(k=>j[k]&&!pressed[k]);
  return `<div class="center" style="padding-top:4px"><h1>Jetzt bei dir!</h1>
   <p class="mut" style="margin:8px 0 14px">${j.live?(any?'Drück einen Joker, wenn es passt. Jeder geht nur einmal.':'Alle Joker verbraucht. Daumen drücken!'):'Gleich geht es los … Schau auf den Fernseher!'}</p></div>
   <div id="flash"></div><div class="jokers">${Object.entries(JOKERS).map(([k,x])=>{const used=!j[k]||pressed[k];
    return `<button type="button" class="joker ${used?'used':''}" data-joker="${k}" ${used||!j.live?'disabled':''}><span class="ji">${x.icon}</span><span><b>${esc(x.n)}</b><span class="jw">${used?'eingesetzt':esc(x.info)}</span></span></button>`}).join('')}</div>`;
 }
 return `<div class="center"><h2>Der Einbruch läuft</h2><p class="mut big">Schau auf den Fernseher!</p>
  <p class="big" style="margin-top:20px">Dein Haus kommt als Nummer ${idx+1} von ${h.order.length} dran${idx-h.cur===1?', also als nächstes':''}.</p>
  <p class="mut" style="margin-top:14px">Dann hast du drei Joker auf dem Handy: ${Object.values(JOKERS).map(x=>x.icon+' '+esc(x.n)).join(', ')}.</p></div>`;
}
function vResult(r,title){
 const c=r.caught.length;
 return `<div class="center"><h2>${title}</h2>
  <p class="verdict ${c===2?'ok':''}" style="font-family:'Lilita One',sans-serif;margin:10px 0">${c===2?'Beide gefangen!':c===1?'Einer gefangen':'Beide entkommen'}</p>
  <p class="big">${r.dmg} Schaden · ${r.saved} von ${LOOT_TOTAL} gerettet</p>
  ${r.stolen.length?`<p class="mut" style="margin-top:8px">Weg sind: ${r.stolen.map(id=>ICON[id]+' '+esc(ITEM[id].n)).join(', ')}</p>`:'<p class="mut" style="margin-top:8px">Nichts wurde gestohlen!</p>'}
  ${r.best?`<p class="mut" style="margin-top:8px">Beste Falle: ${esc(TRAP[r.best.type].n)} (${r.best.dmg})</p>`:''}</div>`;
}
function vEnd(){
 const rk=S.ranking,pos=rk.findIndex(x=>x.id===S.me.id),x=rk[pos];
 return `<div class="center"><p class="mut big">Du bist auf</p><h1>Platz ${pos+1}</h1>
  <h2 class="money" style="margin-top:8px">${x.total} Punkte</h2>
  <p class="mut" style="margin-top:8px">${x.earned} Quiz · ${x.dmg} Schaden · ${x.saved} gerettet</p>
  ${pos===0?'<p class="big" style="margin-top:18px">Du hast die grosse Bescherung gewonnen!</p>':`<p class="mut" style="margin-top:18px">Gewonnen hat ${esc(rk[0].name)} mit ${rk[0].total} Punkten.</p>`}</div>`;
}

function render(){
 if(!S||!S.me)return;
 joinShown=false;
 const ph=S.phase;
 if(ph!=='build')sel=null;
 if(ph==='question'&&(lastPhase!=='question'||S.q.i!==lastQ)){try{navigator.vibrate&&navigator.vibrate(60)}catch(e){}}
 // eigenes Haus beginnt: vibrieren, Joker-Sperren zurücksetzen
 const turn=ph==='heist'&&!!S.me.jokers;
 if(turn&&!myTurn){pressed={};try{navigator.vibrate&&navigator.vibrate([120,80,120])}catch(e){}}
 myTurn=turn;
 const v={lobby:vLobby,question:vQuestion,reveal:vReveal,pause:vPause,build:vBuild,heist:vHeist,end:vEnd}[ph];
 const html=`<p class="me">${dot(S.me.color)}${esc(S.me.name)}<span class="mut" style="margin-left:auto;font-weight:700">Raum ${esc(S.code)}</span></p>`+v();
 // gleiches Bild nicht neu aufbauen (sonst gehen Fingertipps während des Einbruchs verloren)
 if(html===lastHtml&&ph===lastPhase)return;
 lastHtml=html;
 $('#app').innerHTML=html;
 if(ph!==lastPhase)window.scrollTo(0,0);
 lastPhase=ph;lastQ=S.q?S.q.i:-1;
 clearInterval(cdTimer);
 if(ph==='question'&&S.me.answer==null){
  const upd=()=>{const b=$('#cdbar');if(!b||!S.q)return;b.style.width=Math.max(0,S.q.deadline-net.now())/(S.q.qtime*1000)*100+'%'};
  upd();cdTimer=setInterval(upd,200);
 }
}

// ---------- Eingaben ----------
function place(room){if(sel)net.send({t:'buy',type:sel,room})}
// Joker reagieren schon beim Antippen (pointerdown), damit nichts verloren geht, wenn das Bild gerade wechselt
document.addEventListener('pointerdown',e=>{
 const b=e.target.closest('[data-joker]');if(!b||b.disabled||!S||S.phase!=='heist')return;
 const k=b.dataset.joker;if(pressed[k])return;
 pressed[k]=true;net.send({t:'joker',kind:k});
 try{navigator.vibrate&&navigator.vibrate(80)}catch(e){}
 render();
});
document.addEventListener('click',e=>{
 const r=e.target.closest('.room.ok');
 if(r&&S&&S.phase==='build'){place(r.dataset.room);return}
 const el=e.target.closest('[data-act]');if(!el||!S)return;
 const a=el.dataset.act;
 if(a==='answer'){net.send({t:'answer',i:+el.dataset.i});S.me.answer=+el.dataset.i;render()}
 else if(a==='pick'){sel=sel===el.dataset.t?null:el.dataset.t;render();if(sel)$('#place').scrollIntoView({behavior:'smooth',block:'center'})}
 else if(a==='place')place(el.dataset.room);
 else if(a==='sell')net.send({t:'sell',id:+el.dataset.id});
 else if(a==='ready')net.send({t:'ready',v:!S.me.ready});
});
document.addEventListener('keydown',e=>{
 const r=e.target.closest&&e.target.closest('.room.ok');
 if(r&&(e.key==='Enter'||e.key===' ')){e.preventDefault();place(r.dataset.room)}
});
})();
