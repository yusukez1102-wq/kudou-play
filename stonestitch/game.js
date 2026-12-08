"use strict";
const {stages, W,H,adjacent,setup,kind,act,solve}=Stonestitch;
const $=id=>document.getElementById(id);
const labels={
 ja:{series:"小作品 05",intro:"地形修復パズル",title:"継ぎ石の回廊",tag:"渡った石が、背後で崩れる。",introText:"ひびの足場は離れると崩れます。手持ちの継ぎ石で穴を直し、足場をつなぎながら16室を渡ろう。",begin:"回廊に入る",hint:"隣へ：矢印／WASDまたはクリック・タップ。修復：Rから対象を選ぶ。",footer:"ブラウザ小作品 / オフラインで遊べます",time:"残り",stone:"継ぎ石",tips:"隣へ：矢印／WASD、クリック・タップ。修復：R → となりの穴・ひび。",leg:["⌁ ひび","× 穴","◆ 継ぎ石","▦ 修復済","✦ 出口"],board:"回廊の盤面",chapter:(i,n)=>"石室 "+i+" / "+n,act:"足元を見て進もう。ひびの上から離れると崩れます。",choose:"修復モード：隣の穴かひびを選んでください。",bad:"その足場へは進めません。穴は継ぎ石で修復できます。",badFix:"修復できません。継ぎ石を持ち、隣の穴かひびを選びます。",fixed:"修復しました。続けて渡れます。",picked:"継ぎ石を1つ拾いました。",dropped:"離れた足場が崩れました。",stuck:"残った石では出口まで進めません。この部屋だけやり直せます。",resetDone:"この部屋をやり直しました。配置と手持ちの石を戻しました。",cleared:"この部屋を通過。次へ進みます。",repair:"⚒ 修復モード",reset:"部屋をやり直す",record:"回廊の記録",win:"回廊を渡り切った",timeout:"日が暮れた",winBody:"16室すべての道を継いだ。",loseBody:"到達した部屋までを記録します。",scores:["石室","時間","修復","やり直し"],again:"もう一度",link:"本編 KUDOU（PLiCy で無料公開中）：https://plicy.net/GamePlay/243303",change:"English",cell:(x,y,t)=>x+"列 "+y+"行 "+({self:"現在地",exit:"出口",weak:"ひび",hole:"穴",cache:"継ぎ石",fixed:"修復済",floor:"足場",wall:"壁"})[t]},
 en:{series:"MINI GAME 05",intro:"A TERRAIN REPAIR PUZZLE",title:"Stone Stitch",tag:"The stones give way behind you.",introText:"Cracked tiles collapse when you step off. Use a limited supply of stitch stones to bridge the gaps and cross sixteen rooms.",begin:"Enter the halls",hint:"Arrows/WASD or click/tap. R, then a neighbor, to repair.",footer:"BROWSER MINI GAME / OFFLINE PLAY",time:"Time left",stone:"Stones",tips:"Arrows/WASD or click/tap to move. R, then an adjacent gap or crack, to repair.",leg:["⌁ Crack","× Gap","◆ Stone","▦ Repair","✦ Exit"],board:"Hall board",chapter:(i,n)=>"CHAMBER "+i+" / "+n,act:"Watch your footing. Cracked tiles collapse when you leave them.",choose:"Repair mode: choose an adjacent gap or crack.",bad:"You cannot cross there. Gaps can be repaired with a stone.",badFix:"Cannot repair. You need a stone and an adjacent gap or crack.",fixed:"Repaired. The tile is safe to cross.",picked:"You picked up one stitch stone.",dropped:"The tile you left collapsed.",stuck:"No route remains with these stones. Reset just this chamber to try again.",resetDone:"Chamber reset. The layout and your starting stones are restored.",cleared:"Chamber crossed. On to the next one.",repair:"⚒ Repair mode",reset:"Reset chamber",record:"HALL RECORD",win:"The halls are joined",timeout:"Night has fallen",winBody:"You crossed all sixteen rooms.",loseBody:"The rooms you crossed are recorded.",scores:["Rooms","Time","Repairs","Resets"],again:"Try again",link:"Main game KUDOU (free on PLiCy): https://plicy.net/GamePlay/243303",change:"日本語",cell:(x,y,t)=>"Column "+x+", row "+y+": "+({self:"you",exit:"exit",weak:"crack",hole:"gap",cache:"stitch stone",fixed:"repaired",floor:"floor",wall:"wall"})[t]}
};
const KEY="kudou-stonestitch-locale-v1";
function init(){try{const v=localStorage.getItem(KEY);if(v==="en"||v==="ja")return v}catch{}return /^ja/i.test(navigator.language)?"ja":"en"}
let lang=init(),screen="start",roomIndex=0,repairing=false,completed=false,runs=0,repairs=0,model=null,message="act",t0=0,elapsed=0,timer=0,frame=0;
const LIMIT=9*60000;
const L=()=>labels[lang], level=()=>stages[roomIndex];
function fmt(ms){const n=Math.max(0,Math.ceil(ms/1000));return (n/60|0)+":"+String(n%60).padStart(2,"0")}
function setText(id,text){$(id).textContent=text}
function locale(){lang=lang==="ja"?"en":"ja";try{localStorage.setItem(KEY,lang)}catch{}render()}
function render(){
 const d=L();document.documentElement.lang=lang;document.title=d.title;
 $("language").lang=lang==="ja"?"en":"ja";
 for(const [id,k] of Object.entries({language:"change",series:"series",chapterline:"intro",title:"title",tagline:"tag",instructions:"introText",begin:"begin","start-hint":"hint",footer:"footer","time-label":"time","light-label":"stone",tips:"tips",flash:"repair",reset:"reset","result-kicker":"record",again:"again","main-game":"link"}))setText(id,d[k]);
 $("legend").replaceChildren(...d.leg.map(x=>{const s=document.createElement("span");s.textContent=x;return s;}));
 for(const k of ["start","play","result"])$(k).hidden=screen!==k;
 if(screen==="play")refresh();
 if(screen==="result"){
  const win=roomIndex===stages.length;
  setText("result-title",win?d.win:d.timeout);
  setText("result-text",win?d.winBody:d.loseBody);
  const vals=[roomIndex+" / "+stages.length,fmt(elapsed),repairs,runs];
  $("scores").replaceChildren(...vals.map((v,i)=>{const box=document.createElement("div"),term=document.createElement("dt"),value=document.createElement("dd");term.textContent=d.scores[i];value.textContent=v;box.append(term,value);return box;}));
 }
}
const roles={"~":"weak","x":"hole","+":"cache","G":"exit","#":"wall",".":"floor","S":"floor"};
const glyph={self:"●",exit:"✦",weak:"⌁",hole:"×",cache:"◆",fixed:"▦",floor:"",wall:""};
function refresh(){
 const s=level(),d=L(),b=$("board");
 setText("chapter",d.chapter(roomIndex+1,stages.length));
 setText("room",s[lang]);setText("charges",model.stones);setText("state",d[repairing?"choose":message]);
 $("flash").setAttribute("aria-pressed",String(repairing));
 $("flash").disabled=completed||!model.stones;
 $("reset").disabled=completed;
 b.setAttribute("aria-label",d.board);
 if(!b.children.length)b.replaceChildren(...s.map.map((_,i)=>{const e=document.createElement("button");e.type="button";e.dataset.i=i;e.className="tile";e.addEventListener("click",()=>attempt(i));return e;}));
 for(const [i,e] of Array.from(b.children).entries()){
  const t=i===model.at?"self":((model.fixed&(1n<<BigInt(i)))!==0n?"fixed":roles[kind(s,model,i)]);
  e.dataset.t=t;e.tabIndex=!completed&&t!=="wall"&&adjacent(i,model.at)?0:-1;
  e.setAttribute("aria-label",d.cell(i%W+1,(i/W|0)+1,t));
  e.textContent=glyph[t];
 }
}
function pulse(now){
 if(screen!=="play")return;
 if(now-t0>=LIMIT){finish(now);return;}
 setText("clock",fmt(LIMIT-(now-t0)));frame=requestAnimationFrame(pulse);
}
function loadRoom(status="act"){model=setup(level());completed=false;repairing=false;message=status;refresh();}
function start(){clearTimeout(timer);cancelAnimationFrame(frame);roomIndex=0;repairs=0;runs=0;screen="play";t0=performance.now();loadRoom();render();if(document.activeElement instanceof HTMLElement)document.activeElement.blur();setText("clock",fmt(LIMIT));frame=requestAnimationFrame(pulse);}
function finish(now){clearTimeout(timer);cancelAnimationFrame(frame);screen="result";elapsed=Math.min(LIMIT,now-t0);render();$("result-title").focus();}
function toggleRepair(){if(screen==="play"&&!completed&&model.stones){repairing=!repairing;refresh();}}
function attempt(i){
 if(screen!=="play"||completed||!adjacent(i,model.at))return;
 const s=level(),prev=kind(s,model,model.at),target=kind(s,model,i);
 const next=act(s,model,i,repairing);
 if(!next){message=repairing?"badFix":"bad";repairing=false;refresh();return;}
 if(repairing){repairs++;message="fixed";}
 else message=target==="+"?"picked":prev==="~"?"dropped":"act";
 repairing=false;model=next;
 if(model.at===s.goal){
  completed=true;message="cleared";refresh();
  timer=setTimeout(()=>{if(screen!=="play")return;roomIndex++;if(roomIndex===stages.length)finish(performance.now());else loadRoom();},650);return;
 }
 if(!solve(s,model).path)message="stuck";
 refresh();
}
const dir={ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0],ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1]};
document.addEventListener("keydown",e=>{
 if(screen!=="play"||e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return;
 if(e.key.toLowerCase()==="r"){e.preventDefault();if(!e.repeat)toggleRepair();return;}
 const v=dir[e.key]||dir[e.key.toLowerCase()];
 if(v){e.preventDefault();if(e.repeat)return;const x=model.at%W+v[0],y=(model.at/W|0)+v[1];if(x>=0&&x<W&&y>=0&&y<H)attempt(y*W+x);}
});
$("language").addEventListener("click",locale);$("begin").addEventListener("click",start);$("again").addEventListener("click",start);
$("flash").addEventListener("click",toggleRepair);$("reset").addEventListener("click",()=>{if(!completed){runs++;loadRoom("resetDone");}});render();
