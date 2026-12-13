// Einbruch-Simulation: reine Funktion, läuft auf dem Server.
// Liefert eine Ereignisliste, die der Fernseher nur noch abspielt.
(function(root,f){if(typeof module==='object'&&module.exports)module.exports=f(require('./data.js'));else root.SIM=f(root.G)})(this,function(G){

function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function shuffleWith(r,a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}

function pickRoute(w,r=Math.random){let x=r()*Object.values(w).reduce((a,b)=>a+b,0);for(const [k,v] of Object.entries(w)){if((x-=v)<0)return k}return 'A'}

// Ereignisse: enter, hit, grab, out (Sack fällt, Beute gerettet), win (mit Beute entkommen)
// traps: [{id,type,room}] · routes: {bruno:'A',ferdi:'B'} · hp: {bruno:60,ferdi:45}
function simulateHouse(traps,routes,hp,seed){
 const r=rng(seed);
 const T=traps.map(t=>({...t,uses:G.TRAP[t.type].u,dmg:0}));
 const bs=G.BURG.map(b=>({id:b.id,n:b.n,path:G.ROUTES[routes[b.id]].r,pos:-1,hp:hp[b.id],out:false,won:false,sack:[]}));
 const left={};for(const [r,l] of Object.entries(G.LOOT))left[r]=l.slice();
 const ev=[];
 let step=0;
 while(bs.some(b=>!b.out&&!b.won)&&step++<20){
  for(const b of shuffleWith(r,bs)){
   if(b.out||b.won)continue;
   b.pos++;const rid=b.path[b.pos];
   ev.push({k:'enter',b:b.id,room:rid,first:b.pos===0});
   let mult=1;
   for(const tr of T.filter(t=>t.room===rid&&t.uses>0)){
    const t=G.TRAP[tr.type];tr.uses--;
    const lo=t.d[0],hi=t.d[1];
    const dmg=Math.round((lo+Math.floor(r()*(hi-lo+1)))*mult);
    if(t.k)mult=1.5;
    b.hp-=dmg;tr.dmg+=dmg;
    ev.push({k:'hit',b:b.id,room:rid,trap:tr.id,type:tr.type,dmg,hp:b.hp});
    if(b.hp<=0)break;
   }
   if(b.hp<=0){b.out=true;ev.push({k:'out',b:b.id,dropped:b.sack.map(i=>i.id)});continue}
   // Beute: was übrig ist, kommt in den Sack
   const here=left[rid]||[];
   for(let n=G.GRAB[rid]||1;n>0&&here.length;n--){const it=here.shift();b.sack.push(it);ev.push({k:'grab',b:b.id,room:rid,item:it.id,n:it.n,v:it.v})}
   if(rid==='wohnzimmer'){b.won=true;ev.push({k:'win',b:b.id,loot:b.sack.map(i=>i.id)})}
  }
 }
 const dmg=T.reduce((a,t)=>a+t.dmg,0);
 const best=T.slice().sort((a,b)=>b.dmg-a.dmg)[0];
 const caught=bs.filter(b=>b.out).map(b=>b.id);
 return {events:ev,dmg,caught,escaped:bs.filter(b=>b.won).map(b=>b.id),
  best:best&&best.dmg>0?{type:best.type,dmg:best.dmg}:null,
  stolen:bs.filter(b=>b.won).flatMap(b=>b.sack.map(i=>i.id)),
  saved:G.LOOT_TOTAL-bs.filter(b=>b.won).reduce((a,b)=>a+b.sack.reduce((x,i)=>x+i.v,0),0)};
}

return {rng,shuffleWith,pickRoute,simulateHouse};
});
