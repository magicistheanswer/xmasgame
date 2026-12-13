// 3D-Puppenhaus für die Einbruch-Show am Fernseher (Three.js).
// Gleiche Zimmer wie das 2D-Haus: 1 Pixel im 2D-Raster = 2 cm, die Vorderseite ist aufgeschnitten.
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
// Wird der Rechner zu langsam, bleiben Leuchteffekt und hohe Auflösung für den Rest des Abends aus
// Adresszusatz ?fx=aus schaltet die Effekte ab, ?fx=hoch lässt sie immer an
const FX=new URLSearchParams(location.search).get('fx');
let lowFx=FX==='aus';

const G=window.G,ROOMS=G.ROOMS,TRAP=G.TRAP;
const S=0.02,D=5,ZF=D/2;
const X=px=>(px-500)*S,Y=py=>(500-py)*S;
const rb=id=>ROOMS[id].b;
const x0=id=>X(rb(id)[0]),x1=id=>X(rb(id)[0]+rb(id)[2]);
const floorY=id=>Y(rb(id)[1]+rb(id)[3]),topY=id=>Y(rb(id)[1]);
const midX=id=>(x0(id)+x1(id))/2;
const WALL={eingang:'#e9c79b',wohnzimmer:'#f3d29b',kueche:'#d8e6d0',treppe:'#e2c9a2',kinder:'#f1c6cf',keller:'#8a7564',kellertreppe:'#9b8472'};
const FLOOR={eingang:'#7a4a2c',wohnzimmer:'#8f5a32',kueche:'#d6d0c2',treppe:'#6e4329',kinder:'#a8754a',keller:'#55504a',kellertreppe:'#55504a'};
const OUTSIDE={vorgarten:1,garten:1};

// ---------- Bausteine ----------
const matCache=new Map();
function mat(color,o={}){
 const key=color+JSON.stringify(o);
 if(!o.unique&&matCache.has(key))return matCache.get(key);
 const m=new THREE.MeshStandardMaterial({color,roughness:o.r??.8,metalness:o.m??0,emissive:o.e??0x000000,emissiveIntensity:o.ei??1,transparent:!!o.t,opacity:o.op??1});
 if(!o.unique)matCache.set(key,m);
 return m;
}
function add(parent,geo,m,x,y,z,shadow=true){const me=new THREE.Mesh(geo,m);me.position.set(x,y,z);me.castShadow=shadow;me.receiveShadow=true;parent.add(me);return me}
const box=(p,w,h,d,m,x,y,z,s)=>add(p,new THREE.BoxGeometry(w,h,d),m,x,y,z,s);
const cyl=(p,rt,rbm,h,m,x,y,z,seg=18)=>add(p,new THREE.CylinderGeometry(rt,rbm,h,seg),m,x,y,z);
const sph=(p,r,m,x,y,z)=>add(p,new THREE.SphereGeometry(r,20,14),m,x,y,z);
const cone=(p,r,h,m,x,y,z,seg=18)=>add(p,new THREE.ConeGeometry(r,h,seg),m,x,y,z);
function group(parent,x=0,y=0,z=0){const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g}

function label(text,bg,fg='#2a0a10'){
 const c=document.createElement('canvas'),ctx=c.getContext('2d');
 const fs=44;ctx.font=`900 ${fs}px Nunito, sans-serif`;
 const w=Math.ceil(ctx.measureText(text).width)+48,h=fs+28;
 c.width=w;c.height=h;
 ctx.font=`900 ${fs}px Nunito, sans-serif`;
 ctx.fillStyle=bg;ctx.strokeStyle='#2a0a10';ctx.lineWidth=6;
 const r=h/2;ctx.beginPath();ctx.moveTo(r,3);ctx.lineTo(w-r,3);ctx.arc(w-r,r,r-3,-Math.PI/2,Math.PI/2);ctx.lineTo(r,h-3);ctx.arc(r,r,r-3,Math.PI/2,-Math.PI/2);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,w/2,h/2+2);
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
 const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthTest:false}));
 const sc=.0062;sp.scale.set(w*sc,h*sc,1);sp.renderOrder=10;
 return sp;
}

// ---------- Haus ----------
function buildHouse(root){
 const brick=mat('#7a2a22',{r:.9}),trim=mat('#f3ead8'),snow=mat('#f2f5fb',{r:.6}),earth=mat('#3a2418',{r:1}),roof=mat('#4a1a17');
 // Erde im Querschnitt, mit Loch für den Keller
 box(root,20,2.7,22,earth,-6.25-10,-1.35,ZF-11);
 box(root,20,2.7,22,earth,6.25+10,-1.35,ZF-11);
 box(root,12.5,2.7,17,earth,0,-1.35,-ZF-8.5);
 box(root,20,.1,22,snow,-6.25-10,.05,ZF-11);box(root,20,.1,22,snow,6.25+10,.05,ZF-11);box(root,12.5,.1,17,snow,0,.05,-ZF-8.5);
 box(root,80,.1,40,mat('#160c12',{r:1}),0,-2.8,ZF+20,false);
 // Zimmer: Boden, Rückwand, Trennwände
 for(const id of Object.keys(WALL)){
  const a=x0(id),b=x1(id),fy=floorY(id),h=topY(id)-fy,w=b-a;
  box(root,w,.16,D,mat(FLOOR[id],{r:.7}),(a+b)/2,fy-.08,0);
  box(root,w,h,.12,mat(WALL[id]),(a+b)/2,fy+h/2,-ZF);
  box(root,.12,h,D,trim,a,fy+h/2,0);box(root,.12,h,D,trim,b,fy+h/2,0);
  // Sockelleiste
  box(root,w,.1,.04,mat('#fbf4ec'),(a+b)/2,fy+.05,-ZF+.08,false);
 }
 // Decke Obergeschoss = Dachboden-Boden
 box(root,12.4,.16,D,mat('#6e4f33'),0,Y(240)+.08,0);
 // Aussenwände
 box(root,.25,7.5,D+.1,brick,X(190)+.12,1.55,0);box(root,.25,7.5,D+.1,brick,X(810)-.12,1.55,0);
 // Giebel hinten
 const gs=new THREE.Shape();gs.moveTo(-6.2,0);gs.lineTo(0,2.6);gs.lineTo(6.2,0);gs.closePath();
 const gable=new THREE.Mesh(new THREE.ShapeGeometry(gs),mat('#b9946a',{unique:true}));gable.material.side=THREE.DoubleSide;
 gable.position.set(0,Y(240),-ZF+.02);gable.receiveShadow=true;root.add(gable);
 // Dach: zwei Schrägen mit Schnee
 const rise=2.9,run=6.9,L=Math.hypot(rise,run),ang=Math.atan2(rise,run);
 for(const s of [-1,1]){
  const r=box(root,L,.28,D+.8,roof,s*run/2,Y(240)-.15+rise/2,0);r.rotation.z=-s*ang;
  const sn=box(root,L*.96,.12,D+.8,snow,s*run/2-s*.06,Y(240)-.15+rise/2+.2,0);sn.rotation.z=-s*ang;
 }
 box(root,.9,1.8,.9,brick,3.2,Y(240)+2.4,-.8);box(root,1.05,.2,1.05,snow,3.2,Y(240)+3.35,-.8);
 // Lichterkette an der Traufe
 const bulbs=['#ff4d4d','#ffd34d','#4dd2ff','#7dff8a','#ff7eb6'];
 for(let i=0;i<=22;i++){const t=i/22,x=-6.9+t*13.8,y=Y(240)-.25+(1-Math.abs(x)/6.9)*rise-.1;
  sph(root,.07,mat(bulbs[i%5],{e:bulbs[i%5],ei:2.5}),x,y,ZF+.45).castShadow=false}
}

