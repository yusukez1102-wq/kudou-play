"use strict";
(() => {
 const locale=window.KudouLocale;
 const G=document.getElementById.bind(document), cvs=G("course"),cx=cvs.getContext("2d");
 const DURATION=183000, START=2600, SECTOR=61000, WIDTH=960, HEIGHT=450;
 const themes=[["#314e64","#d68c7e","#a9c9c1","風の谷"],["#143448","#568090","#8ed0c8","青い壁"],["#1b2f5b","#84636f","#dfc689","星の稜線"]];
 let mode="ready",begin=0,elapsed=0,gates=[],idx=0,wall=-1,x=-1,points=0,combo=0,best=0,hits=0,miss=0,animate=0,lastT=0;
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 function sequence(){
   const out=[];let t=START,i=0;
   while(t<DURATION-1000){
      const sector=Math.floor(t/SECTOR), d=i%2===0?1:-1;
      out.push({t,d,sector});
      t+=[3250,2850,2420][sector]+([0,160,-130,230][i%4]);i++;
   }
   return out;
 }
 function scene(k,progress){
   const [a,b,glow]=themes[k], grad=cx.createLinearGradient(0,0,WIDTH,HEIGHT);
   grad.addColorStop(0,a);grad.addColorStop(1,b);cx.fillStyle=grad;cx.fillRect(0,0,WIDTH,HEIGHT);
   for(let i=0;i<6;i++){
     cx.fillStyle=i%2?"#e0e7bc24":"#13273b64";
     const shift=progress*(7+i*3)%60;
     cx.beginPath();cx.moveTo(0,300+i*19-shift);
     for(let j=0;j<9;j++)cx.lineTo(j*120,270+i*23+Math.sin(i*2+j*.91)*55-shift);
     cx.lineTo(WIDTH,HEIGHT);cx.lineTo(0,HEIGHT);cx.fill();
   }
   for(const dir of [-1,1]){
     cx.save();cx.translate(dir<0?0:WIDTH,0);cx.scale(dir<0?1:-1,1);
     cx.fillStyle="#132931";cx.beginPath();cx.moveTo(0,0);cx.lineTo(195,0);
     for(let i=0;i<11;i++)cx.lineTo(169+Math.sin(i*1.3)*24,i*45);cx.lineTo(0,HEIGHT);cx.fill();
     cx.strokeStyle=glow;cx.lineWidth=2;cx.beginPath();cx.moveTo(182,0);cx.lineTo(158,HEIGHT);cx.stroke();
     for(let i=0;i<7;i++){const y=(i*73+progress*122)%520-33;cx.fillStyle=i%2?"#275057":"#28444d";cx.beginPath();cx.moveTo(0,y);cx.lineTo(132+(i%3)*13,y-35);cx.lineTo(145,y+11);cx.lineTo(36,y+24);cx.fill();}
     cx.restore();
   }
   cx.strokeStyle="#e7f0eab0";cx.lineWidth=2;cx.beginPath();cx.moveTo(10,250);cx.lineTo(950,250);cx.stroke();
   const g=gates[idx];
   if(mode==="run"&&g){
     const y=250-clamp((g.t-elapsed),-410,2900)*.079;const gx=g.d<0?193:767;
     cx.fillStyle="#f5d8894c";cx.beginPath();cx.arc(gx,y,40,0,Math.PI*2);cx.fill();
     cx.fillStyle="#f5d889";cx.beginPath();cx.arc(gx,y,16,0,Math.PI*2);cx.fill();
     cx.fillStyle="#203936";cx.textAlign="center";cx.font="bold 21px sans-serif";cx.fillText(g.d<0?"‹":"›",gx,y+7);
   }
   const px=WIDTH/2+x*277, py=250-Math.sin(Math.PI*(x+1)/2)*48;
   cx.fillStyle="#101b20a0";cx.beginPath();cx.ellipse(px,py+28,24,7,0,0,Math.PI*2);cx.fill();
   cx.fillStyle="#a7e3d5";cx.beginPath();cx.arc(px,py-8,10,0,Math.PI*2);cx.fill();
   cx.fillStyle="#f5d889";cx.beginPath();cx.moveTo(px-14,py+5);cx.lineTo(px+13,py+3);cx.lineTo(px+5,py+20);cx.lineTo(px-8,py+17);cx.fill();
   cx.fillStyle="#edf4e7";cx.fillRect(px-10,py+19,10,3);cx.fillRect(px+2,py+18,12,3);
   cx.fillStyle="#172a32";cx.fillRect(216,409,528,10);
   cx.fillStyle="#f5d889";cx.fillRect(216,409,528*clamp(elapsed/DURATION,0,1),10);
 }
 function hud(){
   const k=Math.min(2,Math.floor(elapsed/SECTOR)), left=Math.ceil((DURATION-elapsed)/1000),g=gates[idx];
   G("stage").textContent=(k+1).toString().padStart(2,"0")+" / 03";
   G("time").textContent=Math.floor(left/60)+":"+String(left%60).padStart(2,"0");
   G("score").textContent=points.toLocaleString("ja");G("combo").textContent=String(combo);
   locale.text(G("next"),!g?"あと少し":((g.d<0?"左":"右")+"の壁へ　｜　"+themes[k][3]),!g?"Almost there":(g.d<0?"Left wall":"Right wall")+" · "+locale.en(themes[k][3]));
   // Deterministic state is public only to the render tree for accessibility and read-only QA.
   G("next").dataset.side=g?String(g.d):"";
   G("next").dataset.offset=g?String(Math.round(g.t-elapsed)):"";
   for(const dir of [-1,1])G(dir<0?"left":"right").dataset.lit=(g?.d===dir&&Math.abs(g.t-elapsed)<=875)?"yes":"no";
 }
 function mark(s){locale.text(G("feedback"),s);}
 function play(){
    cancelAnimationFrame(animate);mode="run";gates=sequence();idx=0;wall=-1;x=-1;elapsed=points=combo=best=hits=miss=0;lastT=0;
    G("intro").hidden=true;G("done").hidden=true;
    for(const id of ["left","right"])G(id).disabled=false;
    begin=performance.now();mark("白い線まで合図を待つ");hud();frame(begin);G("left").focus({preventScroll:true});
 }
 function choose(d){
   if(mode!=="run")return;
   const g=gates[idx];if(!g)return;
   const error=performance.now()-begin-g.t;
   if(error< -900){mark("合図をもう少し待つ");return;}
   if(error>410)return;
   idx++;
   if(d===g.d){
     wall=d;hits++;combo++;best=Math.max(best,combo);
     const exact=Math.abs(error)<=230;points+=(exact?150:95)+Math.min(8,combo-1)*10;
     mark(exact?"ぴたり！":"壁継ぎ成功");
   }else{combo=0;miss++;mark("反対の壁。次の合図へ");}
   hud();
 }
 function finish(){
   mode="done";G("done").hidden=false;
   for(const id of ["left","right"])G(id).disabled=true;
   mark("走破");locale.text(G("summary"),points.toLocaleString("ja")+" 点",points.toLocaleString("en")+" points");
   locale.text(G("stats"),"成功 "+hits+" / "+gates.length+"　｜　最長連続 "+best+"　｜　タイム 3:03","Hits "+hits+" / "+gates.length+" · Best streak "+best+" · Time 3:03");
   G("again").focus({preventScroll:true});
 }
 function frame(now){
   if(mode!=="run")return;
   elapsed=clamp(now-begin,0,DURATION);
   while(gates[idx]&&gates[idx].t+410<elapsed){miss++;idx++;combo=0;mark("合図を通過。次から戻れます");}
   const dt=lastT?Math.min(55,now-lastT):16;lastT=now;
   x+=(wall-x)*Math.min(1,dt*.012);
   const k=Math.min(2,Math.floor(elapsed/SECTOR));scene(k,elapsed/1000);hud();
   if(elapsed===DURATION){finish();return;}animate=requestAnimationFrame(frame);
 }
 G("start").addEventListener("click",play);G("again").addEventListener("click",play);
 G("left").addEventListener("click",()=>choose(-1));G("right").addEventListener("click",()=>choose(1));
 document.addEventListener("keydown",e=>{
  if(mode!=="run"||e.repeat)return;
  const d=({ArrowLeft:-1,ArrowRight:1,a:-1,d:1,A:-1,D:1})[e.key];
  if(d){e.preventDefault();choose(d);}
 });
 scene(0,0);
})();
