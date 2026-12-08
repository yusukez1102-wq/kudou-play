"use strict";
(() => {
  const COLUMNS = 9, ROWS = 6, DURATION = 180_000, PHASE = DURATION / 3;
  const steps = { up:[0,-1], left:[-1,0], down:[0,1], right:[1,0] };
  const levels = [
    { name:"苔の小径", start:45, beacon:17, walls:[2,11,15,18,21,22,24,33,36,40],
      feet:[7,27,51], sparks:[0,19,34,52] },
    { name:"水鏡の回廊", start:53, beacon:0, walls:[4,8,11,12,15,20,23,24,29,31,35,40,43,49],
      feet:[3,25,36], sparks:[10,26,44,47] },
    { name:"巨木の根もと", start:45, beacon:8, walls:[9,13,18,19,21,22,27,30,35,39,42,47],
      feet:[5,16,51], sparks:[24,29,41,53] }
  ];
  function enter(state, idx) {
    state.area = idx;
    state.pos = levels[idx].start;
    state.feet = new Set();
    state.wisps = new Set();
    state.lit = false;
  }
  function start(now) {
    const s = {startAt:now, elapsed:0, score:0, totalFeet:0, lights:0, done:false};
    enter(s,0);
    return s;
  }
  function tick(s,now) {
    const next=Math.min(DURATION,Math.max(s.elapsed,now-s.startAt,0));
    s.elapsed=next;
    if(next>=DURATION){s.done=true;return;}
    const a=Math.floor(next/PHASE);
    if(a!==s.area) enter(s,a);
  }
  function target(pos,direction) {
    if (!Object.hasOwn(steps,direction)) return null;
    const [dx,dy]=steps[direction];
    const x=pos%COLUMNS+dx, y=Math.floor(pos/COLUMNS)+dy;
    return x>=0&&y>=0&&x<COLUMNS&&y<ROWS?y*COLUMNS+x:null;
  }
  function adjacent(a,b) {
    return Math.abs(a%COLUMNS-b%COLUMNS)+Math.abs(Math.floor(a/COLUMNS)-Math.floor(b/COLUMNS))===1;
  }
  function move(s,pos,now) {
    tick(s,now);
    if(s.done || !Number.isInteger(pos) || pos<0 || pos>=COLUMNS*ROWS || !adjacent(s.pos,pos)) return "";
    const level=levels[s.area];
    if(level.walls.includes(pos)) return "";
    s.pos=pos;
    if(level.feet.includes(pos)&&!s.feet.has(pos)){
      s.feet.add(pos); s.totalFeet++;s.score+=100;
      return s.feet.size===3?"このエリアの足跡がすべてそろいました。灯台を目指そう。":"足跡を見つけました。100点。";
    }
    if(pos===level.beacon&&!s.lit&&s.feet.size===3){
      s.lit=true;s.lights++;s.score+=150;return "灯台に灯りをともしました。光のかけらが現れました。";
    }
    if(s.lit&&level.sparks.includes(pos)&&!s.wisps.has(pos)){
      s.wisps.add(pos);s.score+=25;return "光のかけらを集めました。25点。";
    }
    return "";
  }

  // The core stays independent of browsers and the wall clock for Node tests.
  if(typeof module==="object" && module.exports) Object.assign(module.exports,{COLUMNS,ROWS,DURATION,PHASE,levels,start,tick,target,adjacent,move});
  if(typeof document==="undefined") return;

  const locale=window.KudouLocale;
  const $=id=>document.getElementById(id);
  const intro=$("intro"), play=$("play"), result=$("result"), board=$("board");
  const announce=$("announce"), pad=document.querySelector(".pad");
  const cells=[];
  let state=null,timer=null, paintedArea=-1;
  const keys={ArrowUp:"up",ArrowLeft:"left",ArrowDown:"down",ArrowRight:"right",
              w:"up",a:"left",s:"down",d:"right"};
  const fmt=ms=>{const sec=Math.max(0,Math.ceil(ms/1000));return Math.floor(sec/60)+":"+String(sec%60).padStart(2,"0");};
  const change=locale.text;
  for(let i=0;i<COLUMNS*ROWS;i++){
    const el=document.createElement("button");
    el.type="button";el.className="cell";el.tabIndex=-1;el.dataset.pos=String(i);
    const glyph=document.createElement("span");glyph.className="symbol";glyph.setAttribute("aria-hidden","true");
    el.append(glyph);board.append(el);cells.push([el,glyph]);
  }
  function screen(phase) {
    intro.hidden=phase!=="intro";play.hidden=phase!=="play";result.hidden=phase!=="result";
  }
  function drawBoard() {
    const l=levels[state.area];board.dataset.area=state.area;paintedArea=state.area;
    for(let i=0;i<cells.length;i++){
      const [el,g]=cells[i];
      const wall=l.walls.includes(i), player=i===state.pos;
      const near=!wall&&adjacent(state.pos,i);
      const name=player?"現在地":wall?"通れない地形":i===l.beacon?state.lit?"点灯済みの灯台":"灯台":
        l.feet.includes(i)&&!state.feet.has(i)?"足跡":state.lit&&l.sparks.includes(i)&&!state.wisps.has(i)?"光のかけら":"通路";
      el.className="cell "+(wall?"wall":"open")+(player?" player":"");
      el.dataset.near=near?"true":"false";el.disabled=!near;
      const row=Math.floor(i/COLUMNS)+1,col=i%COLUMNS+1;
      locale.label(el,name+"、"+row+"行 "+col+"列",locale.en(name)+", row "+row+" column "+col);
      const style={ "現在地":["●","is-you"], "灯台":["◆","is-beacon"], "点灯済みの灯台":["◆","is-lit"],
                    "足跡":["••","is-foot"], "光のかけら":["✦","is-spark"] }[name]||["",""];
      g.textContent=style[0];g.className="symbol "+style[1];
    }
  }
  function draw() {
    const l=levels[state.area];
    change($("area"),l.name);change($("area-number"),(state.area+1)+" / 3");
    change($("time"),fmt(DURATION-state.elapsed));
    change($("score"),String(state.score));
    const left=fmt((state.area+1)*PHASE-state.elapsed);
    change($("phase"),(state.area===2?"探索終了まで ":"次のエリアまで ")+left,(state.area===2?"Explore for ":"Next area in ")+left);
    change($("mission"),state.lit?"灯台点灯！ 光のかけら "+state.wisps.size+" / 4":
      "足跡 "+state.feet.size+" / 3"+(state.feet.size===3?" ・ 灯台へ":""),
      state.lit?"Beacon lit! Sparks "+state.wisps.size+" / 4":"Tracks "+state.feet.size+" / 3"+(state.feet.size===3?" · To the beacon":""));
  }
  function finish(){
    clearInterval(timer);timer=null;
    $("final-score").textContent=state.score;
    $("final-feet").textContent=state.totalFeet+" / 9";
    $("final-lights").textContent=state.lights+" / 3";
    change($("final-note"),state.lights===3?"三つの灯台すべてに灯りがともりました。":"まだ灯りを待つ灯台があります。もう一度、違う道を試してみましょう。");
    screen("result");$("result-title").focus();
  }
  function refresh(motion=null,destination=null) {
    if(!state||state.done)return;
    const now=Date.now();
    // Read time first so a move at a sector boundary cannot act on the old map.
    tick(state,now);
    if(state.done){finish();return;}
    let redraw=paintedArea!==state.area;
    if(redraw)change(announce,levels[state.area].name+"に入りました。","Entered "+locale.en(levels[state.area].name)+".");
    if(motion!==null||(!redraw&&destination!==null)){
      const p=motion!==null?target(state.pos,motion):destination, old=state.pos;
      if(p!==null){
        const msg=move(state,p,now);
        if(msg)change(announce,msg);
        redraw||=old!==state.pos;
      }
    }
    if(redraw)drawBoard();
    draw();
  }
  function begin() {
    if(timer!==null)clearInterval(timer);
    state=start(Date.now());paintedArea=-1;
    screen("play");refresh();pad.querySelector("button").focus();
    timer=setInterval(refresh,120);
  }
  $("start").addEventListener("click",begin);
  $("again").addEventListener("click",begin);
  board.addEventListener("click",ev=>{
    const hit=ev.target.closest("button[data-pos]");
    if(hit&&!hit.disabled)refresh(null,Number(hit.dataset.pos));
  });
  pad.addEventListener("click",ev=>{
    const b=ev.target.closest("button[data-move]");
    if(b)refresh(b.dataset.move);
  });
  window.addEventListener("keydown",ev=>{
    if(!state||state.done||ev.ctrlKey||ev.metaKey||ev.altKey)return;
    const dir=keys[ev.key]||keys[ev.key.toLowerCase()];
    if(typeof dir!=="string")return;
    ev.preventDefault();refresh(dir);
  });
})();
