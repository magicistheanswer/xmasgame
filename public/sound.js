// Klänge und Musik, direkt im Browser erzeugt (Web Audio, keine Dateien, keine Lizenzfragen).
// window.SFX.play(name), SFX.trapStart(type), SFX.trapHit(type), SFX.music(true/false), SFX.setOn(bool)
window.SFX=(function(){
 let ctx=null,master=null,sfxBus=null,musicBus=null,noiseBuf=null,on=false;
 function ac(){
  if(!ctx){
   const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;
   ctx=new AC();master=ctx.createGain();master.gain.value=.8;master.connect(ctx.destination);
   // leichter Hall für alles
   const verb=ctx.createConvolver();verb.buffer=impulse(1.6);const wet=ctx.createGain();wet.gain.value=.18;verb.connect(wet).connect(master);
   sfxBus=ctx.createGain();sfxBus.connect(master);sfxBus.connect(verb);
   musicBus=ctx.createGain();musicBus.gain.value=.0;musicBus.connect(master);musicBus.connect(verb);
   noiseBuf=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  }
  if(ctx.state==='suspended')ctx.resume();
  return ctx;
 }
 function impulse(sec){const n=Math.floor(ctx.sampleRate*sec),b=ctx.createBuffer(2,n,ctx.sampleRate);
  for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3)}return b}
 const now=()=>ctx.currentTime;
 // Ton: Oszillator mit Hüllkurve und optionalem Tonhöhen-Gleiten
 function tone({f=440,f2=0,t=0,d=.2,v=.2,type='sine',a=.005,dest}){
  const o=ctx.createOscillator(),g=ctx.createGain(),s=now()+t;
  o.type=type;o.frequency.setValueAtTime(f,s);if(f2)o.frequency.exponentialRampToValueAtTime(f2,s+d);
  g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(v,s+a);g.gain.exponentialRampToValueAtTime(.0001,s+d);
  o.connect(g).connect(dest||sfxBus);o.start(s);o.stop(s+d+.05);
 }
 // Rauschen durch Filter (Klirren, Platschen, Zischen, Wusch)
 function noise({t=0,d=.3,v=.3,type='bandpass',f=1000,f2=0,q=1,a=.005}){
  const src=ctx.createBufferSource(),fl=ctx.createBiquadFilter(),g=ctx.createGain(),s=now()+t;
  src.buffer=noiseBuf;src.loop=true;fl.type=type;fl.Q.value=q;fl.frequency.setValueAtTime(f,s);if(f2)fl.frequency.exponentialRampToValueAtTime(f2,s+d);
  g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(v,s+a);g.gain.exponentialRampToValueAtTime(.0001,s+d);
  src.connect(fl).connect(g).connect(sfxBus);src.start(s,Math.random()*.5);src.stop(s+d+.05);
 }
 const S={
  // Spielablauf
  tick:()=>tone({f:1400,d:.05,v:.05,type:'square'}),
  join:()=>{tone({f:784,d:.12,v:.12,type:'triangle'});tone({f:1175,t:.08,d:.18,v:.12,type:'triangle'})},
  answer:()=>tone({f:660,d:.08,v:.1,type:'triangle'}),
  reveal:()=>{[523,659,784].forEach((f,i)=>tone({f,t:i*.07,d:.3,v:.12,type:'triangle'}))},
  step:()=>noise({d:.07,v:.12,type:'lowpass',f:500,q:.7}),
  grab:()=>{noise({d:.25,v:.18,type:'bandpass',f:900,f2:300,q:1.2});tone({f:520,t:.05,d:.08,v:.08,type:'triangle'});tone({f:390,t:.12,d:.12,v:.08,type:'triangle'})},
  coin:()=>{tone({f:988,d:.08,v:.12,type:'square'});tone({f:1319,t:.07,d:.25,v:.12,type:'square'})},
  ko:()=>{[523,415,349,262].forEach((f,i)=>tone({f,t:i*.15,d:.25,v:.14,type:'triangle'}));noise({t:.6,d:.5,v:.2,type:'lowpass',f:300})},
  escape:()=>{noise({d:.6,v:.15,type:'bandpass',f:400,f2:1600,q:.8});[392,330,262].forEach((f,i)=>tone({f,t:.2+i*.12,d:.2,v:.08,type:'sawtooth'}))},
  win:()=>{[523,659,784,1047,784,1047].forEach((f,i)=>tone({f,t:i*.12,d:.35,v:.13,type:'triangle'}))},
  fanfare:()=>{[[523,0],[659,.15],[784,.3],[1047,.45],[784,.75],[1047,.9]].forEach(([f,t])=>{tone({f,t,d:.5,v:.12,type:'sawtooth'});tone({f:f/2,t,d:.5,v:.08,type:'triangle'})})},
  whoosh:()=>noise({d:.45,v:.2,type:'bandpass',f:300,f2:2400,q:.9,a:.15}),
  // Joker vom Handy
  joker:()=>{[659,880,1175].forEach((f,i)=>tone({f,t:i*.06,d:.22,v:.12,type:'square'}))},
  lightswitch:()=>{noise({d:.03,v:.35,type:'highpass',f:3000,q:.5});tone({f:2200,d:.03,v:.12,type:'square'});tone({f:110,t:.04,d:.9,v:.05,type:'sawtooth',a:.2})},
  bark:(t=0)=>{[0,.32].forEach(o=>{tone({f:520,f2:260,t:t+o,d:.16,v:.22,type:'sawtooth'});noise({t:t+o,d:.14,v:.2,type:'bandpass',f:900,q:2})})},
  slam:(t=0)=>{noise({t,d:.35,v:.5,type:'lowpass',f:700,f2:80,q:.8});tone({f:90,f2:45,t,d:.3,v:.35,type:'sine'});noise({t:t+.02,d:.12,v:.2,type:'bandpass',f:2400,q:3})},
  gasp:(t=0)=>{noise({t,d:.35,v:.16,type:'bandpass',f:1200,f2:2600,q:1.5,a:.05});tone({f:700,f2:1100,t,d:.25,v:.06,type:'triangle'})},
  // Bausteine für Fallen
  thud:(t=0,v=.5)=>{tone({f:140,f2:45,t,d:.3,v,type:'sine'});noise({t,d:.15,v:v*.5,type:'lowpass',f:400})},
  shatter:(t=0)=>{noise({t,d:.5,v:.35,type:'highpass',f:3500,q:.5});for(let i=0;i<9;i++)tone({f:2500+Math.random()*3500,t:t+Math.random()*.4,d:.15,v:.05,type:'sine'})},
  splash:(t=0)=>{noise({t,d:.6,v:.4,type:'lowpass',f:2500,f2:300,q:.8});noise({t:t+.05,d:.4,v:.15,type:'bandpass',f:1200,q:2})},
  boing:(t=0)=>tone({f:180,f2:520,t,d:.35,v:.18,type:'triangle'}),
  clang:(t=0)=>{[[523,.2],[1311,.12],[2057,.08],[3120,.05]].forEach(([f,v])=>tone({f,t,d:1,v,type:'sine'}))},
  snap:(t=0)=>{noise({t,d:.04,v:.4,type:'highpass',f:2500});tone({f:900,f2:300,t,d:.05,v:.15,type:'square'})},
  sizzle:(t=0)=>noise({t,d:.9,v:.22,type:'highpass',f:5000,f2:3000,q:.3,a:.02}),
  ouch:(t=0)=>tone({f:600,f2:250,t,d:.35,v:.12,type:'sawtooth'}),
  rattle:(t=0)=>{for(let i=0;i<12;i++)tone({f:1800+Math.random()*1500,t:t+i*.035,d:.04,v:.07,type:'square'})},
  rumble:(t=0,d=.8)=>noise({t,d,v:.35,type:'lowpass',f:180,q:1,a:.1}),
  poof:(t=0)=>noise({t,d:.3,v:.35,type:'lowpass',f:1200,f2:200}),
  jingle:(t=0)=>{for(let i=0;i<10;i++)tone({f:[2093,2349,2637,3136][i%4],t:t+i*.06,d:.25,v:.06,type:'sine'})},
  squish:(t=0)=>{noise({t,d:.4,v:.3,type:'bandpass',f:400,f2:150,q:3});tone({f:120,f2:80,t,d:.3,v:.1,type:'sine'})},
  pins:(t=0)=>{noise({t,d:.5,v:.35,type:'bandpass',f:1800,q:.6});for(let i=0;i<7;i++)tone({f:700+Math.random()*900,t:t+Math.random()*.3,d:.12,v:.08,type:'triangle'})},
  twang:(t=0)=>tone({f:110,f2:70,t,d:.4,v:.2,type:'sawtooth'}),
  slide:(t=0)=>noise({t,d:.7,v:.18,type:'bandpass',f:3000,f2:1500,q:2,a:.05})
 };
 // Pro Falle: Klang beim Start der Animation und beim Aufprall
 const TRAP_START={
  murmel:()=>S.rattle(),auto:()=>S.rumble(0,.5),licht:()=>S.jingle(),eis:()=>S.slide(),rechen:()=>{},bombe:()=>S.whoosh(),
  kata:()=>S.twang(),klinke:()=>{},kleister:()=>S.squish(),maus:(k)=>{S.snap(.22*k);S.snap(.67*k);S.snap(1.12*k)},brot:()=>S.whoosh(),
  eisen:()=>S.whoosh(),eimer:()=>S.whoosh(),rodel:(k)=>S.slide(.25*k),bowl:()=>S.rumble(0,.7),kugel:()=>{}
 };
 const TRAP_HIT={
  murmel:()=>{S.thud();S.ouch(.1)},auto:()=>{S.thud();S.boing(.05)},licht:()=>{S.jingle();S.boing(.1)},kugel:()=>{S.shatter();S.ouch(.2)},
  eis:()=>{S.thud(0,.6);S.ouch(.1)},rechen:()=>{S.boing();S.thud(.02,.4)},bombe:()=>S.splash(),kata:()=>{S.poof();S.thud(0,.3)},
  klinke:()=>{S.sizzle();S.ouch(.05)},kleister:()=>{S.poof();S.ouch(.1)},maus:()=>S.ouch(),brot:()=>{S.thud(0,.7);S.clang(.01)},
  eisen:()=>{S.clang();S.thud(0,.4)},eimer:()=>{S.clang();S.splash(.05)},rodel:()=>{S.thud(0,.6);S.ouch(.1)},bowl:()=>{S.pins();S.thud(0,.5)}
 };

 // ---------- Musik: Spieluhr mit «Jingle Bells» (Volkslied, 1857) ----------
 const N={C4:262,D4:294,E4:330,F4:349,G4:392,A4:440,B4:494,C5:523,D5:587,E5:659,F5:698,G5:784,C3:131,F3:175,G3:196,D3:147};
 const MEL=[['E5',1],['E5',1],['E5',2],['E5',1],['E5',1],['E5',2],['E5',1],['G5',1],['C5',1.5],['D5',.5],['E5',4],
  ['F5',1],['F5',1],['F5',1.5],['F5',.5],['F5',1],['E5',1],['E5',1],['E5',.5],['E5',.5],['E5',1],['D5',1],['D5',1],['E5',1],['D5',2],['G5',2],
  ['E5',1],['E5',1],['E5',2],['E5',1],['E5',1],['E5',2],['E5',1],['G5',1],['C5',1.5],['D5',.5],['E5',4],
  ['F5',1],['F5',1],['F5',1],['F5',1],['F5',1],['E5',1],['E5',1],['E5',.5],['E5',.5],['G5',1],['G5',1],['F5',1],['D5',1],['C5',4]];
 const BASS=['C3','C3','C3','C3','F3','C3','D3','G3','C3','C3','C3','C3','F3','C3','G3','C3'];
 const BEAT=.36;let musicOn=false,timer=null,nextT=0,idx=0,bar=0,barPos=0;
 function box(f,t,d){ // Spieluhr: Grundton + Oktave, schnell abklingend
  tone({f,t,d:Math.max(.5,d*1.6),v:.09,type:'sine',dest:musicBus});tone({f:f*2,t,d:.4,v:.025,type:'sine',dest:musicBus});
 }
 function schedule(){
  if(!musicOn||!ctx)return;
  while(nextT<ctx.currentTime+.6){
   const [n,b]=MEL[idx];const t=nextT-ctx.currentTime;
   box(N[n],Math.max(0,t),b*BEAT);
   if(barPos===0){tone({f:N[BASS[bar%BASS.length]],t:Math.max(0,t),d:BEAT*3.5,v:.06,type:'triangle',dest:musicBus})}
   barPos+=b;while(barPos>=4){barPos-=4;bar++}
   nextT+=b*BEAT;idx=(idx+1)%MEL.length;if(idx===0){bar=0;barPos=0;nextT+=BEAT*4}
  }
 }
 function music(want){
  want=!!want;if(want===musicOn)return;musicOn=want;
  if(!ctx||!on){return}
  const g=musicBus.gain,t=ctx.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);
  if(musicOn){idx=0;bar=0;barPos=0;nextT=ctx.currentTime+.1;g.linearRampToValueAtTime(.55,t+.8);clearInterval(timer);timer=setInterval(schedule,150);schedule()}
  else{g.linearRampToValueAtTime(0,t+.8);setTimeout(()=>{if(!musicOn)clearInterval(timer)},900)}
 }
 return{
  setOn(v){
   on=!!v;
   if(on){if(!ac())return;if(musicOn){musicOn=false;music(true)}}
   else if(ctx){const g=musicBus.gain,t=ctx.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(0,t+.3);clearInterval(timer)}
  },
  isOn:()=>on,
  play(name,...args){if(!on||!ac())return;try{S[name]&&S[name](...args)}catch(e){}},
  trapStart(type,k=1){if(!on||!ac())return;try{(TRAP_START[type]||(()=>{}))(k)}catch(e){}},
  trapHit(type){if(!on||!ac())return;try{(TRAP_HIT[type]||(()=>S.thud()))()}catch(e){}},
  music(v){if(v===musicOn)return;if(!on){musicOn=!!v;return}music(v)}
 };
})();