function furnish(root,fireLights){
 const wood=mat('#6b3b1e'),dark=mat('#2a120c'),white=mat('#f4f1ea'),metal=mat('#aab4bc',{m:.6,r:.35});
 // Wohnzimmer: Kamin, Baum, Sofa
 const wf=floorY('wohnzimmer');
 {const g=group(root,x0('wohnzimmer')+.75,wf,-ZF+.45);
  box(g,1.2,1.3,.6,mat('#a8452f'),0,.65,0);box(g,.78,.7,.3,dark,0,.4,.18);box(g,1.4,.14,.75,mat('#7d2f20'),0,1.36,0);
  const fire=cone(g,.2,.42,mat('#ff9a3c',{e:'#ff7a1a',ei:3}),0,.3,.25);fire.castShadow=false;
  const fl=new THREE.PointLight(0xff8a3a,4,5,2);fl.position.set(0,.6,.7);g.add(fl);fireLights.push(fl);
  // Strümpfe
  for(const k of [-.35,.35])box(g,.16,.3,.06,mat('#e2323a'),k,1.1,.36);}
 {const g=group(root,midX('wohnzimmer')+1.05,wf,-.6);
  cyl(g,.1,.12,.35,wood,0,.17,0);
  [[1,0.9,.55],[.82,.8,1.05],[.6,.7,1.5],[.38,.55,1.9]].forEach(([r,h,y])=>cone(g,r,h,mat('#24693f'),0,y,0));
  const star=add(g,new THREE.OctahedronGeometry(.16),mat('#f3b23a',{e:'#f3b23a',ei:2}),0,2.25,0);star.castShadow=false;
  const cols=['#e2323a','#6ec6ff','#f3b23a','#ff7eb6','#fbf4ec'];
  for(let i=0;i<18;i++){const a=i*2.4,y=.5+(i%6)*.26,r=.95-(y-.4)*.42;sph(g,.06,mat(cols[i%5],{m:.4,r:.3,e:cols[i%5],ei:.25}),Math.cos(a)*r,y,Math.sin(a)*r)}
  const tl=new THREE.PointLight(0xffd9a0,2.5,4,2);tl.position.set(0,1.4,.9);g.add(tl);}
 {const g=group(root,midX('wohnzimmer')-.7,wf,.4);g.rotation.y=.25;
  const so=mat('#6b2737');box(g,1.5,.42,.7,so,0,.21,0);box(g,1.5,.5,.18,so,0,.6,-.28);box(g,.18,.32,.7,so,-.75,.5,0);box(g,.18,.32,.7,so,.75,.5,0);
  box(g,.32,.26,.1,mat('#f3b23a'),-.35,.55,-.1);}
 box(root,1.2,.06,1.4,mat('#9e2b2b',{r:1}),midX('wohnzimmer')-.6,wf+.03,.6,false);
 // Fernsehmöbel (der Fernseher selbst ist Beute)
 box(root,1.1,.45,.45,wood,midX('wohnzimmer')-.15,wf+.22,-ZF+.35);
 // Eingang: Haustür, Kranz, Garderobe
 const ef=floorY('eingang');
 {const g=group(root,x0('eingang')+.06,ef,0);
  box(g,.12,2.05,1.0,mat('#7d2f20'),0,1.03,-.3);sph(g,.05,mat('#f3b23a',{m:.8,r:.3}),.1,1.0,.05);
  const wr=add(g,new THREE.TorusGeometry(.2,.06,10,24),mat('#2f7a4f'),.1,1.5,-.3);wr.rotation.y=Math.PI/2;
  sph(g,.05,mat('#e2323a'),.14,1.32,-.3);}
 {const g=group(root,midX('eingang')+.4,ef,-ZF+.35);cyl(g,.04,.06,1.7,wood,0,.85,0);box(g,.6,.05,.05,wood,0,1.65,0);
  box(root,.9,.06,.5,mat('#3a5a8a',{r:1}),midX('eingang'),ef+.03,.3,false);}
 // Küche: Zeile, Herd, Kühlschrank, Hintertür
 const kf=floorY('kueche');
 {const g=group(root,midX('kueche')-.2,kf,-ZF+.35);
  box(g,2.2,.9,.6,mat('#cfd6dc'),0,.45,0);box(g,2.3,.06,.66,mat('#e8e2d6',{r:.4}),0,.93,0);
  box(g,.6,.04,.5,mat('#333'),-.55,.97,0);[-.68,-.42].forEach(x=>cyl(g,.09,.09,.02,mat('#555'),x,.99,0));
  box(g,1.6,.5,.3,mat('#b9c3c9'),0,1.85,-.12);
  box(g,.65,1.95,.6,white,1.45,.98,0);}
 {const g=group(root,x1('kueche')-.06,kf,0);box(g,.12,2.05,1.0,mat('#7d2f20'),0,1.03,-.3);sph(g,.05,mat('#f3b23a',{m:.8,r:.3}),-.1,1.0,.05);}
 // Treppenhaus und Kellertreppe: Stufen
 const steps=(id,n,dir)=>{const a=x0(id)+.25,b=x1(id)-.25,fy=floorY(id),h=topY(id)-fy;
  for(let i=0;i<n;i++){const t=i/n,sx=dir>0?a+(b-a)*t:b-(b-a)*t;box(root,(b-a)/n+.02,h*(i+1)/n,1.4,mat('#b98a5a'),sx+(dir>0?1:-1)*(b-a)/n/2,fy+h*(i+1)/n/2,-ZF+.8)}};
 steps('treppe',8,1);steps('kellertreppe',8,1);
 // Kinderzimmer: Bett, Fenster, Spielzeug
 const cf=floorY('kinder');
 {const g=group(root,x1('kinder')-1.45,cf,-ZF+.7);
  box(g,2.1,.35,1.1,wood,0,.18,0);box(g,2,.18,1.05,mat('#6ec6ff'),0,.44,0);box(g,.5,.15,.7,white,-.7,.58,0);box(g,.12,.9,1.1,wood,-1.05,.45,0);}
 {const g=group(root,midX('kinder')-1.2,cf+1.1,-ZF+.08);
  box(g,1.1,1,.04,mat('#1b2347',{e:'#1b2347',ei:.6}),0,.5,0,false);box(g,1.2,.08,.08,white,0,1,0);box(g,1.2,.08,.08,white,0,0,0);box(g,.08,1,.08,white,0,.5,0);box(g,.08,1.08,.08,white,-.6,.5,0);box(g,.08,1.08,.08,white,.6,.5,0);}
 box(root,.5,.4,.4,mat('#f3b23a'),x0('kinder')+.7,cf+.2,-ZF+.5);
 box(root,.7,.45,.5,wood,midX('kinder')+.2,cf+.22,-ZF+.4); // Tischchen für die Konsole
 // Dachboden: Kisten
 const df=Y(240);
 box(root,.8,.6,.7,mat('#8a5a33'),2.1,df+.3,-1.1);box(root,.6,.45,.6,mat('#9d6a3d'),2.9,df+.22,-1.3);box(root,.7,.5,.6,mat('#7a4f2a'),-2.4,df+.25,-1.2);
 // Keller: Heizkessel, Regal
 const lf=floorY('keller');
 {const g=group(root,midX('keller')+1.6,lf,-ZF+.6);cyl(g,.45,.45,1.6,mat('#4a3c34',{m:.3}),0,.8,0);
  const glow=sph(g,.16,mat('#ff7a2a',{e:'#ff7a2a',ei:2.5}),0,.75,.4);glow.castShadow=false;cyl(g,.12,.12,.6,mat('#4a3c34'),0,1.9,0);}
 {const g=group(root,x0('keller')+.6,lf,-ZF+.35);for(let i=0;i<4;i++)box(g,.9,.05,.45,wood,0,.35+i*.45,0);box(g,.05,1.8,.45,wood,-.45,.9,0);box(g,.05,1.8,.45,wood,.45,.9,0);
  box(g,.25,.3,.25,mat('#c9a14a'),-.2,.53,0);box(g,.3,.25,.3,mat('#7aa0c9'),.15,.97,0);}
 // Draussen: Zaun, Schneemann, Tannen, Leiter
 const sn=mat('#f6f8fc',{r:.5});
 for(let i=0;i<5;i++)box(root,.08,.6,.08,white,X(30)+i*.6,.3,ZF-.3);
 box(root,2.6,.07,.05,white,X(30)+1.2,.45,ZF-.3);box(root,2.6,.07,.05,white,X(30)+1.2,.25,ZF-.3);
 {const g=group(root,X(110),0,.2);sph(g,.42,sn,0,.4,0);sph(g,.3,sn,0,1.0,0);sph(g,.21,sn,0,1.45,0);
  const n=cone(g,.04,.22,mat('#ff8a3d'),0,1.45,.25);n.rotation.x=Math.PI/2;cyl(g,.16,.16,.25,mat('#1a1a22'),0,1.72,0);cyl(g,.25,.25,.03,mat('#1a1a22'),0,1.6,0);
  box(g,.5,.08,.36,mat('#e2323a'),0,1.24,0);[.04,-.04].forEach((x,i)=>sph(g,.03,mat('#111'),x*2,1.5,.18));}
 for(const [x,z,s] of [[X(940),-1,1.1],[X(980),-2.6,.9],[X(20),-2.4,1],[X(-40),-1,.8]]){const g=group(root,x,0,z);g.scale.setScalar(s);
  cyl(g,.12,.15,.5,wood,0,.25,0);[[1.1,1.2,.95],[.85,1,1.65],[.55,.85,2.25]].forEach(([r,h,y])=>cone(g,r,h,mat('#1f5534'),0,y,0));
  cone(g,.5,.4,sn,0,2.65,0);}
 {const g=group(root,x1('garten')-1.9,0,.2);const rail=mat('#b98a5a');
  for(const z of [-.25,.25]){const r=box(g,.08,5.6,.08,rail,-.55,2.7,z);r.rotation.z=.2}
  for(let i=0;i<9;i++){const y=.4+i*.6;box(g,.08,.06,.55,rail,-.55-Math.sin(.2)*(y-2.7)+.0,y,0)}}
}

