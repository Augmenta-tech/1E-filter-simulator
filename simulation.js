import { SmoothFilter } from './filter.js';
const $=id=>document.getElementById(id);
const defaults={snr:50,rate:25,min:.1,beta:1,derivative:1};
const state={...defaults};
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
for(const key of Object.keys(defaults)){
  const input=$(key), range=$(key+'-range');
  const bounded=key==='snr'||key==='rate';
  const baseMax=Number(range.max);
  const set=v=>{
    if(!Number.isFinite(v))return;
    v=Math.max(Number(input.min),v);
    if(bounded)v=Math.min(Number(input.max),Math.round(v));
    else range.max=String(Math.max(baseMax,Math.ceil(v)));
    state[key]=v;range.value=String(v);
  };
  range.addEventListener('input',()=>{set(range.valueAsNumber);input.value=String(state[key]);});
  input.addEventListener('input',()=>set(input.valueAsNumber));
  input.addEventListener('change',()=>{set(input.valueAsNumber);input.value=String(state[key]);});
}
const filter=new SmoothFilter(), space=$('space'), graph=$('graph');
let demo=!matchMedia('(prefers-reduced-motion: reduce)').matches, paused=false, target=[2,1.2], time=0, accumulator=0, last=performance.now(), history=[], latest=null;
const updateMode=()=>{
  $('demo').setAttribute('aria-pressed',String(demo));
  $('pause').setAttribute('aria-pressed',String(paused));
  $('pause').textContent=paused?'Resume':'Pause';
  $('mode').textContent=paused?'Paused':demo?'Demo motion':'Manual input';
};
updateMode();
$('demo').addEventListener('click',()=>{demo=!demo;updateMode();});
$('pause').addEventListener('click',()=>{paused=!paused;accumulator=0;updateMode();});
$('reset').addEventListener('click',()=>{
  for(const key of ['min','beta','derivative']){const el=$(key);el.value=String(defaults[key]);el.dispatchEvent(new Event('input'));}
});
function pointer(e){
  const r=space.getBoundingClientRect();
  if(!r.width||!r.height)return;
  demo=false;target=[4*clamp((e.clientX-r.left)/r.width,0,1),2.4*clamp((e.clientY-r.top)/r.height,0,1)];
  updateMode();
}
space.addEventListener('pointerdown',e=>{space.setPointerCapture(e.pointerId);pointer(e);});
space.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||space.hasPointerCapture(e.pointerId))pointer(e);});
space.addEventListener('keydown',e=>{
  const delta={ArrowLeft:[-.08,0],ArrowRight:[.08,0],ArrowUp:[0,-.08],ArrowDown:[0,.08]}[e.key];if(!delta)return;
  e.preventDefault();demo=false;target=[clamp(target[0]+delta[0],0,4),clamp(target[1]+delta[1],0,2.4)];updateMode();
});
function gaussian(){return Math.sqrt(-2*Math.log(Math.max(Number.EPSILON,Math.random())))*Math.cos(2*Math.PI*Math.random());}
function sample(dt){
  time+=dt;
  if(demo)target=[2+1.35*Math.sin(time*.85),1.2+.67*Math.sin(time*1.7+.3)];
  const sd=4*Math.pow(10,-state.snr/20);
  const input=target.map((v,i)=>clamp(v+sd*gaussian(),0,i===0?4:2.4));
  const output=filter.update(input,dt,state);
  latest={t:time,input,output};history.push(latest);
  while(history.length&&history[0].t<time-5)history.shift();
}
function context(canvas){
  const {width:w,height:h}=canvas.getBoundingClientRect(), dpr=Math.min(devicePixelRatio||1,2);
  if(!w||!h)return null;
  const px=Math.round(w*dpr),py=Math.round(h*dpr);
  if(canvas.width!==px||canvas.height!==py){canvas.width=px;canvas.height=py;}
  const c=canvas.getContext('2d');c.setTransform(px/w,0,0,py/h,0,0);c.clearRect(0,0,w,h);return {c,w,h};
}
const inputColor='#c2c2ce',outputColor='#c978ff';
function drawSpace(){
  const view=context(space);if(!view)return;const {c,w,h}=view;
  const x=v=>v*w/4,y=v=>v*h/2.4;
  c.strokeStyle='#ffffff0b';c.lineWidth=1;
  for(let i=0;i<=10;i++){c.beginPath();c.moveTo(i*w/10,0);c.lineTo(i*w/10,h);c.stroke();}
  for(let i=0;i<=6;i++){c.beginPath();c.moveTo(0,i*h/6);c.lineTo(w,i*h/6);c.stroke();}
  if(!latest)return;
  for(const [key,color,width] of [['input',inputColor,1.2],['output',outputColor,2.6]]){
    const pts=history.filter(p=>p.t>=time-1.6);c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.globalAlpha=.52;c.beginPath();pts.forEach((p,i)=>{const a=p[key];if(i)c.lineTo(x(a[0]),y(a[1]));else c.moveTo(x(a[0]),y(a[1]));});c.stroke();c.globalAlpha=1;
    const p=latest[key];c.beginPath();c.arc(x(p[0]),y(p[1]),key==='input'?4:9,0,Math.PI*2);
    if(key==='input'){c.fillStyle=color;c.fill();}else{c.strokeStyle=color;c.lineWidth=2.5;c.stroke();c.beginPath();c.arc(x(p[0]),y(p[1]),2.5,0,Math.PI*2);c.fillStyle=color;c.fill();}
  }
}
function drawGraph(){
  const view=context(graph);if(!view)return;const {c,w,h}=view;const l=30,r=7,t=8,b=23,pw=w-l-r,ph=h-t-b;
  if(pw<=0||ph<=0)return;const x=seconds=>l+(seconds-(time-5))*pw/5,y=value=>t+(1-value/4)*ph;
  c.font='10px system-ui';c.fillStyle='#9c9ca8';c.strokeStyle='#ffffff14';c.lineWidth=1;c.textAlign='right';c.textBaseline='middle';
  for(let i=0;i<=4;i++){const py=y(i);c.beginPath();c.moveTo(l,py);c.lineTo(w-r,py);c.stroke();c.fillText(String(i),l-8,py);}
  c.textAlign='center';c.textBaseline='top';
  for(let i=0;i<=5;i++){const px=l+i*pw/5;c.beginPath();c.moveTo(px,t);c.lineTo(px,h-b);c.stroke();c.fillText(i===5?'now':(i-5)+'s',px,h-b+6);}
  c.save();c.beginPath();c.rect(l,t,pw,ph);c.clip();for(const [key,color,width] of [['input',inputColor,1.2],['output',outputColor,2.2]]){c.strokeStyle=color;c.lineWidth=width;c.lineJoin='round';c.beginPath();history.forEach((p,i)=>{const px=x(p.t),py=y(p[key][0]);if(i)c.lineTo(px,py);else c.moveTo(px,py);});c.stroke();}c.restore();
}
sample(1/state.rate);
function frame(now){
  const elapsed=Math.min(.25,Math.max(0,(now-last)/1000));last=now;
  if(!paused){accumulator+=elapsed;const dt=1/state.rate;while(accumulator>=dt){sample(dt);accumulator-=dt;}}
  drawSpace();drawGraph();requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
