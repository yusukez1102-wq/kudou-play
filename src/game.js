import {createExperience} from './experience-runtime.js';
import {LANDMARK_NAMES} from './landmark-sites.js';
import {ControlInput} from './control-input.js';
import {keyboardLookDelta,keyboardLookKeys,pointerTransition} from './keyboard-fallback.js';
import {FormWheel} from './form-wheel.js';
import {AccelerationEnvelope,ACCEL_CAMERA} from './acceleration.js';
import {createPropulsion} from './propulsion-fx.js';
import * as THREE from '../vendor/three.module.js';
import {Player,T,clamp} from './physics.js';
import {IslandPlayer} from './island-player.js';
import {CAMERA,viewBasis,shoulderOffset,RETICLE,aimNdc,FreeLook,cameraPlacement} from './view.js';
import {buildCity,SPAWNS,checkpoints} from './city.js';
import {buildStreamCity} from './stream-city.js';
import {buildContinuumCity} from './continuum-city.js';
import {ContinuumPlayer} from './continuum-player.js';
import {lookDelta} from './settings.js';
import {loadMouseSensitivity,saveMouseSensitivity,saveMouseSensitivityAxis,defaultMouseSensitivity} from './mouse-settings.js';
import {BY_ID} from './skills.js';
import {buildCharacter} from './character.js';
import {CAST,loadCast,saveCast} from './cast.js';