// ---------- Beute ----------
function makeLoot(root){
 const L={};const wf=floorY('wohnzimmer');
 const gift=(g,x,z,s,c,band)=>{box(g,s,s*.8,s,mat(c),x,s*.4,z);box(g,s*.2,s*.82,s*1.02,mat(band),x,s*.4,z);box(g,s*1.02,s*.82,s*.2,mat(band),x,s*.4,z)};
 {const g=group(root,midX('wohnzimmer')+.4,wf,.1);gift(g,0,0,.42,'#e2323a','#f3b23a');gift(g,.45,.25,.32,'#3d6bd8','#fbf4ec');gift(g,-.1,.45,.28,'#2f9a5f','#e2323a');L.geschenke1=g}
 {const g=group(root,midX('wohnzimmer')+1.65,wf,.15);gift(g,0,0,.38,'#ff7eb6','#fbf4ec');gift(g,.35,.35,.3,'#f3b23a','#e2323a');gift(g,-.3,.4,.24,'#b79cff','#f3b23a');L.geschenke2=g}
 {const g=group(root,midX('wohnzimmer')-.15,wf+.45,-ZF+.35);box(g,.95,.58,.06,mat('#111'),0,.32,0);box(g,.85,.48,.02,mat('#2c6fd8',{e:'#3b7cff',ei:.9}),0,.32,.035,false);box(g,.2,.06,.15,mat('#222'),0,.03,0);L.tv=g}
 {const g=group(root,midX('eingang')+.4,floorY('eingang'),-ZF+.45);box(g,.38,.6,.18,mat('#d9363e'),0,1.25,0);box(g,.12,.12,.12,mat('#d9363e'),0,1.6,0);L.jacke=g}
 {const g=group(root,midX('kueche')-.75,floorY('kueche')+.96,-ZF+.4);box(g,.42,.12,.28,mat('#6b3b1e'),0,.06,0);
  for(let i=0;i<4;i++)box(g,.05,.02,.24,mat('#dfe6ea',{m:.95,r:.15}),-.14+i*.09,.13,0);L.silber=g}
 {const g=group(root,midX('keller')-.6,floorY('keller'),.2);const tire=mat('#1a1a1a'),fr=mat('#2f9a5f',{m:.4,r:.4});
  for(const x of [-.5,.5]){const w=add(g,new THREE.TorusGeometry(.32,.05,10,28),tire,x,.34,0);}
  const f1=box(g,1,.06,.06,fr,0,.6,0);const f2=box(g,.06,.45,.06,fr,-.2,.48,0);f2.rotation.z=.4;const f3=box(g,.06,.45,.06,fr,.35,.5,0);f3.rotation.z=-.5;
  box(g,.25,.05,.1,mat('#111'),-.3,.82,0);box(g,.05,.05,.4,mat('#111'),.48,.85,0);box(g,.3,.18,.12,mat('#333'),-.05,.45,0);L.velo=g}
 {const g=group(root,-.4,Y(240),-.6);box(g,.45,.28,.32,mat('#8a1f2a'),0,.14,0);box(g,.47,.06,.34,mat('#f3b23a',{m:.8,r:.25}),0,.3,0);
  for(let i=0;i<3;i++)sph(g,.05,mat(['#6ec6ff','#ff7eb6','#fbf4ec'][i],{m:.5,r:.1,e:['#6ec6ff','#ff7eb6','#fbf4ec'][i],ei:.6}),-.12+i*.12,.38,0);L.schmuck=g}
 {const g=group(root,midX('kinder')+.2,floorY('kinder')+.45,-ZF+.4);box(g,.38,.08,.26,mat('#151515'),0,.04,0);box(g,.38,.01,.26,mat('#3b7cff',{e:'#3b7cff',ei:.8}),0,.085,0,false);
  box(g,.18,.05,.1,mat('#333'),.3,.03,.12);L.konsole=g}
 return L;
}

// ---------- Einbrecher ----------
function makeBurglar(id){
 const g=new THREE.Group(),body=new THREE.Group();g.add(body);
 const big=id==='bruno',sc=big?1.15:1;
 const pants=mat(big?'#2b2b38':'#2a3346'),coat=mat(big?'#5a4a3a':'#3d6b8f',{unique:true}),skin=mat(big?'#f0c3a0':'#f3d1b4');
 const legs=[];
 for(const s of [-1,1]){const hip=new THREE.Group();hip.position.set(s*(big?.12:.08),.48*sc,0);body.add(hip);
  box(hip,big?.15:.11,.48*sc,big?.17:.13,pants,0,-.24*sc,0);box(hip,big?.18:.14,.08,.26,mat('#1a1a1a'),0,-.46*sc,.04);legs.push(hip)}
 const torso=cyl(body,big?.27:.17,big?.3:.19,.58*sc,coat,0,.78*sc,0);
 if(!big)box(body,.36,.12,.2,mat('#d9363e'),0,1.02,.06); // Schal
 else box(body,.6,.08,.36,mat('#3e3226'),0,.72*sc,0); // Gürtel
 for(const s of [-1,1]){const a=cyl(body,.06*sc,.07*sc,.5*sc,coat,s*(big?.33:.22),.78*sc,0);a.rotation.z=s*.15}
 sph(body,big?.19:.15,skin,0,1.22*sc,0);
 for(const s of [-1,1])sph(body,.025,mat('#222'),s*.06*sc,1.25*sc,(big?.17:.135));
 if(big){cyl(body,.2,.2,.18,mat('#1a1a22'),0,1.36*sc,0);cyl(body,.205,.205,.05,mat('#e8e8e8'),0,1.3*sc,0)}
 else{const h=cone(body,.15,.38,mat('#d9363e'),0,1.46,0);h.rotation.z=-.3;sph(body,.06,mat('#fff'),.14,1.62,0)}
 // Sack auf dem Rücken
 const sack=new THREE.Group();sack.position.set(0,.85*sc,-.32);body.add(sack);
 const sackMesh=sph(sack,.26,mat('#9a7440',{r:1}),0,0,0);sackMesh.scale.set(1,1.15,.9);
 cyl(sack,.05,.08,.12,mat('#6b4a24'),0,.3,0);
 sack.scale.setScalar(.55);
 g.userData={body,legs,sack,sc,lootN:0,coat};
 return g;
}

