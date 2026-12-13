// Haus-Querschnitt (SVG, 1000 × 640) für Fernseher und Handy. Braucht G aus data.js.
(function(){
const G=window.G,ROOMS=G.ROOMS,TRAP=G.TRAP,BURG=G.BURG,LOOT=G.LOOT;
const ICON={jacke:'🧥',silber:'🍴',velo:'🚲',schmuck:'💍',konsole:'🎮',geschenke1:'🎁',geschenke2:'🎁',tv:'📺'};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const STARS=Array.from({length:40},(_,i)=>[(i*137.5)%1000,((i*71)%200)+10,(i%3)*.6+.8]);
function burglarSVG(id){
 if(id==='bruno')return `
  <ellipse cx="0" cy="0" rx="26" ry="5" fill="#000" opacity=".3"/>
  <rect x="-14" y="-24" width="11" height="24" rx="4" fill="#2b2b38"/><rect x="3" y="-24" width="11" height="24" rx="4" fill="#2b2b38"/>
  <rect x="-22" y="-62" width="44" height="42" rx="14" fill="#5a4a3a"/><rect x="-22" y="-44" width="44" height="6" fill="#3e3226"/>
  <circle cx="0" cy="-74" r="15" fill="#f0c3a0"/><path d="M-15 -76 Q0 -98 15 -76 Z" fill="#1a1a22"/><rect x="-16" y="-80" width="32" height="5" rx="2" fill="#e8e8e8"/>
  <circle cx="-5" cy="-72" r="2" fill="#222"/><circle cx="5" cy="-72" r="2" fill="#222"/><path d="M-6 -64 Q0 -61 6 -64" stroke="#7a3b2a" stroke-width="2" fill="none"/>
  <rect x="-30" y="-58" width="9" height="28" rx="4" fill="#5a4a3a"/><rect x="21" y="-58" width="9" height="28" rx="4" fill="#5a4a3a"/>`;
 return `
  <ellipse cx="0" cy="0" rx="18" ry="4" fill="#000" opacity=".3"/>
  <rect x="-9" y="-30" width="7" height="30" rx="3" fill="#2a3346"/><rect x="2" y="-30" width="7" height="30" rx="3" fill="#2a3346"/>
  <rect x="-13" y="-72" width="26" height="44" rx="9" fill="#3d6b8f"/>
  <path d="M-13 -66 L13 -66 L18 -40 L10 -40 Z" fill="#d9363e"/>
  <circle cx="0" cy="-83" r="12" fill="#f3d1b4"/><path d="M-11 -88 Q-6 -122 10 -110 L11 -88 Z" fill="#d9363e"/><circle cx="10" cy="-111" r="5" fill="#fff"/>
  <circle cx="-4" cy="-82" r="1.8" fill="#222"/><circle cx="4" cy="-82" r="1.8" fill="#222"/><path d="M-6 -76 L6 -76" stroke="#7a3b2a" stroke-width="2"/>
  <path d="M-12 -86 Q-16 -78 -10 -74" stroke="#5b3a22" stroke-width="3" fill="none"/>`;
}
function house(o={}){
 const hl=o.hl||new Set(),full=o.full||new Set();
 const stars=STARS.map(s=>`<circle cx="${s[0]}" cy="${s[1]}" r="${s[2]}" fill="#fff" opacity=".8"/>`).join('');
 const fill={eingang:'#e9c79b',wohnzimmer:'#f6d6a1',kueche:'#d8e6d0',treppe:'#e2c9a2',kinder:'#f1c6cf',dach:'#b9946a',keller:'#8a7564',kellertreppe:'#9b8472'};
 let rooms='',loot='';
 for(const [id,r] of Object.entries(ROOMS)){
  const [x,y,w,h]=r.b;
  const shape=r.poly?`<polygon points="${r.poly}"`:`<rect x="${x}" y="${y}" width="${w}" height="${h}"`;
  const bg=fill[id]?`${shape} fill="${fill[id]}" stroke="#5a1f17" stroke-width="4"/>`:'';
  const cls='room'+(hl.has(id)?' ok':'')+(full.has(id)?' full':'');
  const lx=r.poly?430:x+10,ly=r.poly?180:y+24;
  rooms+=`<g class="${cls}" data-room="${id}" ${hl.has(id)?'tabindex="0" role="button" aria-label="Falle in '+r.n+' stellen"':''}>${bg}`;
  rooms+=`<text x="${lx}" y="${ly}" font-family="Nunito,sans-serif" font-weight="900" font-size="19" fill="${fill[id]?'#3a1410':'#fff'}" ${fill[id]?'':'stroke="#120a24" stroke-width="4" paint-order="stroke"'}>${r.n}</text>`;
  rooms+=`${shape} class="ov"/></g>`;
  if(o.loot!==false&&LOOT[id])LOOT[id].forEach((it,k)=>{
   const gone=o.gone&&o.gone.has(it.id),px=lx+k*54,py=ly+8;
   loot+=`<g data-loot="${it.id}" opacity="${gone?.25:1}"><rect x="${px}" y="${py}" width="50" height="22" rx="11" fill="#fff4d6" stroke="#8a5a10" stroke-width="2"/><text x="${px+25}" y="${py+16}" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="900" font-size="14" fill="#5a3a08">${ICON[it.id]}${it.v}</text></g>`;
  });
 }
 // Details pro Zimmer
 const det=`
  <!-- Wohnzimmer: Baum, Geschenke, Kamin -->
  <rect x="380" y="430" width="50" height="70" fill="#a8452f"/><rect x="388" y="452" width="34" height="40" fill="#2a120c"/><path d="M394 492 Q405 462 416 492" fill="#ff9a3c"/><rect x="374" y="424" width="62" height="10" fill="#7d2f20"/>
  <polygon points="560,385 515,450 605,450" fill="#2f7a4f"/><polygon points="560,410 505,480 615,480" fill="#26693f"/><rect x="552" y="480" width="16" height="16" fill="#6b3b1e"/>
  <path d="M560 372 l5 10 11 2 -8 7 2 11 -10 -5 -10 5 2 -11 -8 -7 11 -2z" fill="#f3b23a"/>
  <circle cx="545" cy="430" r="5" fill="#e2323a"/><circle cx="575" cy="447" r="5" fill="#6ec6ff"/><circle cx="535" cy="465" r="5" fill="#f3b23a"/><circle cx="585" cy="470" r="5" fill="#ff7eb6"/>
  <rect x="510" y="478" width="26" height="22" fill="#e2323a"/><rect x="521" y="478" width="4" height="22" fill="#f3b23a"/>
  <rect x="582" y="482" width="30" height="18" fill="#3d6bd8"/><rect x="595" y="482" width="4" height="18" fill="#fff"/>
  <!-- Eingang: Tür mit Kranz -->
  <rect x="204" y="420" width="12" height="80" fill="#5a1f17"/><rect x="216" y="420" width="34" height="80" fill="#7d2f20"/><circle cx="233" cy="442" r="10" fill="none" stroke="#2f7a4f" stroke-width="5"/><circle cx="244" cy="465" r="3" fill="#f3b23a"/>
  <!-- Küche: Herd, Hintertür -->
  <rect x="645" y="452" width="70" height="48" fill="#f4f1ea" stroke="#9aa" stroke-width="2"/><circle cx="662" cy="460" r="5" fill="#333"/><circle cx="690" cy="460" r="5" fill="#333"/><rect x="652" y="470" width="56" height="24" fill="#cfd6dc"/>
  <rect x="752" y="420" width="34" height="80" fill="#7d2f20"/><rect x="786" y="420" width="12" height="80" fill="#5a1f17"/><circle cx="760" cy="465" r="3" fill="#f3b23a"/>
  <!-- Treppen -->
  <path d="M215 370 L215 352 L240 352 L240 334 L265 334 L265 316 L290 316 L290 298 L315 298 L315 280 L340 280 L340 262 L395 262 L395 370Z" fill="#b98a5a" opacity=".6"/>
  <path d="M560 610 L560 592 L590 592 L590 574 L620 574 L620 556 L650 556 L650 538 L680 538 L680 520 L790 520 L790 610Z" fill="#6c584a" opacity=".7"/>
  <!-- Kinderzimmer: Bett, Fenster -->
  <rect x="650" y="320" width="130" height="34" rx="6" fill="#6ec6ff"/><rect x="650" y="306" width="30" height="20" rx="6" fill="#fff"/><rect x="640" y="300" width="10" height="66" fill="#7d2f20"/>
  <rect x="470" y="268" width="60" height="50" fill="#1b2347" stroke="#fff" stroke-width="5"/><path d="M500 268 V318 M470 293 H530" stroke="#fff" stroke-width="4"/>
  <!-- Dachboden: Kisten -->
  <rect x="560" y="205" width="40" height="32" fill="#8a5a33" stroke="#5a3a20" stroke-width="2"/><rect x="590" y="218" width="30" height="20" fill="#9d6a3d" stroke="#5a3a20" stroke-width="2"/>
  <!-- Keller: Heizkessel -->
  <rect x="470" y="530" width="56" height="78" rx="10" fill="#4a3c34"/><circle cx="498" cy="575" r="12" fill="#ff7a2a" opacity=".85"/><rect x="490" y="500" width="12" height="32" fill="#4a3c34"/>
  <rect x="300" y="508" width="44" height="22" fill="#cfe3f5" stroke="#5a1f17" stroke-width="3"/>`;
 const fx=`
  <!-- Draussen: Zaun, Schneemann, Leiter, Tannen -->
  <path d="M30 470 V496 M60 470 V496 M90 470 V496 M120 470 V496 M150 470 V496 M24 478 H170 M24 488 H170" stroke="#e9e2d6" stroke-width="5"/>
  <circle cx="155" cy="472" r="22" fill="#f6f8fc"/><circle cx="155" cy="438" r="15" fill="#f6f8fc"/><circle cx="150" cy="435" r="2" fill="#222"/><circle cx="160" cy="435" r="2" fill="#222"/><path d="M155 440 l12 3 -12 2z" fill="#ff8a3d"/><rect x="141" y="447" width="28" height="5" fill="#e2323a"/>
  <path d="M840 498 L790 238 M870 498 L820 238" stroke="#b98a5a" stroke-width="6"/>${[0,1,2,3,4,5,6,7].map(i=>`<path d="M${835-i*6.2} ${470-i*32} L${865-i*6.2} ${470-i*32}" stroke="#b98a5a" stroke-width="5"/>`).join('')}
  <polygon points="945,330 905,420 985,420" fill="#24603b"/><polygon points="945,370 895,470 995,470" fill="#1f5534"/><rect x="938" y="470" width="14" height="26" fill="#5a3a20"/>
  <path d="M905 420 q20 -10 40 -2 q20 6 40 2" stroke="#fff" stroke-width="5" fill="none"/>`;
 let pills='';
 if(o.traps){
  const by={};o.traps.forEach(t=>(by[t.room]=by[t.room]||[]).push(t));
  for(const [id,list] of Object.entries(by)){
   const [x,y,w,h]=ROOMS[id].b;
   const pw=Math.min(118,(w-24)/2);
   list.forEach((t,i)=>{
    const px=x+10+(i%2)*(pw+4),py=y+h-30-Math.floor(i/2)*26;
    const col=o.color||'#fff';
    pills+=`<g data-pill="${t.id}" opacity="${t.uses===0?.35:1}"><rect x="${px}" y="${py}" width="${pw}" height="22" rx="11" fill="${col}" stroke="#2a0a10" stroke-width="2"/><text x="${px+pw/2}" y="${py+16}" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="900" font-size="14" fill="#2a0a10">${esc(TRAP[t.type].s)}</text></g>`;
   });
  }
 }
 const toks=o.tokens?BURG.map(b=>`<g id="tok-${b.id}" class="tok" style="transform:translate(${b.side}px,496px)"><g class="body">${burglarSVG(b.id)}</g></g>`).join(''):'';
 return `<svg class="house" viewBox="0 0 1000 640" role="img" aria-label="Querschnitt des verschneiten Hauses mit allen Zimmern">
 <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f0820"/><stop offset="1" stop-color="#3e1a3e"/></linearGradient>
 <linearGradient id="earth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2418"/><stop offset="1" stop-color="#1e120c"/></linearGradient></defs>
 <rect width="1000" height="510" fill="url(#sky)"/>${stars}
 <circle cx="900" cy="80" r="36" fill="#fff4d6"/><circle cx="914" cy="72" r="32" fill="#2a1638" opacity=".9"/>
 <path d="M0 470 Q120 400 260 450 T560 430 T1000 440 V510 H0Z" fill="#2e2448" opacity=".7"/>
 <rect y="500" width="1000" height="140" fill="url(#earth)"/>
 <path d="M0 500 Q60 490 120 498 T200 500 V512 H0Z M800 500 Q880 488 940 498 T1000 498 V512 H800Z" fill="#f2f5fb"/>
 <rect x="0" y="498" width="200" height="10" fill="#f2f5fb"/><rect x="800" y="498" width="200" height="10" fill="#f2f5fb"/>
 <rect x="190" y="236" width="620" height="378" fill="#7a2a22"/>
 <rect x="640" y="110" width="44" height="100" fill="#7a2a22"/><rect x="634" y="104" width="56" height="14" fill="#f2f5fb"/>
 <polygon points="168,246 500,84 832,246" fill="#4a1a17"/>
 <path d="M168 246 L500 84 L832 246 L812 250 L500 104 L188 250Z" fill="#f2f5fb"/>
 ${rooms}<g pointer-events="none">${det}${fx}${loot}${pills}<g id="fx"></g>${toks}</g>
 </svg>`;
}
window.HOUSE={house,burglarSVG,ICON};
})();