const $=id=>document.getElementById(id),canvas=$('game'),qa=new URLSearchParams(location.search).get('qa')==='1';
let renderer,scene,camera,city,avatar,player,playing=false,started=false,manual=false,tick=0,route=0,lastEvent=0;
const faults=[],frames=[],seen=new Set(),controls=new ControlInput();
const freeLook=new FreeLook(),formWheel=new FormWheel();let modeHeld=false;
let inputMode='paused',lockAttempt=0;
const heldLook=new Set();
const keyboardHint=$('keyboardHint');
function showInputMode(mode){inputMode=mode;keyboardHint.hidden=mode!=='keyboard';}
const wheel=document.createElement('div');wheel.id='formWheel';wheel.className='hidden';wheel.setAttribute('role','status');wheel.innerHTML='<div class="form-title">形態を選択 <small>Eを離して確定</small></div><div class="form-options"><span data-form="walk"><b>徒歩</b><small>走る・跳ぶ・登る</small></span><i>E</i><span data-form="flight"><b>飛行</b><small>空へ・巨獣の背へ</small></span></div><div class="form-hint">マウスを左右へ · 中央で取消</div><em id="formCursor"></em>';document.body.append(wheel);
function showWheel(){wheel.classList.toggle('hidden',!formWheel.held);for(const el of wheel.querySelectorAll('[data-form]'))el.classList.toggle('selected',el.dataset.form===formWheel.selected);$('formCursor').style.transform=`translate(${formWheel.x}px,${formWheel.y}px)`;}
function hideWheel(){modeHeld=false;formWheel.cancel();showWheel();}
const fixedMap=new URLSearchParams(location.search).get('map')==='fixed';
const islandMap=false; // Floating island environment is paused, including legacy URL entry.
let travelled=0,propulsion,experience;const acceleration=new AccelerationEnvelope();const speedFx=document.createElement('div');speedFx.className='acceleration-screen';speedFx.setAttribute('aria-hidden','true');document.body.append(speedFx);
function frameStatistics(){const a=[...frames].sort((a,b)=>a-b);return {samples:a.length,median:a[Math.floor(a.length*.5)]||0,p95:a[Math.floor(a.length*.95)]||0,p99:a[Math.floor(a.length*.99)]||0,max:a.at(-1)||0,over100:a.filter(v=>v>100).length};}
let sensitivity=loadMouseSensitivity({getItem:key=>localStorage.getItem(key)});
const reticle=document.querySelector('.crosshair');reticle.style.left=`calc(50% + ${RETICLE.x}px)`;reticle.style.top=`calc(50% + ${RETICLE.y}px)`;
function clearInput(){acceleration.reset();propulsion?.clear();speedFx.style.opacity=0;hideWheel();freeLook.cancel();controls.clear();heldLook.clear();if(player){player.cancelSkills('pause');player.slotPrevious={};player.grapplePrevious=false;}}
function fatal(e){hideWheel();lockAttempt++;showInputMode('paused');document.body.classList.add('failed');if(document.pointerLockElement===canvas)document.exitPointerLock();faults.push(String(e));$('fatalText').textContent='WebGL 2とハードウェア描画に対応するChromeで再度お試しください。詳細: '+String(e);$('fatal').classList.remove('hidden');$('loading').classList.add('hidden');playing=false;}
window.addEventListener('error',e=>fatal(e.message));window.addEventListener('unhandledrejection',e=>fatal(e.reason));
function toast(text){$('toast').textContent=text;$('toast').classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('toast').classList.remove('show'),2600);}
function pause(){
  const restoreFocus=inputMode==='keyboard';
  lockAttempt++;showInputMode('paused');experience?.pause();playing=false;clearInput();
  if(document.pointerLockElement===canvas)document.exitPointerLock();
  $('toast').classList.remove('show');
  if(started){$('entry').classList.add('hidden');$('pause').classList.remove('hidden');if(restoreFocus&&document.hasFocus()&&!document.hidden)$('resume').focus({preventScroll:true});}
  document.body.classList.remove('playing');
}
function beginInput(mode){
  showInputMode(mode);playing=true;clearInput();$('entry').classList.add('hidden');
  $('pause').classList.add('hidden');document.body.classList.add('playing');
}
function useKeyboard(attempt,event){
  if(attempt!==lockAttempt)return;
  const next=pointerTransition(inputMode,event,{visible:!document.hidden,replay:experience?.isReplay()});
  if(next==='keyboard'&&inputMode!=='keyboard')beginInput(next);
}
async function start(){
  if(experience?.isReplay()||inputMode==='pending')return;
  experience?.resume();started=true;canvas.focus({preventScroll:true});
  const attempt=++lockAttempt;
  showInputMode(pointerTransition(inputMode,'start'));
  if(typeof canvas.requestPointerLock!=='function'){useKeyboard(attempt,'rejected');return;}
  try{await canvas.requestPointerLock();}catch{useKeyboard(attempt,'rejected');}
}
function spawn(name){experience?.invalidate();acceleration.reset();propulsion?.clear();player.spawn={...(city.destination?.(name,player)||SPAWNS[name])};player.reset('restart');city.teleport?.();city.update?.(player,{full:true});cameraSnap=true;toast(name.startsWith('walker-')?'歩獣の生息地から探索できます':name.startsWith('biome-')?'街道から探索を始めます':name==='roof'?(fixedMap||islandMap?'近くの屋上から探索できます':'山頂から探索できます'):name==='practice'?(fixedMap||islandMap?'近くの登攀ルートから始めます':'岩山の地下道入口から始めます'):fixedMap?'出発点へ戻りました':'直近の安全な着地点へ戻りました');}
let previousCamera=null;
let cameraSnap=true,arm=CAMERA.arm,fov=CAMERA.fov,cameraDistance=CAMERA.arm;
try{
  renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',logarithmicDepthBuffer:true});renderer.setPixelRatio(Math.min(Math.max(devicePixelRatio,1.15),1.75));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
  scene=new THREE.Scene();scene.background=new THREE.Color(0xa2b4bb);scene.fog=fixedMap?new THREE.FogExp2(0xa2b4bb,.0035):(islandMap?new THREE.Fog(0xa2b4bb,88,162):new THREE.FogExp2(0xa2b4bb,.00055));
  camera=new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.08,fixedMap?700:islandMap?184:12000);
  scene.add(new THREE.HemisphereLight(0xdcebf3,0x737c72,2.2));
  const sun=new THREE.DirectionalLight(0xfff4df,2.7);sun.position.set(-45,80,-35);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-65;sun.shadow.camera.right=65;sun.shadow.camera.top=65;sun.shadow.camera.bottom=-65;sun.shadow.camera.near=1;sun.shadow.camera.far=220;sun.shadow.bias=-.0002;sun.shadow.normalBias=.045;scene.add(sun);scene.add(sun.target);
  city=fixedMap?buildCity(scene):islandMap?buildStreamCity(scene):buildContinuumCity(scene,{seed:Number(new URLSearchParams(location.search).get('seed'))||23023});city.setAspect?.(innerWidth/innerHeight);player=new (fixedMap?Player:islandMap?IslandPlayer:ContinuumPlayer)(city.world,fixedMap?SPAWNS.street:city.initialSpawn?.()||{x:32,y:.02,z:32,yaw:0});city.update?.(player,{full:true});avatar=buildCharacter(scene);propulsion=createPropulsion(scene);avatar.setVariant(loadCast({getItem:key=>localStorage.getItem(key)}));player.suspendSkills();
  if(!fixedMap&&!islandMap)experience=createExperience({scene,city,player,camera,canvas,avatar,pause,qa});
  if(fixedMap){document.title='KUDOU — 固定マップ / 復旧用';document.querySelector('.build').textContent='FIXED CITY / RECOVERY';document.querySelector('.location>span').textContent='固定マップ / 復旧用';document.querySelector('#entry p').textContent='復旧・操作比較用の固定マップです。';$('restart').textContent='出発点へ';}
  const marker=new THREE.Group();const ring=new THREE.Mesh(new THREE.TorusGeometry(.8,.035,5,32),new THREE.MeshBasicMaterial({color:0x8cf3df,transparent:true,opacity:.8}));marker.add(ring);const inner=new THREE.Mesh(new THREE.OctahedronGeometry(.16),new THREE.MeshBasicMaterial({color:0xb6ffeb}));marker.add(inner);scene.add(marker);
  const input=()=>controls.sample();
  function keyboardLook(dt){
    if(inputMode!=='keyboard'||formWheel.held)return;
    const [dx,dy]=keyboardLookDelta(heldLook,dt);
    if(freeLook.held)freeLook.move(dx,dy,player.pitch);
    else{player.yaw+=dx;player.pitch=clamp(player.pitch+dy,-1.35,1.45);}
  }
  const v=new THREE.Vector3(),target=new THREE.Vector3(),dir=new THREE.Vector3(),desired=new THREE.Vector3(),right=new THREE.Vector3(),avatarBounds=new THREE.Box3();
  const ropeGeometry=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3()]);
  const rope=new THREE.Line(ropeGeometry,new THREE.LineBasicMaterial({color:0xa4efdf}));rope.frustumCulled=false;scene.add(rope);
  const aimCamera=new THREE.PerspectiveCamera(),aimRay=new THREE.Raycaster(),aimPoint=new THREE.Vector3();let grappleTarget=null;
  function updateAim(){
    // Skills use the normal movement view, even while the observation camera returns.
    let source=camera;
    if(freeLook.active){const pose=cameraPlacement(city.world,player,player.yaw,player.pitch,arm,camera.aspect);aimCamera.copy(camera);aimCamera.position.fromArray(pose.position);aimCamera.lookAt(aimCamera.position.clone().add(new THREE.Vector3(...pose.basis.forward)));source=aimCamera;}
    source.updateMatrixWorld();aimRay.setFromCamera(new THREE.Vector2(...aimNdc(innerWidth,innerHeight)),source);
    const origin=aimRay.ray.origin.toArray(),direction=aimRay.ray.direction.toArray(),hit=city.world.ray(origin,direction,T.grappleRange);
    aimPoint.copy(aimRay.ray.origin).addScaledVector(aimRay.ray.direction,hit?.distance??T.grappleRange);
    player.aim={origin,direction,target:aimPoint.toArray(),dashDirection:aimPoint.clone().sub(new THREE.Vector3(player.x,player.y+CAMERA.pivot,player.z)).normalize().toArray()};
    grappleTarget=player.grappleCandidate();
    reticle.classList.toggle('target',!!grappleTarget);
  }
  function render(dt){
    freeLook.update(dt);const observation=freeLook.angles(player);
    if(city.update?.(player,{viewYaw:observation.yaw})){cameraSnap=true;propulsion.clear();acceleration.reset();}
    if(city.ready){const ready=city.ready();$('start').disabled=!ready;if(!started){$('loading').classList.toggle('hidden',ready);}}
    const pulse=acceleration.value;speedFx.style.opacity=String(pulse*.27);speedFx.style.setProperty('--pulse',String(pulse));
    const wantedArm=CAMERA.arm+ACCEL_CAMERA.arm*pulse,wantedFov=CAMERA.fov+ACCEL_CAMERA.fov*pulse;
    arm+=(wantedArm-arm)*(cameraSnap?1:Math.min(1,dt*12));fov+=(wantedFov-fov)*(cameraSnap?1:Math.min(1,dt*5));camera.fov=fov;camera.updateProjectionMatrix();
    const pose=cameraPlacement(city.world,player,observation.yaw,observation.pitch,arm,camera.aspect,cameraSnap?null:previousCamera,ACCEL_CAMERA.lower*pulse);
    dir.fromArray(pose.basis.forward);right.fromArray(pose.basis.right);target.fromArray(pose.pivot);cameraDistance=pose.distance;camera.position.fromArray(pose.position);previousCamera=pose.position;
    camera.lookAt(v.copy(camera.position).addScaledVector(dir,10));
    // Observation shoulder must not enter fallback dash/skill calculations.
    player.viewShoulder=freeLook.active?shoulderOffset(camera.aspect):v.copy(camera.position).sub(target).dot(right);
    document.body.classList.toggle('freelooking',freeLook.active);const lookLabel=freeLook.held?'見回し中 · 技能は元の照準方向':'視点を戻しています · 技能は元の照準方向';if($('lookStatus').textContent!==lookLabel)$('lookStatus').textContent=lookLabel;
    avatar.update(player,playing||manual?dt*formWheel.scale:0);avatar.root.updateMatrixWorld(true);propulsion.update(player,avatar,playing||manual?dt:0,pulse,playing||manual,camera.position);avatar.root.visible=cameraDistance>1.1&&(cameraDistance>2.1||!avatarBounds.setFromObject(avatar.root).expandByScalar(.18).containsPoint(camera.position));cameraSnap=false;updateAim();rope.visible=!!player.grapple;if(player.grapple){const a=ropeGeometry.attributes.position;a.setXYZ(0,player.x,player.y+1.1,player.z);a.setXYZ(1,...player.grapple.point);a.needsUpdate=true;}
    sun.target.position.set(player.x,player.y,player.z);sun.position.set(player.x-45,player.y+80,player.z-35);sun.target.updateMatrixWorld();
    const cp=checkpoints[route];marker.visible=fixedMap;marker.position.set(cp.x,cp.y,cp.z);marker.rotation.y=tick*.4;inner.position.y=Math.sin(tick*2)*.1;
    const distance=Math.hypot(player.x-cp.x,player.y+1-cp.y,player.z-cp.z);if(fixedMap&&playing&&distance<2){toast(cp.label+' / 次の目印へ');route=(route+1)%checkpoints.length;}
    $('speed').textContent=String(Math.round(player.speed*3.6)).padStart(3,'0');$('state').textContent=player.state;$('formLabel').textContent=player.locomotion==='flight'?'飛行 · SPACE 上昇 / CTRL 下降 / SHIFT 加速':'徒歩 · E長押しで形態選択';$('dashReady').textContent=player.locomotion==='flight'?'E HOLD · FORM / CTRL · LAND':player.ready?'AIR DASH READY':'AIR DASH USED';$('dashReady').style.opacity=player.ready?'1':'.45';$('meter').firstElementChild.style.width=Math.min(100,player.speed/T.maxHorizontal*100)+'%';$('routeText').textContent=fixedMap?checkpoints[route].label+'へ':'街道・森・歩獣を、その先へ';$('distance').textContent=Math.round(fixedMap?distance:travelled)+' m';
    const hook=$('skillF');hook.querySelector('b').textContent=player.grapple?'牽引中 / Fで解除':grappleTarget?'接続できます':'照準へ / 130m';hook.classList.toggle('active',!!player.grapple);hook.classList.toggle('unavailable',!player.grapple&&!grappleTarget);$('skillE').classList.toggle('active',formWheel.held);$('skillE').querySelector('b').textContent=formWheel.held?'マウスで選択 / 離して確定':'長押しで選択';
    $('area').textContent=city.area?.(player)||(player.y>5?'屋上 / 空中':player.x>40&&player.z<30&&player.z>-65?'練習区画':Math.abs(player.x)<15&&Math.abs(player.z)<15?'スクランブル交差点':Math.abs(player.x)>17?'路地 / 街区':'交差点への道');
    const ctx=$('minimap').getContext('2d'),w=180,h=130,scale=.55;ctx.fillStyle='#20343c';ctx.fillRect(0,0,w,h);ctx.save();ctx.translate(w/2,h/2);ctx.fillStyle='#778986';for(const b of city.solids){if(b.surface)continue;const ground=b.role?.endsWith('/bedrock')||b.id.startsWith('urban-island');if(b.id==='ground'||b.maxY<.5&&!ground)continue;ctx.fillStyle=ground?'#536f66':'#8fa894';if(b.points){ctx.beginPath();b.points.forEach((p,i)=>ctx[i?'lineTo':'moveTo']((p[0]-player.x)*scale,-(p[1]-player.z)*scale));ctx.closePath();ctx.fill();}else{const x=(b.minX-player.x)*scale,z=-(b.maxZ-player.z)*scale;ctx.fillRect(x,z,(b.maxX-b.minX)*scale,(b.maxZ-b.minZ)*scale);}}ctx.strokeStyle='#455a60';ctx.beginPath();ctx.moveTo(-90,0);ctx.lineTo(90,0);ctx.moveTo(0,-65);ctx.lineTo(0,65);ctx.stroke();ctx.strokeStyle='#a4efdf';if(fixedMap)ctx.strokeRect((cp.x-player.x)*scale-3,-(cp.z-player.z)*scale-3,6,6);ctx.rotate(-player.yaw);ctx.fillStyle='#c4fff0';ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(-4,4);ctx.lineTo(4,4);ctx.closePath();ctx.fill();ctx.restore();experience?.render(dt,playing||manual);renderer.render(experience?.replayScene()||scene,camera);
  }
  const eventText={wall_run:'WALL RUN / SPACEで壁蹴り',wall_jump:'WALL JUMP',slide_jump:'SLIDE JUMP',recovery:'落下から復帰しました',double_jump:'二段跳躍',sidestep:'横回避 / 前進を次へ',charge_jump:'溜め跳躍',grapple:'グラップル / Fで解除'};
  function advance(dt,i){if(experience?.isReplay())return;city.ensureSafety?.(player);updateAim();const px=player.x,pz=player.z,recoveries=player.recoveries,beforeSpeed=player.speed,beforeVertical=player.vy,beforeEvent=player.eventSequence;if(!formWheel.held)experience?.beforeStep(dt);player.step(dt,i);city.afterStep?.(player,dt);experience?.step(dt,{eligible:!formWheel.held,discontinuity:recoveries!==player.recoveries});const propelled=player.events.some(e=>e.seq>beforeEvent&&['dash','slide','slide_jump','jump','double_jump','charge_jump','wall_jump','wallKick','longJump','burst','wallClimb'].includes(e.event)),gain=Math.max(player.speed-beforeSpeed,propelled?player.vy-beforeVertical:0);acceleration.observe(beforeSpeed,beforeSpeed+gain,dt,{discontinuity:recoveries!==player.recoveries});if(recoveries===player.recoveries)travelled+=Math.hypot(player.x-px,player.z-pz);seen.add(player.state);tick+=dt;for(const e of player.events){if(e.seq>lastEvent){if(eventText[e.event])toast(eventText[e.event]);else if(BY_ID[e.event])toast(BY_ID[e.event].name+' / '+(BY_ID[e.event].mode==='hold'?'離すと終了':'発動'));else if(e.event.endsWith('_unavailable'))toast(BY_ID[e.event.slice(0,-12)]?.name+'：'+player.skillFeedback?.reason);}lastEvent=Math.max(lastEvent,e.seq);}}
  let last=performance.now(),acc=0,fpsTime=0,fpsCount=0;
  function frame(now){requestAnimationFrame(frame);const rawDt=(now-last)/1000;let dt=Math.min(rawDt,.05);last=now;if(!manual){if(playing){keyboardLook(dt);acc+=dt*formWheel.scale;for(let n=0;acc>=1/120&&n<8;n++,acc-=1/120)advance(1/120,input());}else acc=0;render(dt);}if(playing){frames.push(rawDt*1000);if(frames.length>3600)frames.shift();}fpsTime+=dt;fpsCount++;if(fpsTime>=.5){$('fps').textContent=Math.round(fpsCount/fpsTime)+' FPS';fpsTime=0;fpsCount=0;}}
  for(let i=0;i<24;i++)player.step(1/120,{});player.land=0;render(1/60);if(!city.ready||city.ready())$('loading').classList.add('hidden');requestAnimationFrame(frame);
  document.addEventListener('pointerlockchange',()=>{
    if(document.pointerLockElement===canvas){
      const next=pointerTransition(inputMode,'locked',{visible:!document.hidden,replay:experience?.isReplay()});
      if(next==='paused'){pause();return;}
      beginInput(next);
    }else if(inputMode==='mouse'){useKeyboard(lockAttempt,'unlocked');}
  });
  document.addEventListener('pointerlockerror',()=>{if(inputMode==='pending')useKeyboard(lockAttempt,'rejected');});
  document.addEventListener('mousemove',e=>{if(!playing||inputMode==='keyboard')return;if(formWheel.held){formWheel.move(e.movementX,e.movementY);showWheel();return;}const dx=-lookDelta(e.movementX,sensitivity.x),dy=-lookDelta(e.movementY,sensitivity.y);if(freeLook.held)freeLook.move(dx,dy,player.pitch);else{player.yaw+=dx;player.pitch=clamp(player.pitch+dy,-1.35,1.45);}});
  window.addEventListener('keydown',e=>{
    if(e.target.closest?.('input,select,button,textarea'))return;if(experience?.isReplay())return;
    if(inputMode==='keyboard'&&!e.altKey&&!e.ctrlKey&&!e.metaKey){
      if(keyboardLookKeys.has(e.code)){
        e.preventDefault();
        if(formWheel.held){
          if(e.code==='ArrowLeft'||e.code==='ArrowRight'){formWheel.move((e.code==='ArrowLeft'?-64:64)-formWheel.x,-formWheel.y);showWheel();}
        }else heldLook.add(e.code);
        return;
      }
      if(e.code==='KeyP'){
        e.preventDefault();if(!e.repeat&&experience?.save())toast('この端末に保存しました');return;
      }
    }
    if(!['KeyW','KeyA','KeyS','KeyD','Space','ShiftLeft','KeyR','KeyH','KeyQ','KeyE','KeyF','KeyV','ControlLeft','ControlRight','ShiftRight','KeyC'].includes(e.code))return;
    if(e.code==='KeyH'&&!e.repeat){e.preventDefault();if(playing||inputMode==='pending'){pause();}else if(started)start();else{$('entry').classList.add('hidden');$('pause').classList.remove('hidden');}return;}
    if(!playing)return;e.preventDefault();
    if(e.code==='KeyE'){if(!e.repeat&&!modeHeld){freeLook.cancel();modeHeld=true;formWheel.press();showWheel();}return;}
    if(e.code==='KeyQ')return;
    if(e.code==='KeyV'){if(!e.repeat&&!formWheel.held)freeLook.press();return;}
    if(e.code==='KeyR'&&!e.repeat){spawn('street');clearInput();return;}
    controls.down(e.code,e.repeat);
  });
  window.addEventListener('keydown',e=>{if(e.code==='Escape'&&(playing||inputMode==='pending'))pause();});
  window.addEventListener('keyup',e=>{heldLook.delete(e.code);controls.up(e.code);if(e.code==='KeyV')freeLook.release();if(e.code==='KeyE'){const selected=formWheel.release();modeHeld=false;showWheel();if(playing&&selected&&selected!==player.locomotion){if(player.toggleMode?.())toast(selected==='flight'?'飛行形態 · SPACE上昇 / CTRL下降':'徒歩形態 · 空中では重力で降下');else toast('立てる空間へ移動してから変形してください');}}});window.addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
  $('start').onclick=start;$('resume').onclick=start;$('menu').onclick=()=>{$('entry').classList.add('hidden');$('pause').classList.remove('hidden');pause();};canvas.onclick=()=>{if(!playing)start();};
  $('practice').onclick=()=>{spawn('practice');start();};$('roof').onclick=()=>{spawn('roof');start();};$('restart').onclick=()=>{route=0;spawn('street');start();};
  if(!fixedMap&&!islandMap){for(const el of [...$('destination').options])if(el.value.startsWith('landmark-'))el.remove();LANDMARK_NAMES.forEach((name,i)=>$('destination').add(new Option(name,'landmark-'+i)));}
  $('explore').onclick=()=>{spawn($('destination').value);start();};if(fixedMap||islandMap)document.querySelector('.discovery').hidden=true;
  $('quality').onchange=()=>{const low=$('quality').value==='low';renderer.setPixelRatio(low?Math.min(1,devicePixelRatio):Math.min(1.5,devicePixelRatio));renderer.shadowMap.enabled=!low;scene.traverse(o=>{if(o.material){const list=Array.isArray(o.material)?o.material:[o.material];for(const m of list)m.needsUpdate=true;}});renderer.setSize(innerWidth,innerHeight);toast(low?'軽量描画 / 影を省略':'標準描画 / 影あり');};
  function showSensitivity(){for(const axis of ['x','y']){const id=axis.toUpperCase();$('sensitivity'+id).value=String(sensitivity[axis]);$('sensitivityValue'+id).textContent=sensitivity[axis].toFixed(2)+'×';}}
  const sensitivityStorage={getItem:key=>localStorage.getItem(key),setItem:(key,value)=>localStorage.setItem(key,value)};
  function applySavedSensitivity(saved){
    if(saved){sensitivity=saved;$('sensitivityStatus').textContent='保存済み';}
    else $('sensitivityStatus').textContent='保存できませんでした。設定は変更されていません。';
    showSensitivity();
  }
  for(const axis of ['x','y'])$('sensitivity'+axis.toUpperCase()).oninput=e=>applySavedSensitivity(
    saveMouseSensitivityAxis(sensitivityStorage,axis,Number(e.target.value)));
  $('resetSensitivity').onclick=()=>{
    const defaults=defaultMouseSensitivity();
    applySavedSensitivity(saveMouseSensitivity(sensitivityStorage,defaults)?defaults:null);
  };showSensitivity();
  window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;city.setAspect?.(camera.aspect);camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fatal('描画コンテキストが失われました。ページを再読み込みしてください。');});
  // Render the actual articulated models into previews once; no external images.
  const previewRenderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});previewRenderer.setSize(150,160);previewRenderer.setPixelRatio(1);previewRenderer.outputColorSpace=THREE.SRGBColorSpace;previewRenderer.toneMapping=THREE.ACESFilmicToneMapping;
  const previewScene=new THREE.Scene();previewScene.add(new THREE.HemisphereLight(0xe6f2ef,0x66716e,3));const key=new THREE.DirectionalLight(0xffe6c7,3);key.position.set(-2,4,5);previewScene.add(key);
  const preview=buildCharacter(previewScene),previewCamera=new THREE.PerspectiveCamera(34,150/160,.1,20);previewCamera.position.set(1.5,1.5,3.4);previewCamera.lookAt(0,.95,0);preview.update({x:0,y:0,z:0,yaw:0,speed:0,grounded:true},0);
  for(const [index,c]of CAST.entries()){preview.setVariant(c.id);previewRenderer.render(previewScene,previewCamera);$('castPreview'+index).src=previewRenderer.domElement.toDataURL();}
  previewScene.traverse(o=>{o.geometry?.dispose();if(o.material){o.material.map?.dispose();o.material.dispose();}});previewRenderer.dispose();
  function showSkin(){for(const [i,c]of CAST.entries()){$('skin'+i).classList.toggle('selected',c.id===avatar.characterId);$('skin'+i).setAttribute('aria-pressed',String(c.id===avatar.characterId));}}
  function applySkin(id){if(saveCast({setItem:(key,v)=>localStorage.setItem(key,v)},id)){avatar.setVariant(id);$('skinStatus').textContent='保存済み · どちらの形態でも使用できます';}else $('skinStatus').textContent='保存できませんでした。スキンは変更されていません。';showSkin();}
  for(const [i,c]of CAST.entries())$('skin'+i).onclick=()=>applySkin(c.id);$('resetSkin').onclick=()=>applySkin('kai');showSkin();
  window.__kudou={snapshot:()=>({experience:experience?.snapshot(),...player.snapshot(),playing,freeLook:freeLook.snapshot(),character:avatar.characterId,modeHeld,formWheel:formWheel.snapshot(),input:{...controls.keys},gait:avatar.gait,sensitivity:{...sensitivity},world:city.snapshot?.()||null,globalPosition:city.position?.(player)||{x:player.x,y:player.y,z:player.z},travelled,aim:player.aim,reticle:{...RETICLE},seen:[...seen],faults:[...faults],render:{memory:{...renderer.info.memory},objects:scene.children.reduce((n,c)=>n+1+c.children.length,0),heap:performance.memory?.usedJSHeapSize||null,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,characterTriangles:avatar.triangles,instances:city.instances,cameraDistance,cameraArm:arm,fov,shoulder:player.viewShoulder,avatarVisible:avatar.root.visible},performance:frameStatistics(),propulsion:propulsion.snapshot(),acceleration:acceleration.snapshot(),bodyFacing:avatar.facing,intersecting:city.world.overlaps(player.x,player.y+.002,player.z,player.height-.004),build:'kudou-controls-20261027'})};
  if(qa)Object.assign(window.__kudou,{experience,simulate(seconds,i={},yaw=player.yaw){manual=true;player.yaw=yaw;for(let n=0;n<Math.round(seconds*120);n++)advance(1/120,i);return {...player.snapshot(),global:city.position?.(player)||{x:player.x,y:player.y,z:player.z}};}, toggleMode(){return player.toggleMode?.();},sockets(){return Object.fromEntries(['heelL','heelR','backL','backR'].map(n=>[n,avatar.socket(n).toArray()]));},stepVisual(dt,i={}){manual=true;for(let n=0;n<Math.round(dt*120);n++)advance(1/120,i);render(dt);return window.__kudou.snapshot();},freeze(){manual=true;},character(id){avatar.setVariant(id);render(1/60);},fixture(data,{liveInput=false,preserveEncounter=false}={}){clearInput();previousCamera=null;manual=true;playing=liveInput&&(document.pointerLockElement===canvas||inputMode==='keyboard');player.events=[];player.reset();Object.assign(player,data);if(!preserveEncounter)city.teleport?.();city.update?.(player,{full:true});cameraSnap=true;lastEvent=player.eventSequence;$('toast').classList.remove('show');render(1/60);},advance(seconds,i={}){manual=true;for(let n=0;n<Math.round(seconds*120);n++)advance(1/120,i);render(1/60);return window.__kudou.snapshot();},live(){manual=false;},look(yaw,pitch=player.pitch){player.yaw=yaw;player.pitch=clamp(pitch,-1.35,1.45);render(1/60);},render:()=>render(1/60),events:()=>player.events,boxes:()=>city.solids,bodyBounds:()=>{const b=new THREE.Box3().setFromObject(avatar.root);return {min:b.min.toArray(),max:b.max.toArray()};},project(point){return new THREE.Vector3(...point).project(camera).toArray();},reticleHit:(offset=RETICLE)=>{aimRay.setFromCamera(new THREE.Vector2(2*offset.x/innerWidth,-2*offset.y/innerHeight),camera);return avatar.root.visible?aimRay.intersectObject(avatar.root,true).map(h=>h.distance):[];},aim:()=>player.aim,grappleTarget:()=>grappleTarget?{box:grappleTarget.box.id,chunk:grappleTarget.box.chunkKey,distance:grappleTarget.distance}:null,camera:()=>({position:camera.position.toArray(),direction:camera.getWorldDirection(new THREE.Vector3()).toArray(),right:new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,0).toArray(),pivot:target.toArray(),fov,arm,aspect:camera.aspect,visible:avatar.root.visible})});
}catch(e){fatal(e);}