// ---------- Szene ----------
function create(container,opts){
 let renderer;
 try{renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'})}catch(e){return null}
 if(!renderer.getContext())return null;
 renderer.setPixelRatio(lowFx?1:Math.min(window.devicePixelRatio||1,1.5));
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
 container.style.position='relative';container.innerHTML='';
 container.appendChild(renderer.domElement);
 renderer.domElement.style.cssText='width:100%;height:auto;display:block;border-radius:18px';
 const overlay=document.createElement('div');overlay.className='ov3d';container.appendChild(overlay);

 const scene=new THREE.Scene();
 scene.background=new THREE.Color('#0d0820');scene.fog=new THREE.Fog('#0d0820',28,60);
 const camera=new THREE.PerspectiveCamera(38,16/10,.1,200);
 const root=new THREE.Group();scene.add(root);
 // Leuchteffekt (Bloom): nur sehr helle Stellen leuchten nach (Lichterkette, Feuer, Stern, Bildschirme)
 let composer=null,bloom=null;
 if(!lowFx&&opts.bloom!==false){
  try{composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));
   bloom=new UnrealBloomPass(new THREE.Vector2(800,500),.6,.5,.92);composer.addPass(bloom);composer.addPass(new OutputPass())}
  catch(e){composer=null}
 }

 scene.add(new THREE.HemisphereLight(0x8a9cff,0x2a1a18,.55));
 const moon=new THREE.DirectionalLight(0xc6d4ff,1.1);moon.position.set(9,15,14);moon.castShadow=true;
 moon.shadow.mapSize.set(2048,2048);Object.assign(moon.shadow.camera,{left:-13,right:13,top:12,bottom:-5,near:1,far:50});moon.shadow.bias=-.0004;
 scene.add(moon);
 const fireLights=[],roomLights=[];
 buildHouse(root);furnish(root,fireLights);
 for(const id of [...Object.keys(WALL),'dach']){
  const fy=id==='dach'?Y(240):floorY(id),ty=id==='dach'?Y(240)+2:topY(id);
  const pl=new THREE.PointLight(0xffc98a,id==='keller'||id==='kellertreppe'?3:5,7,1.6);pl.position.set(id==='dach'?0:midX(id),ty-.35,.9);scene.add(pl);roomLights.push(pl);
 }
 // Mond und Sterne
 sph(scene,1.4,mat('#fff4d6',{e:'#fff4d6',ei:1.4}),13,13,-28).castShadow=false;
 {const n=400,p=new Float32Array(n*3);for(let i=0;i<n;i++){p[i*3]=(Math.random()-.5)*120;p[i*3+1]=4+Math.random()*40;p[i*3+2]=-40-Math.random()*10}
  const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.BufferAttribute(p,3));
  scene.add(new THREE.Points(gg,new THREE.PointsMaterial({color:0xffffff,size:1.6,sizeAttenuation:false})));}
 // Schneefall
 const NS=900,sp=new Float32Array(NS*3);for(let i=0;i<NS;i++){sp[i*3]=(Math.random()-.5)*30;sp[i*3+1]=-2+Math.random()*14;sp[i*3+2]=-6+Math.random()*16}
 const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));
 scene.add(new THREE.Points(sg,new THREE.PointsMaterial({color:0xffffff,size:.07,transparent:true,opacity:.85,depthWrite:false})));

 const loot=makeLoot(root);
 // Fallen: farbige Scheibe + Schild
 const traps={};const by={};
 (opts.traps||[]).forEach(t=>(by[t.room]=by[t.room]||[]).push(t));
 for(const [rid,list] of Object.entries(by)){
  const a=x0(rid)+.8,b=x1(rid)-.8,fy=rid==='dach'?Y(240):floorY(rid);
  list.forEach((t,i)=>{
   const x=list.length===1?(a+b)/2:a+(b-a)*i/(list.length-1),z=ZF-.55-(i%2)*.35;
   const g=group(root,x,fy,z);
   const disc=cyl(g,.26,.3,.06,mat(opts.color,{unique:true,e:opts.color,ei:.35}),0,.03,0,24);
   const lb=label(TRAP[t.type].s,opts.color);lb.position.set(0,.42,0);g.add(lb);
   traps[t.id]={g,disc,lb,uses:TRAP[t.type].u,type:t.type};
  });
 }

 // Einbrecher
 const burg={};
 for(const id of ['bruno','ferdi']){const b=makeBurglar(id);b.position.set(id==='bruno'?-12:12,0,1.2);scene.add(b);burg[id]=b}

 // ---------- Animation ----------
 const tweens=new Set();
 function tween(ms,fn){return new Promise(res=>{if(ms<=0){fn(1);return res()}tweens.add({t0:performance.now(),ms,fn,res})})}
 const ease=k=>k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
 const camGoal={pos:new THREE.Vector3(),look:new THREE.Vector3()},camLook=new THREE.Vector3();
 function focus(rid){
  if(!rid){camGoal.pos.set(0,3.4,19.5);camGoal.look.set(0,2.3,0);return}
  const fy=rid==='dach'?Y(240):floorY(rid),x=midX(rid);
  camGoal.pos.set(x*.75,fy+2.9,12);camGoal.look.set(x*.95,fy+1.1,0);
 }
 focus(null);camera.position.copy(camGoal.pos);camLook.copy(camGoal.look);
 let shake=0,camRate=2.2,camManual=false,frames=0,checked=false,born=performance.now(),running=true,last=performance.now();
 function resize(){const w=container.clientWidth||800,h=Math.round(w*.62);renderer.setSize(w,h,false);if(composer){composer.setPixelRatio(renderer.getPixelRatio());composer.setSize(w,h)}camera.aspect=w/h;camera.updateProjectionMatrix()}
 resize();window.addEventListener('resize',resize);
 function frame(now){
  if(!running)return;
  const dt=Math.min(.05,(now-last)/1000);last=now;
  for(const f of fx)if(f.update(dt,now)===false)fx.delete(f);
  for(const t of tweens){const k=Math.min(1,(now-t.t0)/t.ms);t.fn(k);if(k>=1){tweens.delete(t);t.res()}}
  const p=sg.attributes.position.array;for(let i=1;i<p.length;i+=3){p[i]-=dt*.7;if(p[i]<-2.5)p[i]=12}sg.attributes.position.needsUpdate=true;
  fireLights.forEach((l,i)=>l.intensity=3.5+Math.sin(now*.013+i)*.8+Math.random()*.6);
  if(!camManual){const a=1-Math.exp(-dt*camRate);camera.position.lerp(camGoal.pos,a);camLook.lerp(camGoal.look,a)}
  const sx=shake>0?(Math.random()-.5)*shake:0,sy=shake>0?(Math.random()-.5)*shake:0;shake=Math.max(0,shake-dt*.8);
  camera.position.x+=sx;camera.position.y+=sy;
  camera.lookAt(camLook);
  for(const b of Object.values(burg)){const u=b.userData;if(!u.walking&&!u.anim){u.legs.forEach(l=>l.rotation.x*=.85);u.body.position.y*=.85}}
  if(composer)composer.render();else renderer.render(scene,camera);
  // Tempo messen (Sekunde 1 bis 4): unter 28 Bildern pro Sekunde Effekte abschalten
  const age=now-born;
  if(age>1000&&age<4000)frames++;
  else if(age>=4000&&!checked){checked=true;if(frames/3<28&&!lowFx&&FX!=='hoch'){lowFx=true;composer=null;renderer.setPixelRatio(1);resize();console.info('3D: Effekte reduziert ('+Math.round(frames/3)+' fps)')}}
  requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame);

 function screenPos(v){const p=v.clone().project(camera),r=renderer.domElement.getBoundingClientRect(),c=container.getBoundingClientRect();
  return{x:(p.x+1)/2*r.width+(r.left-c.left),y:(1-p.y)/2*r.height+(r.top-c.top)}}
 function pop(text,color,obj,dy=2){
  const v=new THREE.Vector3();obj.getWorldPosition(v);v.y+=dy;const s=screenPos(v);
  const cw=container.clientWidth,ch=renderer.domElement.clientHeight;s.x=Math.max(90,Math.min(cw-90,s.x));s.y=Math.max(34,Math.min(ch-30,s.y));
  const el=document.createElement('div');el.className='pop3d';el.textContent=text;el.style.color=color;el.style.left=s.x+'px';el.style.top=s.y+'px';
  overlay.appendChild(el);setTimeout(()=>el.remove(),1300);
 }
 function standPoint(id,rid){
  const off=id==='bruno'?-.45:.45,fy=rid==='dach'?Y(240):floorY(rid);
  let x=X(ROOMS[rid].c[0])+off;
  if(rid==='dach')x=.6+off;
  return new THREE.Vector3(x,fy,1.1);
 }
 async function walkTo(id,target,ms){
  const b=burg[id],u=b.userData,from=b.position.clone(),dx=target.x-from.x,dz=target.z-from.z;
  if(ms>0&&(Math.abs(dx)>.01||Math.abs(dz)>.01))b.rotation.y=Math.atan2(dx,dz);
  const climb=Math.abs(target.y-from.y)>.5;
  u.walking=true;
  await tween(ms,k=>{const e=ease(k);b.position.lerpVectors(from,target,e);
   if(ms>0){b.position.y+=Math.sin(Math.PI*k)*(climb?.9:.12);const sw=Math.sin(k*ms/60);u.legs[0].rotation.x=sw*.6;u.legs[1].rotation.x=-sw*.6;u.body.position.y=Math.abs(Math.sin(k*ms/60))*.05}});
  u.walking=false;
  // leicht schräg stehen, damit der Sack zu sehen ist
  const r0=b.rotation.y,r1=id==='bruno'?.75:-.75;
  if(ms>0)await tween(Math.min(300,ms/3),k=>{b.rotation.y=r0+(r1-r0)*k});else b.rotation.y=r1;
 }

 // ---------- Effekte: Partikel, Sterne, Fallen-Animationen ----------
 const fx=new Set();
 const V=(x,y,z)=>new THREE.Vector3(x,y,z);
 function temp(obj){root.add(obj);return obj}
 function drop(obj){if(obj&&obj.parent)obj.parent.remove(obj)}
 function burst(at,o={}){
  const n=o.n??14,floor=o.floor??at.y,life=o.life??1.1,shape=o.shape||'box';
  for(let i=0;i<n;i++){
   const c=Array.isArray(o.color)?o.color[i%o.color.length]:(o.color||'#fff');
   const s=(o.size??.06)*(.6+Math.random()*.8);
   const geo=shape==='sphere'?new THREE.SphereGeometry(s,8,6):shape==='flat'?new THREE.PlaneGeometry(s*1.6,s*.7):shape==='tetra'?new THREE.TetrahedronGeometry(s):new THREE.BoxGeometry(s,s,s);
   const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:c,roughness:.5,metalness:o.metal??0,emissive:o.glow?c:0x000000,emissiveIntensity:o.glow?1.2:0,transparent:true,side:THREE.DoubleSide}));
   m.position.copy(at);temp(m);
   const a=Math.random()*Math.PI*2,sp=(o.speed??2)*(.4+Math.random()*.8);
   const v=V(Math.cos(a)*sp,(o.up??2)*(.5+Math.random()*.7),Math.sin(a)*sp*.6);
   const spin=V(Math.random()*8,Math.random()*8,Math.random()*8);
   let t=0;const grav=o.grav??7,drag=o.drag??0,flutter=o.flutter||0;
   fx.add({update(dt){
    t+=dt;v.y-=grav*dt;v.multiplyScalar(1-drag*dt);
    m.position.addScaledVector(v,dt);
    if(flutter)m.position.x+=Math.sin(t*7+i)*flutter*dt;
    if(m.position.y<floor){m.position.y=floor;v.y*=-.3;v.x*=.6;v.z*=.6}
    m.rotation.x+=spin.x*dt;m.rotation.y+=spin.y*dt;m.rotation.z+=spin.z*dt;
    if(o.grow)m.scale.setScalar(1+t*o.grow);
    m.material.opacity=Math.min(1,(life-t)/(life*.35));
    if(t>=life){drop(m);m.geometry.dispose();m.material.dispose();return false}
   }});
  }
 }
 function headPos(b){const u=b.userData;return b.position.clone().add(V(0,1.25*u.sc,0))}
 function stars(b,dur=1800){
  const g=new THREE.Group(),m=mat('#ffd34d',{e:'#ffd34d',ei:2});
  for(let i=0;i<5;i++){const s=new THREE.Mesh(new THREE.OctahedronGeometry(.07),m);s.position.set(Math.cos(i/5*Math.PI*2)*.28,0,Math.sin(i/5*Math.PI*2)*.28);g.add(s)}
  temp(g);let t=0;
  fx.add({update(dt){t+=dt*1000;g.position.copy(headPos(b)).add(V(0,.32,0));g.rotation.y+=dt*6;if(t>dur){drop(g);return false}}});
 }
 function flash(u,color='#ff3030'){const m=u.coat,e0=m.emissive.clone();m.emissive.set(color);m.emissiveIntensity=.8;setTimeout(()=>{m.emissive.copy(e0);m.emissiveIntensity=1},180)}
 // Bleibende Spuren am Einbrecher
 function feathers(u){
  if(u.feathered)return;u.feathered=true;u.coat.color.set('#ece8df');
  const fm=mat('#ffffff');
  for(let i=0;i<14;i++){const a=i*2.4,y=(.55+(i%5)*.12)*u.sc,f=new THREE.Mesh(new THREE.PlaneGeometry(.12,.05),fm);
   f.material.side=THREE.DoubleSide;f.position.set(Math.cos(a)*.27*u.sc,y,Math.sin(a)*.27*u.sc);f.rotation.set(Math.random()*3,a,Math.random()*3);u.body.add(f)}
 }
 function paint(u){u.coat.color.set(['#3db8ff','#ff5fa2','#7ee26a'][Math.floor(Math.random()*3)])}
 function lightsOn(u){
  if(u.lit)return;u.lit=true;const cols=['#ff4d4d','#ffd34d','#4dd2ff','#7dff8a','#ff7eb6'],bulbs=[];
  for(let i=0;i<10;i++){const a=i/10*Math.PI*2,y=(.7+Math.sin(a*2)*.12)*u.sc,bm=new THREE.Mesh(new THREE.SphereGeometry(.035,8,6),new THREE.MeshStandardMaterial({color:cols[i%5],emissive:cols[i%5],emissiveIntensity:2}));
   bm.position.set(Math.cos(a)*.3*u.sc,y,Math.sin(a)*.3*u.sc);u.body.add(bm);bulbs.push(bm)}
  let t=0;fx.add({update(dt){t+=dt;bulbs.forEach((bm,i)=>bm.material.emissiveIntensity=(Math.sin(t*6+i*1.7)>0)?2.5:.2);if(!running)return false}});
 }
 const PERSIST={kleister:feathers,eimer:paint,licht:lightsOn};

 // Jede Animation bekommt c={b,u,home,ms,dmg,impact} und muss den Einbrecher am Ende wieder aufrichten.
 const T=(c,f,fn)=>tween(c.ms*f,fn);
 const fall=(c,f,dir=-1)=>T(c,f,k=>{c.u.body.rotation.x=dir*Math.sin(Math.PI*k)*1.2});
 const ANIM={
  async murmel(c){
   const ms=[];for(let i=0;i<14;i++){const m=sph(root,.05,mat(['#6ec6ff','#ff7eb6','#7ee26a','#f3b23a'][i%4],{m:.3,r:.2}),c.home.x+(Math.random()-.5)*.3,c.home.y+.05,c.home.z+(Math.random()-.5)*.3);ms.push([m,Math.random()*Math.PI*2])}
   await T(c,.35,k=>{ms.forEach(([m,a])=>{m.position.x+=Math.cos(a)*.03;m.position.z+=Math.sin(a)*.015});c.u.body.rotation.z=Math.sin(k*Math.PI*8)*.35;c.u.legs.forEach((l,i)=>l.rotation.x=Math.sin(k*30+i*3)*.9);c.b.position.x=c.home.x-Math.sin(k*Math.PI*3)*.25});
   c.impact();await fall(c,.4);ms.forEach(([m])=>drop(m));
  },
  async auto(c){
   const cars=[];for(let i=0;i<3;i++){const g=temp(new THREE.Group());box(g,.22,.08,.12,mat(['#e2323a','#3d6bd8','#f3b23a'][i]),0,.06,0);box(g,.12,.06,.1,mat('#dfe6ea',{m:.5}),-.02,.12,0);
    for(const x of [-.07,.07])for(const z of [-.06,.06])cyl(g,.03,.03,.02,mat('#111'),x,.03,z).rotation.x=Math.PI/2;g.position.set(c.home.x-1.4,c.home.y,c.home.z+(i-1)*.2);cars.push(g)}
   await T(c,.3,k=>cars.forEach(g=>g.position.x=c.home.x-1.4+k*1.4));
   await T(c,.35,k=>{c.b.position.x=c.home.x+k*1.1;cars.forEach(g=>g.position.x=c.home.x+k*1.1);c.u.body.rotation.z=-k*.5});
   c.impact();stars(c.b);await T(c,.35,k=>{c.b.position.x=c.home.x+1.1*(1-k);c.u.body.rotation.z=-.5*(1-k)});cars.forEach(drop);
  },
  async licht(c){
   const ring=temp(new THREE.Group());const cols=['#ff4d4d','#ffd34d','#4dd2ff','#7dff8a'];
   for(let i=0;i<12;i++){const a=i/12*Math.PI*2;const s=new THREE.Mesh(new THREE.SphereGeometry(.04,8,6),new THREE.MeshStandardMaterial({color:cols[i%4],emissive:cols[i%4],emissiveIntensity:2}));s.position.set(Math.cos(a)*.38,0,Math.sin(a)*.38);ring.add(s)}
   ring.position.copy(c.home);
   await T(c,.5,k=>{ring.position.y=c.home.y+k*1.1*c.u.sc;ring.rotation.y+=.3;ring.scale.setScalar(1.3-k*.4);c.u.body.rotation.y=Math.sin(k*20)*.4});
   c.impact();drop(ring);lightsOn(c.u);await T(c,.4,k=>{c.u.body.rotation.z=Math.sin(k*Math.PI*6)*.3*(1-k);c.u.body.rotation.y=0});
  },
  async kugel(c){
   burst(c.home.clone().add(V(0,.05,0)),{n:24,color:['#e2323a','#f3b23a','#6ec6ff','#e8e8e8'],shape:'tetra',size:.06,speed:1.4,up:1.6,metal:.6,life:1.3});
   c.impact();
   for(let j=0;j<3;j++)await T(c,.18,k=>{c.b.position.y=c.home.y+Math.sin(Math.PI*k)*.45;c.u.legs[j%2].rotation.x=-Math.sin(Math.PI*k)*1.2});
   await T(c,.2,()=>{});
  },
  async eis(c){
   const ice=box(root,1.2,.02,.9,mat('#bfe8ff',{r:.05,m:.2,t:true,op:.75}),c.home.x,c.home.y+.02,c.home.z,false);
   await T(c,.45,k=>{c.b.rotation.y=k*Math.PI*4;c.b.position.y=c.home.y+Math.sin(Math.PI*k)*.9});
   c.impact();burst(c.home.clone().add(V(0,.05,0)),{n:12,color:'#ffffff',size:.04,speed:1.2,up:1,life:.8});
   await T(c,.35,k=>{c.u.body.rotation.x=Math.sin(Math.PI*k)*.9;c.u.body.position.y=-Math.sin(Math.PI*k)*.35});drop(ice);
  },
  async rechen(c){
   const g=temp(new THREE.Group());g.position.set(c.home.x+.15,c.home.y+.03,c.home.z+.45);
   const piv=new THREE.Group();g.add(piv);box(piv,.04,.04,1.1,mat('#b98a5a'),0,0,-.55);box(piv,.4,.03,.06,mat('#777',{m:.5}),0,0,0);
   piv.rotation.x=0;await T(c,.15,()=>{});
   await T(c,.15,k=>{piv.rotation.x=k*1.35});c.impact();stars(c.b,2000);
   await T(c,.5,k=>{c.u.body.rotation.x=-Math.sin(Math.PI*k)*.6;piv.rotation.x=1.35*(1-k)});drop(g);
  },
  async bombe(c){
   const h=headPos(c.b),bal=sph(root,.18,mat('#4da3ff',{r:.2,m:.1,t:true,op:.85}),h.x,h.y+4,h.z);bal.scale.set(1,1.2,1);
   await T(c,.35,k=>{bal.position.y=h.y+4-k*k*4});drop(bal);c.impact();
   burst(h,{n:28,color:['#4da3ff','#bfe8ff'],shape:'sphere',size:.05,speed:1.6,up:2,life:1,floor:c.home.y});
   const m=c.u.coat,c0=m.color.clone();m.color.lerp(new THREE.Color('#5a8fd8'),.5);
   await T(c,.55,k=>{c.u.body.position.x=Math.sin(k*90)*.03});m.color.copy(c0);c.u.body.position.x=0;
  },
  async kata(c){
   const from=c.tr.g.position.clone().add(V(0,.3,0)),to=headPos(c.b);
   const sb=sph(root,.13,mat('#ffffff',{r:.6}),from.x,from.y,from.z);
   const arm=box(root,.06,.5,.06,mat('#b98a5a'),from.x,from.y+.2,from.z);
   await T(c,.12,k=>{arm.rotation.z=-k*1.3});
   await T(c,.35,k=>{sb.position.lerpVectors(from,to,k);sb.position.y+=Math.sin(Math.PI*k)*1.2});drop(sb);
   c.impact();burst(to,{n:22,color:'#ffffff',size:.06,speed:1.5,up:1.2,life:.9,floor:c.home.y});
   await T(c,.45,k=>{c.u.body.rotation.x=-Math.sin(Math.PI*k)*.7;c.b.position.z=c.home.z-Math.sin(Math.PI*k)*.3;arm.rotation.z=-1.3*(1-k)});drop(arm);
  },
  async klinke(c){
   const hand=c.b.position.clone().add(V(.35*c.u.sc,.95*c.u.sc,.1));
   const k0=cyl(root,.035,.035,.18,mat('#ff3a1a',{e:'#ff3a1a',ei:3}),hand.x,hand.y,hand.z);k0.rotation.z=Math.PI/2;
   await T(c,.2,()=>{});c.impact();drop(k0);
   burst(hand,{n:16,color:['#9a9a9a','#cfcfcf'],shape:'sphere',size:.06,speed:.3,up:.9,grav:-.6,drag:1.5,grow:1.5,life:1.4});
   for(let j=0;j<3;j++)await T(c,.18,k=>{c.b.position.y=c.home.y+Math.sin(Math.PI*k)*.35;c.u.body.rotation.z=Math.sin(k*Math.PI*4)*.2});
   await T(c,.2,()=>{});
  },
  async kleister(c){
   const goo=cyl(root,.6,.6,.03,mat('#c9e08a',{r:.15,m:.1}),c.home.x,c.home.y+.02,c.home.z,24);goo.castShadow=false;
   await T(c,.2,k=>{c.u.body.position.y=-k*.12});
   c.impact();feathers(c.u);
   burst(headPos(c.b).add(V(0,.6,0)),{n:26,color:'#ffffff',shape:'flat',size:.08,speed:.6,up:.4,grav:.9,drag:1.2,flutter:1.5,life:1.8,floor:c.home.y});
   await T(c,.6,k=>{c.u.body.rotation.z=Math.sin(k*Math.PI*4)*.15;c.u.body.position.y=-.12*(1-k)});drop(goo);
  },
  async maus(c){
   const traps=[];for(let i=0;i<6;i++){const a=i/6*Math.PI*2,g=temp(new THREE.Group());g.position.set(c.home.x+Math.cos(a)*.35,c.home.y+.01,c.home.z+Math.sin(a)*.25);
    box(g,.16,.02,.1,mat('#c9a14a'),0,.01,0);const bar=new THREE.Group();bar.position.set(-.07,.03,0);g.add(bar);box(bar,.14,.015,.015,mat('#999',{m:.7}),.07,0,0);traps.push(bar)}
   for(let j=0;j<3;j++){await T(c,.12,k=>{traps.forEach((b,i)=>{if(i%3===j)b.rotation.z=-k*2.9})});c.b.position.y=c.home.y;if(j===1)c.impact();
    await T(c,.13,k=>{c.b.position.y=c.home.y+Math.sin(Math.PI*k)*.4;c.u.legs[j%2].rotation.x=Math.sin(Math.PI*k)})}
   await T(c,.25,()=>{});traps.forEach(b=>drop(b.parent));
  },
  async brot(c){
   const h=headPos(c.b),loaf=box(root,.35,.22,.22,mat('#4a2a18',{r:.9}),h.x,h.y+3,h.z);
   for(let i=0;i<5;i++)sph(loaf,.03,mat(['#e2323a','#7ee26a','#f3b23a'][i%3]),-.12+i*.06,.1,.11);
   await T(c,.3,k=>{loaf.position.y=h.y+3-k*k*3+.1;loaf.rotation.z=k*3});c.impact();stars(c.b,2200);
   await T(c,.25,k=>{c.u.body.scale.y=1-k*.45;loaf.position.y=h.y+.1-k*.55*c.u.sc});
   await T(c,.25,()=>{});await T(c,.2,k=>{c.u.body.scale.y=.55+k*.45;loaf.position.x=h.x+k*.6;loaf.position.y=c.home.y+.1});drop(loaf);
  },
  async eisen(c){
   const top=headPos(c.b).add(V(-1.4,1.4,0)),piv=temp(new THREE.Group());piv.position.copy(top);
   const str=box(piv,.01,1.9,.01,mat('#ddd'),0,-.95,0,false);const ir=new THREE.Group();ir.position.set(0,-1.95,0);piv.add(ir);
   box(ir,.32,.12,.16,mat('#9aa6ae',{m:.8,r:.25}),0,0,0);box(ir,.18,.08,.04,mat('#333'),0,.1,0);
   piv.rotation.z=-1.2;await T(c,.35,k=>{piv.rotation.z=-1.2+k*1.95});c.impact();stars(c.b,2000);
   await T(c,.4,k=>{piv.rotation.z=.75-k*1.4;c.u.body.rotation.z=-Math.sin(Math.PI*k)*.6});drop(piv);
  },
  async eimer(c){
   const top=headPos(c.b).add(V(1.4,1.4,0)),piv=temp(new THREE.Group());piv.position.copy(top);
   box(piv,.01,1.9,.01,mat('#ddd'),0,-.95,0,false);const bk=cyl(piv,.16,.13,.28,mat('#cfd6dc',{m:.6,r:.3}),0,-2,0);
   piv.rotation.z=1.2;await T(c,.3,k=>{piv.rotation.z=1.2-k*1.95});c.impact();paint(c.u);
   burst(headPos(c.b),{n:24,color:c.u.coat.color.getStyle(),shape:'sphere',size:.06,speed:1.4,up:1.5,life:1.1,floor:c.home.y});
   await T(c,.5,k=>{piv.rotation.z=-.75+k*1.3;c.u.body.rotation.x=Math.sin(Math.PI*k)*1.3;c.b.position.y=c.home.y-Math.sin(Math.PI*k)*.2});drop(piv);
  },
  async rodel(c){
   const sled=temp(new THREE.Group());box(sled,.7,.06,.32,mat('#b0402a'),0,.16,0);for(const z of [-.14,.14]){box(sled,.8,.03,.03,mat('#999',{m:.7}),0,.04,z);box(sled,.03,.14,.03,mat('#999',{m:.7}),-.25,.1,z);box(sled,.03,.14,.03,mat('#999',{m:.7}),.25,.1,z)}
   sled.position.copy(c.home);await T(c,.12,k=>{c.b.position.y=c.home.y+k*.15;c.u.legs.forEach(l=>l.rotation.x=-k*1.4)});
   await T(c,.4,k=>{const dx=-k*k*1.6;sled.position.x=c.home.x+dx;c.b.position.x=c.home.x+dx;c.b.rotation.y=-Math.PI/2*k});
   c.impact();stars(c.b);burst(c.b.position.clone().add(V(-.3,.2,0)),{n:12,color:'#ffffff',size:.05,speed:1,up:1,life:.8});
   await T(c,.35,k=>{c.b.position.x=c.home.x-1.6*(1-k);c.b.position.y=c.home.y+.15*(1-k);c.u.legs.forEach(l=>l.rotation.x=-1.4*(1-k));sled.visible=k<.2});drop(sled);
  },
  async bowl(c){
   const from=c.home.clone().add(V(2.2,.17,.1)),ball=sph(root,.17,mat('#1d2b6b',{m:.3,r:.15}),from.x,from.y,from.z);
   for(const [x,y] of [[-.05,.08],[.04,.1],[0,.03]])sph(ball,.025,mat('#000'),x,y,.15);
   await T(c,.35,k=>{ball.position.x=from.x-k*2.2;ball.position.y=from.y+Math.abs(Math.sin(k*Math.PI*3))*.12;ball.rotation.z+=.35});
   c.impact();stars(c.b,2000);
   await T(c,.45,k=>{c.u.body.rotation.x=-k*Math.PI*2;c.b.position.y=c.home.y+Math.sin(Math.PI*k)*.7;ball.position.x=c.home.x-k*1.6});drop(ball);
  },
  async generic(c){c.impact();await T(c,.5,k=>{c.u.body.rotation.z=Math.sin(k*Math.PI*6)*.3*(1-k)})}
 };

 // ---------- Joker vom Handy ----------
 async function closeUp(b,fn){
  const home=b.position.clone(),pg=camGoal.pos.clone(),lg=camGoal.look.clone();
  camRate=5.5;camGoal.pos.set(home.x,home.y+1.9,home.z+5.2);camGoal.look.set(home.x,home.y+.85,home.z);
  b.userData.anim=true;
  try{await fn(home)}catch(e){console.error(e)}
  camGoal.pos.copy(pg);camGoal.look.copy(lg);camRate=2.2;b.userData.anim=false;
 }
 function makeDog(){
  const g=new THREE.Group(),fur=mat('#8a5a32',{r:.9}),dark=mat('#3b2414',{r:.9});
  box(g,.5,.24,.22,fur,0,.32,0);box(g,.24,.2,.2,fur,.32,.48,0);box(g,.12,.09,.12,dark,.47,.44,0);
  for(const z of [-.08,.08]){box(g,.05,.12,.06,dark,.3,.6,z);sph(g,.025,mat('#111'),.44,.53,z*.7)}
  for(const [x,z] of [[-.18,-.08],[-.18,.08],[.18,-.08],[.18,.08]])box(g,.07,.22,.07,fur,x,.11,z);
  const tail=box(g,.2,.05,.05,fur,-.32,.42,0);tail.rotation.z=.7;g.userData.tail=tail;
  const collar=box(g,.04,.06,.22,mat('#e2323a'),.22,.45,0);collar.castShadow=false;
  return g;
 }

 return{
  // Licht an: alle Zimmer gleissend hell, die Einbrecher zucken zusammen
  async lights(ms){
   const base=roomLights.map(l=>({i:l.intensity,c:l.color.clone()})),white=new THREE.Color('#fff6e0');
   focus(null);shake=.15;
   const ex0=renderer.toneMappingExposure;
   await tween(ms*.12,k=>{renderer.toneMappingExposure=ex0*(1+k*.4);roomLights.forEach((l,i)=>{l.intensity=base[i].i*(1+k*2.5);l.color.copy(base[i].c).lerp(white,k*.6)})});
   await tween(ms*.5,()=>{});
   await tween(ms*.38,k=>{renderer.toneMappingExposure=ex0*(1.4-k*.4);roomLights.forEach((l,i)=>{l.intensity=base[i].i*(3.5-k*2.5);l.color.copy(base[i].c).lerp(white,.6*(1-k))})});
   renderer.toneMappingExposure=ex0;
  },
  // Treffer durch einen Joker: zusammenzucken und Schaden anzeigen
  async jolt(id,dmg,ms){
   const b=burg[id],u=b.userData;if(!b.visible)return;
   flash(u,'#ffffff');if(ms>0){pop('−'+dmg,opts.color,b,2.1);stars(b,1200)}
   const y0=b.position.y;
   await tween(ms,k=>{b.position.y=y0+Math.sin(Math.PI*Math.min(1,k*2))*.45;u.body.rotation.z=Math.sin(k*Math.PI*6)*.25*(1-k)});
   b.position.y=y0;u.body.rotation.z=0;
  },
  // Hund bellt: taucht neben dem Einbrecher auf, der springt erschrocken zurück
  async dog(id,ms){
   const b=burg[id],u=b.userData;if(ms<=0||!b.visible)return;
   await closeUp(b,async home=>{
    const d=makeDog(),dir=b.position.x<0?1:-1;root.add(d);
    d.position.set(home.x+dir*1.8,home.y,home.z+.25);d.rotation.y=dir>0?Math.PI:0;
    await tween(ms*.25,k=>{d.position.x=home.x+dir*(1.8-k*.9);d.position.y=home.y+Math.abs(Math.sin(k*Math.PI*3))*.08});
    for(let j=0;j<2;j++){
     pop('WAU!','#ffd34d',d,.9);
     await tween(ms*.15,k=>{d.rotation.z=Math.sin(Math.PI*k)*.25*(dir>0?1:-1);d.userData.tail.rotation.y=Math.sin(k*30)*.8;u.body.rotation.x=-Math.sin(Math.PI*k)*.35;b.position.y=home.y+Math.sin(Math.PI*k)*.35})
    }
    await tween(ms*.3,k=>{b.position.x=home.x-dir*k*.5;d.userData.tail.rotation.y=Math.sin(k*40)*.8});
    await tween(ms*.15,k=>{d.position.y=home.y-k*.6;d.scale.setScalar(1-k)});drop(d);
    b.position.copy(home);u.body.rotation.set(0,0,0);
   });
  },
  // Tür zuknallen: eine Tür schwingt dem Einbrecher an den Kopf
  async door(id,ms){
   const b=burg[id],u=b.userData;if(ms<=0||!b.visible)return;
   await closeUp(b,async home=>{
    const dir=b.position.x<0?1:-1,piv=temp(new THREE.Group());piv.position.set(home.x+dir*.95,home.y,home.z-.25);
    const panel=box(piv,.07,1.9,.85,mat('#7a4a2c',{r:.7,unique:true,t:true}),0,.95,.42);
    sph(piv,.05,mat('#f3b23a',{m:.8,r:.3}),dir*-.06,.95,.75);
    for(const y of [.5,1.4])box(panel,.02,.5,.6,mat('#6a3e24',{r:.8}),-dir*.04,y-.95,0);
    piv.rotation.y=dir*1.4;
    await tween(ms*.25,()=>{});
    await tween(ms*.18,k=>{piv.rotation.y=dir*1.4*(1-k*k)});
    shake=.45;stars(b,1600);pop('RUMMS!','#ff9a9a',b,2.5);
    await tween(ms*.4,k=>{u.body.rotation.x=-Math.sin(Math.PI*k)*.9;b.position.x=home.x-dir*Math.sin(Math.PI*k)*.4});
    await tween(ms*.17,k=>{piv.rotation.y=dir*k*1.2;panel.material.opacity=1-k});drop(piv);
    b.position.copy(home);u.body.rotation.set(0,0,0);
   });
  },
  // Hund war schon da, aber es gibt kein Zimmer zum Zurückweichen: Einbrecher zögert
  async hesitate(id,ms){
   const b=burg[id],u=b.userData;if(!b.visible)return;
   if(ms>0)pop('?!','#ffd34d',b,2.1);
   await tween(ms,k=>{u.body.rotation.y=Math.sin(k*Math.PI*4)*.5});u.body.rotation.y=0;
  },
  // Kamerafahrt zum Auftakt: von schräg oben links um das Haus herum nach vorne
  async intro(ms){
   if(ms<=0)return;
   camManual=true;
   const hidden=Object.values(burg).filter(b=>b.visible);hidden.forEach(b=>b.visible=false);
   const lf=new THREE.Vector3(-1.2,4.2,0),lt=new THREE.Vector3(0,2.3,0);
   await tween(ms,k=>{const e=ease(k),a=-1.05*(1-e),r=26-6.5*e,h=11-7.6*e;
    camera.position.set(Math.sin(a)*r,h,Math.cos(a)*r);camLook.lerpVectors(lf,lt,e)});
   focus(null);camera.position.copy(camGoal.pos);camLook.copy(camGoal.look);camManual=false;
   hidden.forEach(b=>b.visible=true);
  },
  start(id,side){burg[id].position.set(side<0?-12:12,0,1.2);burg[id].rotation.set(0,0,0);burg[id].visible=true;burg[id].userData.lootN=0;burg[id].userData.sack.scale.setScalar(.55)},
  focus,
  async enter(id,rid,ms){focus(rid);await walkTo(id,standPoint(id,rid),ms)},
  async hit(id,trapId,dmg,ms,onImpact){
   const tr=traps[trapId],b=burg[id],u=b.userData,type=tr?tr.type:null;
   if(tr){tr.uses--;const g=tr.g;tween(ms*.4,k=>{g.scale.setScalar(1+Math.sin(Math.PI*k)*.6)});
    if(tr.uses<=0){tr.lb.material.opacity=.35;tr.disc.material.emissiveIntensity=0;tr.disc.material.color.multiplyScalar(.45)}}
   if(ms<=0){if(PERSIST[type])PERSIST[type](u);onImpact&&onImpact();return}
   const home=b.position.clone(),rotY=b.rotation.y;let hitDone=false;
   const c={b,u,tr,ms,dmg,home,impact(){if(hitDone)return;hitDone=true;shake=.3;flash(u);pop('−'+dmg,opts.color,b,2.1);onImpact&&onImpact()}};
   u.anim=true;
   // Nahaufnahme für die Dauer der Animation
   const pg=camGoal.pos.clone(),lg=camGoal.look.clone();
   camRate=5.5;camGoal.pos.set(home.x,home.y+1.9,home.z+5.2);camGoal.look.set(home.x,home.y+.85,home.z);
   try{await (ANIM[type]||ANIM.generic)(c)}catch(e){console.error(e)}
   camGoal.pos.copy(pg);camGoal.look.copy(lg);camRate=2.2;
   c.impact();
   b.position.copy(home);b.rotation.y=rotY;u.body.rotation.set(0,0,0);u.body.position.set(0,0,0);u.body.scale.set(1,1,1);u.legs.forEach(l=>l.rotation.x=0);
   u.anim=false;
  },
  async grab(id,item,ms){
   const obj=loot[item],b=burg[id],u=b.userData;
   if(obj&&obj.visible){
    const from=obj.position.clone(),fs=obj.scale.clone(),to=new THREE.Vector3();u.sack.getWorldPosition(to);
    if(ms>0)pop(window.HOUSE&&HOUSE.ICON?HOUSE.ICON[item]+' in den Sack':'in den Sack','#f3b23a',b,1.9);
    await tween(ms*.8,k=>{const e=ease(k);obj.position.lerpVectors(from,to,e);obj.position.y+=Math.sin(Math.PI*k)*.8;obj.scale.copy(fs).multiplyScalar(1-e*.9)});
    obj.visible=false;
   }
   u.lootN++;const s0=u.sack.scale.x,s1=Math.min(1.6,.55+u.lootN*.28);
   await tween(ms*.3,k=>u.sack.scale.setScalar(s0+(s1-s0)*k));
  },
  async out(id,ms){
   const b=burg[id],u=b.userData;
   // Sack fällt: Beute gerettet
   if(u.lootN>0){const w=new THREE.Vector3();u.sack.getWorldPosition(w);const s=u.sack;u.body.remove(s);root.add(s);s.position.copy(w);
    const fy=b.position.y;tween(ms*.6,k=>{s.position.y=w.y+(fy+.25-w.y)*k});
    s.children[0].material=mat('#c99a40',{e:'#f3b23a',ei:.5});if(ms>0)setTimeout(()=>pop('Beute gerettet!','#7ee2a6',s,.9),ms*.5)}
   await tween(ms*.6,k=>{u.body.rotation.x=-k*Math.PI/2*.95;u.body.position.y=k*.15});
   const side=b.position.x<0?-12:12;
   await walkTo(id,new THREE.Vector3(side,0,1.6),ms*1.4);
   b.visible=false;focus(null);
  },
  async win(id,ms){
   const b=burg[id];if(ms>0)pop('Mit Beute entkommen!','#ff9a9a',b,2.1);
   await tween(ms*.3,()=>{});
   const side=b.position.x<0?-12:12;
   await walkTo(id,new THREE.Vector3(side,0,1.4),ms*1.2);
   b.visible=false;focus(null);
  },
  dispose(){running=false;window.removeEventListener('resize',resize);renderer.dispose();renderer.forceContextLoss&&renderer.forceContextLoss();container.innerHTML=''}
 };
}

window.HOUSE3D={create};
