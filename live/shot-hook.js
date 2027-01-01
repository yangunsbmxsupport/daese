/* 점검용: 시계를 손으로 돌리고, 가짜 센서와 가짜 기록장을 붙여요. 합치지 않아요 */
(function(){
 const Q=new URLSearchParams(location.search),W=window;let T=0;const B=Date.parse('2027-01-02T03:00:00Z'),RD=Date;
 if(!Q.has('keep')){localStorage.clear();sessionStorage.clear();}
 if(Q.has('trk'))localStorage.setItem('daese_race_track',Q.get('trk'));
 W.Date=class extends RD{constructor(...a){a.length?super(...a):super(B+T)}static now(){return B+T}};
 performance.now=()=>T;
 const q=[];let id=1;const add=(f,ms,ev,a)=>{const o={id:id++,f,at:T+Math.max(ms||0,ev?1:0),ev:ev?Math.max(1,ms):0,a};q.push(o);return o.id},del=i=>{const k=q.findIndex(o=>o.id===i);if(k>=0)q.splice(k,1)};
 W.setTimeout=(f,ms,...a)=>add(f,ms,false,a);W.clearTimeout=del;W.setInterval=(f,ms,...a)=>add(f,ms,true,a);W.clearInterval=del;
 const rq=new Map();let ri=1;W.requestAnimationFrame=f=>{rq.set(ri,f);return ri++};W.cancelAnimationFrame=i=>rq.delete(i);
 const mc=new MessageChannel();let res=null;mc.port1.onmessage=()=>{const r=res;res=null;r&&r()};const yieldM=()=>new Promise(r=>{res=r;mc.port2.postMessage(0)});
 W.AudioContext=W.webkitAudioContext=undefined;try{delete W.speechSynthesis;delete Window.prototype.speechSynthesis}catch(e){}
 {const C=CanvasRenderingContext2D.prototype;for(const k of['fill','stroke','fillRect','fillText','clearRect']){const o=C[k];C[k]=function(...a){if(!W.__fast||this.canvas.width<200)return o.apply(this,a)}}}
 W.__errs=[];W.addEventListener('error',e=>W.__errs.push(e.message+' '+e.filename+':'+e.lineno));const ce=console.error;console.error=(...a)=>{W.__errs.push(a.map(String).join(' '));ce(...a)};
 W.__now=()=>T;
 W.__go=async(ms,each)=>{const E=T+ms;while(T<E-1e-6){const N=Math.min(E,T+25);for(;;){let b=null;for(const o of q)if(o.at<=N&&(!b||o.at<b.at))b=o;if(!b)break;T=Math.max(T,b.at);if(b.ev)b.at+=b.ev;else del(b.id);try{b.f(...(b.a||[]))}catch(e){W.__errs.push('timer '+e.stack)}}T=N;if(W.__sens)W.__sens.tick(T);const fs=[...rq.values()];rq.clear();for(const f of fs)try{f(T)}catch(e){W.__errs.push('raf '+e.stack)}await yieldM();if(each&&each()===false)return}};
 if(Q.has('dpr'))Object.defineProperty(W,'devicePixelRatio',{value:+Q.get('dpr')});
 if(Q.has('touch')){const mm=W.matchMedia.bind(W);W.matchMedia=s=>{const r=mm(s.replace(/\(pointer: ?coarse\)/g,'(min-width:1px)'));return r}}
 document.addEventListener('DOMContentLoaded',()=>{});
 if(Q.has('fake')){
  const n=+Q.get('fake'),K=['HGD','KCS','LYH','CDW','JSB','OHJ','BGT','SMK','YNR','GTH','NEU'].slice(0,n);
  class Sen{constructor(i){this.id='dev'+i;this.name='CAD-'+(1234+i);this.rpm=62+i*3;this.on=true;this.a=0;this.rev=100;this.lr=0;this.l={};this.ch=null;this.c=false;const d=this;
   this.gatt={get connected(){return d.c},async connect(){if(!d.on)throw new DOMException('off','NetworkError');d.c=true;return d.gatt},disconnect(){d.drop()},async getPrimaryService(u){if(!d.c)throw new DOMException('x','NetworkError');if(u!==0x1816&&!/1816|cadence/.test(String(u)))throw new DOMException('nf','NotFoundError');return{async getCharacteristic(){const c={l:[],value:null,addEventListener(t,f){c.l.push(f)},removeEventListener(){},async startNotifications(){d.ch=c;return c},async stopNotifications(){}};return c}}}}}
   addEventListener(t,f){(this.l[t]=this.l[t]||[]).push(f)}removeEventListener(t,f){this.l[t]=(this.l[t]||[]).filter(x=>x!==f)}
   drop(){if(!this.c)return;this.c=false;this.ch=null;(this.l.gattserverdisconnected||[]).slice().forEach(f=>f({target:this}))}}
  const S=K.map((k,i)=>new Sen(i));let lt=0,ls=0;
  W.__sens={S,tick(t){const dt=(t-lt)/1000;lt=t;for(const s of S){const a=s.a+s.rpm/60*dt,f=Math.floor(a);if(f){s.rev=(s.rev+f)&65535;s.lr=t/1000-(a-f)/(s.rpm/60)}s.a=a-f}if(t-ls>=500){ls=t;for(const s of S)if(s.c&&s.ch&&!s.mute){const v=new DataView(new ArrayBuffer(5));v.setUint8(0,2);v.setUint16(1,s.rev,true);v.setUint16(3,Math.round(s.lr*1024)&65535,true);s.ch.value=v;s.ch.l.slice().forEach(f=>f({target:s.ch}))}}}};
  Object.defineProperty(navigator,'bluetooth',{value:{async requestDevice(){return S.find(s=>!s.c)||S[0]},addEventListener(){},async getDevices(){return S.slice()},async getAvailability(){return true}},configurable:true});
  const prof={};K.forEach((k,i)=>{if(!(Q.has('nogear')&&i%2))prof[k]={ring:44,cog:16,_t:1,h:[134,148,121,155,140,128,163,138,136,145,151][i]}});
  localStorage.setItem('daese_code','testteam');localStorage.setItem('daese_kids',JSON.stringify(K.slice(0,+(Q.get('kids')||6))));localStorage.setItem('daese_prof',JSON.stringify(prof));localStorage.setItem('daese_prof_v1','1');
  if(!Q.has('nolane'))localStorage.setItem('daese_live_lanes',JSON.stringify(K.map((k,i)=>({id:i+1,kid:k,dev:'dev'+i,dev2:''}))));
  W.WebSocket=class{constructor(){this.readyState=0}send(){}close(){}addEventListener(){}};
 }
 const rf=W.fetch.bind(W);W.fetch=async(u,i={})=>{if(/script\.google/.test(String(u))){const b=i.body?JSON.parse(i.body):Object.fromEntries(new URL(u).searchParams);(W.__log=W.__log||[]).push(b);const o=b.action==='list'||!b.action?{ok:true,apps:[],riders:[]}:{ok:true};return{ok:true,status:200,json:async()=>o,text:async()=>JSON.stringify(o),headers:{get:()=>null}}}return rf(u,i)};
 navigator.sendBeacon=()=>true;
})();
