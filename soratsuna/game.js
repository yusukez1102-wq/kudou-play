'use strict';
(() => {
const locale=window.KudouLocale;
const $ = id => document.getElementById(id);
const canvas=$('world'),ctx=canvas.getContext('2d'), tau=2*Math.PI;
const gates=Array.from({length:18},(_,i)=>({length:[162,175,151,168,181,157][i%6],omega:[.300,.311,.290,.305,.296,.313][i%6],aim:[.96,1.0,1.04,.93,1.02,.98][i%6]}));
const pos=(g,a)=>[218+Math.sin(a)*g.length,75+Math.cos(a)*g.length];
const format=t=>Math.floor(t/60).toString().padStart(2,'0')+':'+Math.floor(t%60).toString().padStart(2,'0');
let state,mode='start',elapsed=0,t0=0,losses=0,score=0,gesture=null;
const angle=(g,s)=>-1.14*Math.cos(s*g.omega);
const phase=(g,s)=>(s*g.omega)%tau;
const current=()=>gates[Math.min(state.index,gates.length-1)];
const ready=now=>state.type==='swing'&&phase(current(),(now-state.t)/1000)<Math.PI&&Math.abs(angle(current(),(now-state.t)/1000)-current().aim)<=.108;
function say(text,hot=false){locale.text($('hint'),text);$('hint').parentNode.dataset.ready=hot;}
function newState(){return {type:'wait',index:0,t:0};}
function start(){gesture=null;mode='play';state=newState();t0=performance.now();elapsed=0;losses=0;score=0;$('intro').hidden=$('result').hidden=true;$('hud').hidden=$('grapple').hidden=false;$('count').textContent='0 / 18';locale.text($('zone'),'薄明の谷');$('time').textContent='00:00';locale.text($('grapple'),'押して掛ける');say('押し続けてフックを掛ける');$('grapple').focus({preventScroll:true});}
function stop(win){mode='result';gesture=null;$('hud').hidden=$('grapple').hidden=true;$('result').hidden=false;locale.text($('finish'),win?'18の浮島を踏破':'ここまでの記録');locale.text($('stats'),state.index+' / 18 区間 · '+format(elapsed)+' · '+score+'点 · 落下 '+losses+'回',state.index+' / 18 sections · '+format(elapsed)+' · '+score+' points · Falls '+losses);$('again').focus({preventScroll:true});say('結果を記録しました');}
function press(kind){if(mode!=='play'||state.type!=='wait'||gesture!==null)return;gesture=kind;state={...state,type:'swing',t:performance.now()};}
function release(kind,abort=false){if(gesture!==kind||mode!=='play'||state.type!=='swing')return;gesture=null;
 const now=performance.now(),g=current(),a=angle(g,(now-state.t)/1000),ok=!abort&&ready(now),[x,y]=pos(g,a);
 const xs=448+(a-g.aim)*195;
 state={...state,type:'flight',t:now,x,y,xs,ok}; if(!ok)losses++;
}
function cancel(){if(gesture!==null)release(gesture,true);}
$('start').addEventListener('click',start);$('again').addEventListener('click',start);
addEventListener('keydown',e=>{if(mode==='play'&&e.code==='Space'&&!e.altKey&&!e.ctrlKey&&!e.metaKey){e.preventDefault();if(!e.repeat)press('space');}});
addEventListener('keyup',e=>{if(mode==='play'&&e.code==='Space'){e.preventDefault();release('space');}});
$('grapple').addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0)return;e.preventDefault();$('grapple').setPointerCapture(e.pointerId);press(e.pointerId);});
$('grapple').addEventListener('pointerup',e=>{e.preventDefault();release(e.pointerId);});
$('grapple').addEventListener('pointercancel',e=>release(e.pointerId,true));
$('grapple').addEventListener('lostpointercapture',e=>release(e.pointerId,true));
addEventListener('blur',cancel);document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel();});
const palettes=[['#14364a','#14958d'],['#29294d','#a888da'],['#513439','#f59f80']];
function txt(x,y,s,color='#eff8fb',align='center',n=15){ctx.fillStyle=color;ctx.textAlign=align;ctx.font='700 '+n+'px system-ui,sans-serif';ctx.fillText(locale.t(s),x,y);}
function poly(pts,fill){ctx.fillStyle=fill;ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();}
function line(a,b,stroke,width=2){ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
function circle(x,y,r,fill){ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fillStyle=fill;ctx.fill();}
function island(x,y,size,accent){poly([[x-size,y],[x+size,y],[x+size*.63,y+18],[x+9,y+35],[x-size*.70,y+19]],'#142634');line([x-size,y],[x+size,y],accent,4);}
function draw(now){
 if(mode==='play'){elapsed=(now-t0)/1000;if(state.type==='flight'&&now-state.t>=1600){if(state.ok){state.index++;score+=100;}state={...state,type:'wait',t:now};if(state.index===18)stop(true);}if(elapsed>=600&&mode==='play')stop(false);}
 const rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2),w=Math.round(rect.width*dpr),h=Math.round(rect.height*dpr);
 if(w<1||h<1){requestAnimationFrame(draw);return;}if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
 const g=current(),sec=(now-state.t)/1000,index=state.index,band=Math.min(2,Math.floor(index/6)),[back,accent]=palettes[band];
 ctx.setTransform(1,0,0,1,0,0);const sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#101b30');sky.addColorStop(1,back);ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
 const scale=Math.min(w/570,h/342);ctx.setTransform(scale,0,0,scale,(w-570*scale)/2,(h-322*scale)/2);
 for(let i=0;i<32;i++)circle(14+(i*83)%560,23+(i*47)%216,i%5===0?1.6:.75,'#a4c4ce85');
 poly([[0,285],[66,234],[109,270],[173,216],[244,280],[321,204],[357,249],[407,219],[486,252],[542,209],[570,242],[570,325],[0,325]],'#041e2c77');
 poly([[0,299],[63,278],[131,301],[175,274],[236,303],[354,267],[395,294],[470,282],[523,305],[570,275],[570,326],[0,326]],'#0a1926');
 const t=state.type;
 const win=t==='swing'&&ready(now);
 island(76,236,47,accent);island(448,225,38,win?'#ffc478':accent);
 ctx.setLineDash([3,7]);ctx.beginPath();ctx.ellipse(218,75,g.length,g.length,0,.46,Math.PI-.43);ctx.strokeStyle='#a4deea8c';ctx.lineWidth=1.5;ctx.stroke();ctx.setLineDash([]);
 const tip=pos(g,g.aim),a=pos(g,g.aim-.10),b=pos(g,g.aim+.10);
 line(a,b,win?'#ffc478':'#c9e0e1',4);poly([[tip[0],tip[1]-19],[tip[0]+5,tip[1]-27],[tip[0]-5,tip[1]-27]],'#ffc478');
 circle(218,75,8,accent);circle(218,75,3,'#f2f7ff');txt(218,55,'フック支点','#ecf7fc');
 let xy=[76,225];if(t==='swing'){xy=pos(g,angle(g,sec));line([218,75],xy,win?'#ffc478':'#d3eefb',2.4);}
 else if(t==='flight'){const v=Math.min(1,sec/1.6), x=state.x+(state.xs-state.x)*v;xy=[x,state.y+(214-state.y)*v-72*Math.sin(Math.PI*v)+(state.ok?0:150*v*v)];}
 circle(...xy,8,'#0e2938');circle(xy[0],xy[1],5.2,win?'#ffba6d':'#f8ffff');
 txt(448,195,'次の浮島','#e3f2fb');if(win)txt(379,116,'今だ：離す','#ffd79a','center',21);
 if(mode==='play'){
  locale.text($('zone'),['薄明の谷','紫雲の列','残照の崖'][band]);$('count').textContent=index+' / 18';$('time').textContent=format(elapsed);
  locale.text($('grapple'),t==='wait'?'押して掛ける':t==='swing'?(win?'今だ：離す':'押し続ける'):'着地を待つ');
  say(t==='wait'?(losses&&state.ok===false?'落下：もう一度フックを掛けよう':'押し続けてフックを掛ける'):t==='flight'?(state.ok?'着地へ':'角度が外れました'):(win?'今だ：キー・ボタンを離す':'振れを待ち、合図で離す'),win);
 }
 requestAnimationFrame(draw);
}
state=newState();requestAnimationFrame(draw);
})();
