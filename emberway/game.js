"use strict";
const {stages, adjacent, inGrid}=Emberway;
const $=id=>document.getElementById(id);
const dict={
 ja:{series:"小作品 04",intro:"探索小品 / 記憶と経路",title:"燐火の石径",tagline:"短い灯りで、暗がりを渡る道を覚える。",instructions:"灯りが消える前に石の並びを覚え、暗くなったら隣へ一歩ずつ。16の小部屋を8分以内に渡ろう。各部屋で灯りを2回まで足せます。",begin:"灯りをともす",hint:"矢印 / WASD、マスをクリック・タップ。灯りは Space。",footer:"ブラウザ小作品 / オフラインで遊べます",chapter:(i,n)=>"石室 "+i+" / "+n, time:"残り", light:"灯り", tips:"矢印 / WASD または隣のマスで移動。暗転後 Space で再照明。", look:"道を覚える：光る石の列をたどろう。",lightAgain:"残りの灯りで、道を見直そう。",move:"暗転：覚えた道を一歩ずつ進もう。",miss:"空洞だった。踏んだ石は残る。落ち着いて進もう。", cleared:"石室を通過。次の石室へ進みます。",resetDone:"部屋を最初から。灯りを補充しました。",flash:"◇ 再照明",reset:"部屋をやり直す",report:"探索の記録",win:"夜明けに着いた",lose:"灯りが尽きる時刻",winBody:"すべての石室を渡りきった。",loseBody:"ここまでに渡った石室を記録します。何度でも挑めます。",rooms:"石室",elapsed:"経過",falls:"踏み外し", relights:"再照明",again:"もう一度",link:"本編 KUDOU（PLiCy で無料公開中）：https://plicy.net/GamePlay/243303",board:"石室の盤面",at:(x,y,t)=>x+"列 "+y+"行 "+({self:"現在地",exit:"出口",shown:"明るい足場",trace:"歩いた石",dark:"未知"})[t], change:"English"},
 en:{series:"MINI GAME 04",intro:"A MEMORY & ROUTE PUZZLE",title:"Emberway",tagline:"A brief light reveals a path through the dark.",instructions:"Remember the stepping stones before the light fades. Then cross one tile at a time. You have eight minutes to cross 16 chambers with up to two relights per chamber.",begin:"Light the ember",hint:"Arrows / WASD or click / tap a tile. Space to relight.",footer:"BROWSER MINI GAME / OFFLINE PLAY",chapter:(i,n)=>"CHAMBER "+i+" / "+n,time:"Time left",light:"Relights",tips:"Move with arrows / WASD or an adjacent tile. Space relights after dark.",look:"Memorize the lit stones while you can.",lightAgain:"Follow the stones with your spare light.",move:"The light is out. Follow the route from memory.",miss:"That was a gap. Your visited stones stay marked.",cleared:"Chamber crossed. The next one is just ahead.",resetDone:"Chamber reset. Relights restored.",flash:"◇ Relight",reset:"Reset chamber",report:"EXPEDITION RECORD",win:"You reached dawn",lose:"The last light faded",winBody:"You crossed every chamber.",loseBody:"Your reached chambers are recorded. You can always try again.",rooms:"Chambers",elapsed:"Time",falls:"Missteps",relights:"Relights used",again:"Try again",link:"Main game KUDOU (free on PLiCy): https://plicy.net/GamePlay/243303",board:"Chamber board",at:(x,y,t)=>"Column "+x+", row "+y+": "+({self:"you",exit:"exit",shown:"lit stone",trace:"visited",dark:"unknown"})[t],change:"日本語"}
};
const KEY="kudou-emberway-locale-v1";
function initial(){
  try{const v=localStorage.getItem(KEY);if(v==="en"||v==="ja")return v;}catch{}
  return /^ja/i.test(navigator.language)?"ja":"en";
}
let lang=initial(), state="start", scene=0, route=0, errors=0, relights=0, resets=0, charges=2;
let phase="look", t0=0, until=0, lockUntil=0, elapsed=0, timeoutId=0, raf=0;
const LIMIT=480000;
const L=()=>dict[lang], stage=()=>stages[scene], speaker=($state,key)=>{$state.textContent=L()[key]};
const fmt=ms=>{const ts=Math.max(0,Math.ceil(ms/1000));return Math.floor(ts/60)+":"+String(ts%60).padStart(2,"0")};
function toggle(){
  lang=lang==="ja"?"en":"ja";
  try{localStorage.setItem(KEY,lang)}catch{}
  render();
}
function render(){
  const d=L();
  document.documentElement.lang=lang;
  document.title=d.title;
  for(const [id,k] of Object.entries({series:"series",chapterline:"intro",title:"title",tagline:"tagline",instructions:"instructions",begin:"begin","start-hint":"hint",footer:"footer",language:"change","light-label":"light","time-label":"time",tips:"tips",flash:"flash",reset:"reset","result-kicker":"report",again:"again","main-game":"link"}))speaker($(id),k);
  $("language").lang=lang==="ja"?"en":"ja";
  for(const id of ["start","play","result"])$(id).hidden=state!==id;
  if(state==="play")paint();
  if(state==="result"){
    speaker($("result-title"),scene===stages.length?"win":"lose");
    speaker($("result-text"),scene===stages.length?"winBody":"loseBody");
    const v=[[d.rooms,scene+" / "+stages.length],[d.elapsed,fmt(elapsed)],[d.falls,errors],[d.relights,relights]];
    $("scores").replaceChildren(...v.map(([k,x])=>{const e=document.createElement("div"),a=document.createElement("dt"),b=document.createElement("dd");a.textContent=k;b.textContent=x;e.append(a,b);return e;}));
  }
}
function paint(){
  const d=L(),s=stage(),now=performance.now();
  $("chapter").textContent=d.chapter(scene+1,stages.length);
  $("room").textContent=s[lang];
  $("charges").textContent=charges+" / 2";
  speaker($("state"),phase);
  $("flash").disabled=charges===0||!["move","miss"].includes(phase);
  $("reset").disabled=phase==="cleared";
  const b=$("board");
  b.setAttribute("aria-label",d.board);
  b.style.setProperty("--n",s.n);
  if(b.children.length!==s.n*s.n){
    b.replaceChildren(...Array.from({length:s.n*s.n},(_,i)=>{
      const e=document.createElement("button");e.type="button";e.className="tile";e.dataset.i=i;e.addEventListener("click",()=>stepTo(i));return e;
    }));
  }
  const safe=s.map[route];
  const show=["look","lightAgain","resetDone"].includes(phase)&&now<until;
  for(const [i,e] of Array.from(b.children).entries()){
    const ix=s.map.indexOf(i);
    const t=i===safe?"self":i===s.map.at(-1)?"exit":show&&ix>=0?"shown":ix>=0&&ix<route?"trace":"dark";
    e.dataset.t=t;e.tabIndex=adjacent(i,safe,s.n)?0:-1;
    e.setAttribute("aria-label",d.at(i%s.n+1,(i/s.n|0)+1,t));
    e.textContent={self:"◆",exit:"✦",shown:"◇",trace:"·",dark:""}[t];
  }
}
function visit(now){
  if(state!=="play")return;
  if(now-t0>=LIMIT){finish(now);return;}
  $("clock").textContent=fmt(LIMIT-(now-t0));
  if(now>=until&&["look","lightAgain","resetDone"].includes(phase)){phase="move";paint();}
  raf=requestAnimationFrame(visit);
}
function room(now, reset=false){
  clearTimeout(timeoutId);
  route=0;charges=2;lockUntil=now;until=now+stage().preview;
  phase=reset?"resetDone":"look";
  paint();
}
function start(){
  clearTimeout(timeoutId);cancelAnimationFrame(raf);
  scene=0;errors=0;relights=0;resets=0;t0=performance.now();state="play";
  room(t0);render();
  $("clock").textContent=fmt(LIMIT);
  // Keep gameplay keys off the clicked start/retry button.
  if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
  raf=requestAnimationFrame(visit);
}
function finish(now){
  clearTimeout(timeoutId);cancelAnimationFrame(raf);
  state="result";elapsed=Math.min(LIMIT,now-t0);render();$("result-title").focus();
}
function flash(){
  if(state!=="play"||charges===0||!["move","miss"].includes(phase))return;
  --charges;++relights;until=performance.now()+3300;phase="lightAgain";paint();
}
function doReset(){
  if(state!=="play"||phase==="cleared")return;
  ++resets;room(performance.now(),true);
}
function stepTo(target){
  if(state!=="play"||!["move","miss"].includes(phase))return;
  const now=performance.now(),s=stage();
  if(now<lockUntil||!adjacent(s.map[route],target,s.n))return;
  lockUntil=now+190;
  const at=s.map.indexOf(target);
  if(at>=0&&(at===route+1||at===route-1)){route=at;phase="move";}
  else{++errors;phase="miss";lockUntil=now+430;}
  if(route===s.map.length-1){phase="cleared";paint();
    timeoutId=setTimeout(()=>{if(state!=="play")return;++scene;if(scene===stages.length)finish(performance.now());else room(performance.now());},820);
  }else paint();
}
const dirs={ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1],ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0]};
document.addEventListener("keydown",e=>{
  if(state!=="play"||e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return;
  if(e.code==="Space"&&!(e.target instanceof HTMLElement&&e.target.matches("button,a"))){e.preventDefault();if(!e.repeat)flash();return;}
  const d=dirs[e.key]||dirs[e.key.toLowerCase()];if(!d)return;
  e.preventDefault();const s=stage(),i=s.map[route],x=i%s.n+d[0],y=(i/s.n|0)+d[1];
  if(inGrid(x,y,s.n))stepTo(y*s.n+x);
});
$("begin").addEventListener("click",start);$("again").addEventListener("click",start);
$("language").addEventListener("click",toggle);$("flash").addEventListener("click",flash);$("reset").addEventListener("click",doReset);
render();
