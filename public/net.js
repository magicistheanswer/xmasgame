// WebSocket mit automatischem Wiederverbinden. onOpen meldet sich jedes Mal neu an.
window.NET=function(onMsg,onOpen,onStatus){
 let ws=null,wait=500,offset=0,timer=null;
 const url=(location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws';
 function connect(){
  clearTimeout(timer);
  const sock=ws=new WebSocket(url);
  sock.onopen=()=>{wait=500;onStatus&&onStatus(true);onOpen()};
  sock.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch(x){return}if(m.now)offset=m.now-Date.now();onMsg(m)};
  sock.onclose=()=>{if(sock!==ws)return;onStatus&&onStatus(false);clearTimeout(timer);timer=setTimeout(connect,wait);wait=Math.min(wait*2,5000)};
  sock.onerror=()=>{try{sock.close()}catch(x){}};
 }
 // Handy aus dem Standby: sofort neu verbinden
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ws&&ws.readyState>1){wait=0;connect()}});
 connect();
 return{
  send:m=>{if(ws&&ws.readyState===1)ws.send(JSON.stringify(m))},
  now:()=>Date.now()+offset
 };
};
window.esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
