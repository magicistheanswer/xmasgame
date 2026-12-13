// Einbruch-Simulation, läuft auf dem Server.
// HouseSim rechnet Schritt für Schritt (ein Einbrecher, ein Zimmer), damit Joker live eingreifen können.
// Ereignisse: enter (back: zurückgewichen), hit, grab, out (Sack fällt, Beute gerettet), win (mit Beute entkommen),
// joker (kind, b), scare (Licht), door (Tür), retreat (Hund), hesitate (Hund, aber kein Zimmer zum Zurückweichen), done.
(function(root,f){if(typeof module==='object'&&module.exports)module.exports=f(require('./data.js'));else root.SIM=f(root.G)})(this,function(G){

function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function shuffleWith(r,a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function pickRoute(w,r=Math.random){let x=r()*Object.values(w).reduce((a,b)=>a+b,0);for(const [k,v] of Object.entries(w)){if((x-=v)<0)return k}return 'A'}

const JOKERS=G.JOKERS;

class HouseSim{
 // traps: [{id,type,room}] · routes: {bruno:'A',ferdi:'B'} · hp: {bruno:60,ferdi:45}
 constructor(traps,routes,hp,seed){
  this.r=rng(seed);
  this.T=traps.map(t=>({...t,uses:G.TRAP[t.type].u,dmg:0}));
  this.bs=G.BURG.map(b=>({id:b.id,n:b.n,path:G.ROUTES[routes[b.id]].r,pos:-1,hp:hp[b.id],out:false,won:false,sack:[],retreat:false}));
  this.left={};for(const [r,l] of Object.entries(G.LOOT))this.left[r]=l.slice();
  this.queue=[];this.rounds=0;this.done=false;this.jdmg=0;this.steps=0;
 }
 active(){return this.bs.filter(b=>!b.out&&!b.won)}
 // Wer ist als nächstes dran? (pro Runde zufällige Reihenfolge)
 peek(){
  for(;;){
   if(!this.active().length)return null;
   if(!this.queue.length){if(this.rounds++>=24)return null;this.queue=shuffleWith(this.r,this.active()).map(b=>b.id)}
   const b=this.bs.find(x=>x.id===this.queue[0]);
   if(b.out||b.won){this.queue.shift();continue}
   return b;
  }
 }
 hurt(b,dmg,ev,k){
  b.hp-=dmg;this.jdmg+=dmg;ev.push({k,b:b.id,dmg,hp:b.hp});
  if(b.hp<=0){b.out=true;ev.push({k:'out',b:b.id,dropped:b.sack.map(i=>i.id)})}
 }
 enterRoom(b,ev,back){
  const rid=b.path[b.pos];
  ev.push({k:'enter',b:b.id,room:rid,first:b.pos===0&&!back,back:!!back});
  let mult=1;
  for(const tr of this.T.filter(t=>t.room===rid&&t.uses>0)){
   const t=G.TRAP[tr.type];tr.uses--;
   const lo=t.d[0],hi=t.d[1];
   const dmg=Math.round((lo+Math.floor(this.r()*(hi-lo+1)))*mult);
   if(t.k)mult=1.5;
   b.hp-=dmg;tr.dmg+=dmg;
   ev.push({k:'hit',b:b.id,room:rid,trap:tr.id,type:tr.type,dmg,hp:b.hp});
   if(b.hp<=0)break;
  }
  if(b.hp<=0){b.out=true;ev.push({k:'out',b:b.id,dropped:b.sack.map(i=>i.id)});return}
  // Beute: was übrig ist, kommt in den Sack (im Wohnzimmer zwei Dinge)
  const here=this.left[rid]||[];
  for(let n=G.GRAB[rid]||1;n>0&&here.length;n--){const it=here.shift();b.sack.push(it);ev.push({k:'grab',b:b.id,room:rid,item:it.id,n:it.n,v:it.v})}
  if(rid==='wohnzimmer'){b.won=true;ev.push({k:'win',b:b.id,loot:b.sack.map(i=>i.id)})}
 }
 step(){
  if(this.done)return [];
  const b=this.peek();
  if(!b){this.done=true;return [{k:'done'}]}
  this.queue.shift();this.steps++;
  const ev=[];
  if(b.retreat){
   b.retreat=false;
   if(b.pos>0){b.pos--;ev.push({k:'retreat',b:b.id});this.enterRoom(b,ev,true)}
   else ev.push({k:'hesitate',b:b.id});
  }else{b.pos++;this.enterRoom(b,ev,false)}
  if(!this.active().length){this.done=true;ev.push({k:'done'})}
  return ev;
 }
 // Joker live einsetzen. Gibt Ereignisse zurück oder null, wenn es gerade nicht geht.
 joker(kind){
  if(this.done||!this.active().length)return null;
  const ev=[];
  if(kind==='licht'){
   ev.push({k:'joker',kind});
   for(const b of this.active())this.hurt(b,JOKERS.licht.dmg,ev,'scare');
  }else if(kind==='tuer'){
   const act=this.active(),prog=b=>(b.pos+1)/b.path.length;
   const best=Math.max(...act.map(prog)),cands=act.filter(b=>prog(b)===best);
   const b=cands[Math.floor(this.r()*cands.length)];
   ev.push({k:'joker',kind,b:b.id});this.hurt(b,JOKERS.tuer.dmg,ev,'door');
  }else if(kind==='hund'){
   const b=this.peek();if(!b)return null;
   b.retreat=true;ev.push({k:'joker',kind,b:b.id,room:b.pos>=0?b.path[b.pos]:null});
  }else return null;
  if(!this.active().length){this.done=true;ev.push({k:'done'})}
  return ev;
 }
 result(){
  const trapDmg=this.T.reduce((a,t)=>a+t.dmg,0);
  const best=this.T.slice().sort((a,b)=>b.dmg-a.dmg)[0];
  const won=this.bs.filter(b=>b.won);
  return {dmg:trapDmg+this.jdmg,caught:this.bs.filter(b=>b.out).map(b=>b.id),escaped:won.map(b=>b.id),
   best:best&&best.dmg>0?{type:best.type,dmg:best.dmg}:null,
   stolen:won.flatMap(b=>b.sack.map(i=>i.id)),
   saved:G.LOOT_TOTAL-won.reduce((a,b)=>a+b.sack.reduce((x,i)=>x+i.v,0),0)};
 }
}

// Ganzes Haus ohne Joker durchrechnen (für Tests und zum Vorspulen)
function simulateHouse(traps,routes,hp,seed){
 const s=new HouseSim(traps,routes,hp,seed),events=[];
 while(!s.done)events.push(...s.step());
 return {events:events.filter(e=>e.k!=='done'),...s.result()};
}

return {rng,shuffleWith,pickRoute,simulateHouse,HouseSim,JOKERS};
});
