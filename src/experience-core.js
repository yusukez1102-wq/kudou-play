import {AchievementTracker,migrateAchievements,validAchievements} from './achievement-core.js';
// Only logical global coordinates enter records. No live collider references are saved.
export const EXPERIENCE_VERSION=3;
export const LIMITS=Object.freeze({events:1,eventSeconds:90,eventGap:48,eventDistance:900,sites:2,siteDistance:1100,trail:160,fragments:36,replayFrames:600,replays:3,clips:3,clipBytes:12000000,storeBytes:1800000});
export const NAMES=['移動コンボ','ニアミスボーナス','滞空チャレンジ','最高速度記録','移動距離記録','スタイル評価','コンボフィニッシュ','スピード維持','移動リプレイ','チェインボーナス','高低差ボーナス','環境利用スコア','巨大生物の出現','隕石落下','エネルギーの嵐','逃走するドローン','高速移動する列車','空中リング群','崩壊する巨大建造物','追跡者の出現','巨大な衝撃波','空間異常','浮遊島の出現','NPCとの偶発レース','隠された絶景','未知の生物','秘密エリア','ランダム生成ダンジョン','超巨大建造物','世界の異常現象','隠し収集物','空中の秘密ルート','古代遺跡','動く都市','地形コレクション','発見ランキング','衝撃波','地形破壊','建造物の崩壊','動く足場','環境連鎖','風の流れ','水面移動','巨大生物への飛び乗り','植物の反応','光の軌跡','世界への落書き','環境音の変化','ゴーストレース','世界記録への挑戦','ランダムチェックポイント','タイムアタック','逃走チャレンジ','追跡チャレンジ','移動ビンゴ','デイリーミッション','スタイルランク','移動実績','自動ハイライト','世界横断チャレンジ'];
export const hash=(a,b=0,s=23023)=>{let n=Math.imul(a|0,374761393)^Math.imul(b|0,668265263)^s;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;};
const tokyoFormatter=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'});export const tokyoDay=(now=new Date())=>tokyoFormatter.format(now);
export function daily(now){const date=tokyoDay(now),seed=Number(date.replaceAll('-',''));return {date,kind:['distance','air','actions'][Math.floor(hash(seed)*3)],target:[800,12,8][Math.floor(hash(seed)*3)]};}
const fresh=()=>({version:EXPERIENCE_VERSION,records:{walk:{},flight:{}},discoveries:{},achievements:[],runs:[],replays:[],daily:{},bingo:[],settings:{events:true,sound:false,recording:false,trails:true,drawing:false},results:[],discoveryRuns:[]});
const safeNumber=v=>Number.isFinite(v)&&v>=0&&v<1e10;
const isRecordObject=row=>row!==null&&typeof row==='object'&&!Array.isArray(row);
const encounterResult=row=>isRecordObject(row)&&Number.isInteger(row.id)&&row.id>=1&&row.id<=NAMES.length&&
 typeof row.success==='boolean'&&(row.reason==null||typeof row.reason==='string');
const discoveryRun=row=>isRecordObject(row)&&Number.isSafeInteger(row.id)&&row.id>=0&&
 typeof row.date==='string'&&safeNumber(row.score)&&Number.isInteger(row.count)&&safeNumber(row.count);
export function decodeRecord(raw){if(raw==null)return {data:fresh(),message:''};if(raw.length>LIMITS.storeBytes)return {data:fresh(),message:'記録が容量上限を超えています。書き出して復旧してください。',readonly:true};try{const x=JSON.parse(raw);if(x.version===1){x.version=2;x.results??=[];}if(![2,3].includes(x.version)||!x.records||!isRecordObject(x.records.walk)||!isRecordObject(x.records.flight)||!x.settings||!isRecordObject(x.discoveries)||!Array.isArray(x.replays)||!Array.isArray(x.achievements))throw Error();const d={...fresh(),...x};if(['events','sound','recording','trails'].some(k=>typeof d.settings[k]!=='boolean')||d.settings.drawing!==undefined&&typeof d.settings.drawing!=='boolean')throw Error();for(const v of Object.values(d.discoveries))if(v?.id===26&&!Array.isArray(v.position)&&finiteVector([v.position?.x,v.position?.y,v.position?.z],3))v.position=[v.position.x,v.position.y,v.position.z];if(Object.values(d.discoveries).some(v=>!v||!finiteVector(v.position,3)||typeof v.title!=='string'||typeof v.rarity!=='string'))throw Error();if(!Array.isArray(d.bingo)||!d.daily||Array.isArray(d.daily)||typeof d.daily!=='object')throw Error();for(const lane of ['walk','flight'])for(const v of Object.values(d.records[lane]))if(!safeNumber(v))throw Error();for(const v of Object.values(d.daily))if(!v||!safeNumber(v.value)||typeof v.done!=='boolean'||!['air','actions','distance'].includes(v.kind))throw Error();if(d.bingo.some(v=>typeof v!=='string'||v.length>80)||d.achievements.some(v=>typeof v!=='string'||v.length>80))throw Error();
 // Validate the original rows before trimming, so an invalid record cannot be saved over.
 if(!Array.isArray(d.runs)||!d.runs.every(isRecordObject)||
    !Array.isArray(d.results)||!d.results.every(encounterResult)||
    !Array.isArray(d.discoveryRuns)||!d.discoveryRuns.every(discoveryRun))throw Error();
 d.discoveryRuns=d.discoveryRuns.slice(-20);d.runs=d.runs.slice(-30);d.results=d.results.slice(-60);
 if(d.replays.some(r=>!validReplay(r)))throw Error();d.replays=d.replays.slice(-LIMITS.replays);if(Object.keys(d.discoveries).length>512||d.achievements.length>128)throw Error();d.version=EXPERIENCE_VERSION;
 // Mixed-version records can gain legacy names during migration. Validate the result before startup.
 if(!validAchievements(migrateAchievements(d)))throw Error();
 return {data:d,message:''};}catch{return {data:fresh(),message:'保存記録を読めません。元データは保護し、手帳から書き出し／初期化できます。',readonly:true};}}
export class RecordStore{
 #readFailed=false;

 constructor(storageOrFactory){
  this.key='kudou.experience.v3';
  let loaded;
  try{
   // Reading the browser's localStorage property can itself be denied.
   this.storage=typeof storageOrFactory==='function'?storageOrFactory():storageOrFactory;
   this.original=this.storage?.getItem(this.key)??this.storage?.getItem('kudou.experience.v2');
   loaded=decodeRecord(this.original);
  }catch{
   this.#readFailed=true;
   loaded={data:fresh(),message:'保存にアクセスできません。今回の記録は一時的です。',readonly:true};
  }
  Object.assign(this,loaded);this.saved=!this.message;
 }
 commit(data){if(this.readonly)return false;try{const raw=JSON.stringify(data);if(new TextEncoder().encode(raw).length>LIMITS.storeBytes)throw Error('容量上限');this.storage.setItem(this.key,raw);this.data=structuredClone(data);this.saved=true;this.message='';return true;}catch{this.saved=false;this.message='保存できません。手帳から書き出し、動画や記録を削除して再試行してください。';return false;}}
 reset(){
  if(this.#readFailed)return false;
  try{const data=fresh();migrateAchievements(data);this.storage.setItem(this.key,JSON.stringify(data));this.readonly=false;this.data=data;this.original=null;this.message='';this.saved=true;return true;}catch{return false;}
 }
}
const finiteVector=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<1e8);
export function validReplay(r){
 if(!r||r.version!==1||!Number.isInteger(r.seed)||!Array.isArray(r.frames)||r.frames.length<2||r.frames.length>LIMITS.replayFrames)return false;
 if(!safeNumber(r.duration)||r.duration>31)return false;
 if(r.world?.events&&(!Array.isArray(r.world.events)||r.world.events.length>8||r.world.events.some(e=>!Array.isArray(e.nodes)||e.nodes.length>160||e.nodes.some(n=>!finiteVector(n.pos,3)||!finiteVector(n.size,3)||n.size.some(v=>v<=0||v>10000)))))return false;
 return r.frames.every((f,i)=>finiteVector(f.position,3)&&Number.isFinite(f.t)&&f.t>=0&&(!i||f.t>r.frames[i-1].t)&&Number.isFinite(f.yaw)&&Number.isFinite(f.pitch)&&finiteVector(f.camera,3)&&typeof f.state==='string'&&(!f.velocity||finiteVector(f.velocity,3))&&(!f.cameraQuaternion||finiteVector(f.cameraQuaternion,4))&&(f.fov===undefined||Number.isFinite(f.fov)&&f.fov>=20&&f.fov<=140)&&(f.worldTime===undefined||safeNumber(f.worldTime))&&(f.visualTime===undefined||safeNumber(f.visualTime))&&(!f.environment||Array.isArray(f.environment)&&f.environment.length<=8&&f.environment.every(e=>typeof e.uid==='string'&&Array.isArray(e.poses)&&e.poses.length<=160&&e.poses.every(p=>finiteVector(p,4)&&Number.isInteger(p[0])&&p[0]>=0&&p[0]<160)&&Array.isArray(e.disabled)&&e.disabled.length<=160&&e.disabled.every(n=>Number.isInteger(n)&&n>=0&&n<160))));
}

export class ReplayBuffer{
 constructor(seed){this.seed=seed;this.frames=[];this.elapsed=0;this.sample=0;}
 reset(){this.frames=[];this.elapsed=0;this.sample=0;}
 push(dt,pose){this.elapsed+=dt;this.sample+=dt;if(this.sample<.05)return;this.sample%=.05;this.frames.push(structuredClone({...pose,t:this.elapsed}));if(this.frames.length>LIMITS.replayFrames)this.frames.shift();}
 save(score,world){if(this.frames.length<20)return null;const start=this.frames[0].t;return {version:1,seed:this.seed,score,world:structuredClone(world),frames:this.frames.map(f=>({...structuredClone(f),t:f.t-start})),duration:this.frames.at(-1).t-start};}
}
export function replayAt(r,t,{validated=false}={}){if(!validated&&!validReplay(r))return null;const a=r.frames;let i=0;while(i<a.length-2&&a[i+1].t<t)i++;const f=a[i],g=a[i+1],u=Math.max(0,Math.min(1,(t-f.t)/(g.t-f.t||1)));return {...f,position:f.position.map((v,j)=>v+(g.position[j]-v)*u),camera:f.camera.map((v,j)=>v+(g.camera[j]-v)*u),yaw:f.yaw+Math.atan2(Math.sin(g.yaw-f.yaw),Math.cos(g.yaw-f.yaw))*u,pitch:f.pitch+(g.pitch-f.pitch)*u};}
const ACTIONS=new Set(['jump','slide','slide_jump','dash','wall_jump','wall_run','double_jump','grapple','charge_jump','longJump','wallKick','wallClimb','burst','sidestep','climb']);
export class MovementLedger{
 constructor(data=fresh()){this.data=structuredClone(data);this.achievements=new AchievementTracker(this.data);this.sequence=0;this.clock=0;this.last=null;this.resetSegment();this.notes=[];this.totalDistance=0;this.nearSeen=new Map();this.environmentSeen=new Map();this.featureHits=new Set();}
 resetSegment(){this.combo=0;this.multiplier=1;this.actions=[];this.unique=new Set();this.lastActionAt=-10;this.lastActionPos=null;this.air=0;this.airDistance=0;this.fast=0;this.heightTravel=0;this.distanceSinceAction=0;this.smooth=0;this.turnSamples=0;this.score=0;this.lane=null;}
 note(id,value=1){this.featureHits.add(id);this.notes.push({id,value,t:this.clock});if(this.notes.length>60)this.notes.shift();}
 record(key,v){const r=this.data.records[this.lane];if(safeNumber(v)&&v>(r[key]||0)){r[key]=v;this.note(key==='speed'?4:key==='air'?3:key==='airDistance'?5:key==='fast'?8:6,v);}}
 award(points,id){this.score+=points*this.multiplier;this.note(id,points);}
 finish(reason='landing'){const result=this.combo>=4?{score:this.score,combo:this.combo,diversity:this.unique.size,lane:this.lane,reason}:null;if(result){this.note(7,this.combo);this.data.runs.push(result);this.data.runs=this.data.runs.slice(-30);}this.combo=0;this.multiplier=1;this.actions=[];this.unique.clear();return result;}
 step(dt,s,{eligible=true,discontinuity=false,near=[],contacts=[]}={}){
  this.achievements.bind(this.data);this.achievements.step(dt,s,{eligible,discontinuity,near,contacts});
  const p=s.position,old=this.last;this.last={position:[...s.position],velocity:[...s.velocity],speed:s.speed,grounded:s.grounded,recoveries:s.recoveries};this.sequence=Math.max(this.sequence,...(s.events||[]).map(e=>e.seq));const events=(s.events||[]).filter(e=>e.seq>(old?.eventSequence??0));const displacement=old?p.map((v,i)=>v-old.position[i]-(s.grounded?(s.supportVelocity?.[i]||0)*dt:0)):[0,0,0],d=Math.hypot(...displacement),lane=s.mode==='flight'?'flight':'walk';
  if(!old||!eligible||discontinuity||dt<=0||dt>.06||d>Math.max(4,dt*100)||s.recoveries!==old.recoveries||lane!==this.lane||events.some(e=>['restart','recovery'].includes(e.event))){this.resetSegment();this.lane=lane;this.last.eventSequence=this.sequence;return null;}
  this.last.eventSequence=this.sequence;this.clock+=dt;this.distanceSinceAction+=d;this.totalDistance+=d;if(d>.005)this.record('speed',Math.min(s.speed,d/dt));
  if(!s.grounded){this.air+=dt;this.airDistance+=Math.hypot(p[0]-old.position[0],p[2]-old.position[2]);this.record('air',this.air);this.record('airDistance',this.airDistance);}else{this.air=0;this.airDistance=0;}
  // Wall-run is airborne; creature/vehicle/any solid support is a landing. Flying has separate records.
  this.fast=s.speed>=25&&d/dt>=24?this.fast+dt:0;this.record('fast',this.fast);
  let result=s.grounded&&!old.grounded?this.finish():null;
  for(const e of events)if(ACTIONS.has(e.event)&&this.clock-this.lastActionAt>.2&&this.distanceSinceAction>=2){
   const anchor=contacts.find(x=>x.kind==='wall'||x.kind==='grapple')?.id;
   if(anchor&&this.environmentSeen.has(anchor)&&this.clock-this.environmentSeen.get(anchor)<15)continue;
   if(anchor)this.environmentSeen.set(anchor,this.clock);
   this.combo++;this.multiplier=1+Math.min(4,Math.floor(this.combo/3));this.unique.add(e.event);if(this.actions.at(-1)!==e.event&&this.actions.length)this.award(40,10);this.actions.push(e.event);this.actions=this.actions.slice(-20);this.lastActionAt=this.clock;this.distanceSinceAction=0;this.award(20,1);
  }
  if(this.clock-this.lastActionAt>4&&this.combo)result=this.finish('timeout')||result;
  const dy=Math.abs(displacement[1]);if(d>.01&&dy<dt*50){this.heightTravel+=dy;if(this.heightTravel>=10){this.award(Math.floor(this.heightTravel),11);this.heightTravel%=10;}}
  for(const n of near)if(n.clearance>.02&&n.clearance<.65&&s.speed>12&&d>.05&&!this.nearSeen.has(n.id)){this.nearSeen.set(n.id,this.clock);this.award(50,2);}
  for(const c of contacts)if(c.id&&d>.01&&s.speed>4&&this.clock-(this.environmentSeen.get('contact:'+c.id)??-100)>60){this.environmentSeen.set('contact:'+c.id,this.clock);this.award(60,12);}
  for(const map of [this.nearSeen,this.environmentSeen]){for(const [k,t]of map)if(this.clock-t>120)map.delete(k);while(map.size>256)map.delete(map.keys().next().value);}
  if(d>.02&&old.speed>4){const a=Math.atan2(s.velocity[0],s.velocity[2]),b=Math.atan2(old.velocity[0],old.velocity[2]),turn=Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));this.smooth+=Math.max(0,1-turn/(dt*6));this.turnSamples++;}
  this.style=Math.round(this.unique.size*120+Math.min(300,this.smooth/Math.max(1,this.turnSamples)*300)+this.combo*20);this.record('style',this.style);
  const bestStyle=Math.max(this.data.records.walk.style||0,this.data.records.flight.style||0);const rank=bestStyle>=1000?'空の筆者':bestStyle>=650?'流線の達人':bestStyle>=350?'旅の奏者':'歩みの旅人';if(this.data.rank!==rank){this.data.rank=rank;this.note(57,this.style);}

  const b=this.data.bingo??=[];for(const [name,yes]of [['跳躍',events.some(e=>e.event==='jump')],['壁走り',!!s.wall],['滑走',s.state==='SLIDE'],['鉤縄',s.state==='GRAPPLE'],['空中100m',this.airDistance>=100],['高速5秒',this.fast>=5]])if(yes&&!b.includes(name)){b.push(name);this.note(55);}
  if(b.length===6&&!this.data.bingoRewarded){this.data.bingoRewarded=true;this.award(500,55);}
  const dailyTask=daily(s.now),progress=this.data.daily[dailyTask.date]??={kind:dailyTask.kind,value:0,done:false};progress.value+=dailyTask.kind==='distance'?d:dailyTask.kind==='air'?(!s.grounded?dt:0):events.filter(e=>ACTIONS.has(e.event)&&d>.01).length;if(progress.value>=dailyTask.target&&!progress.done){progress.done=true;this.award(300,56);}for(const key of Object.keys(this.data.daily).sort().slice(0,-8))delete this.data.daily[key];return result;
 }
 snapshot(){return {score:Math.round(this.score),combo:this.combo,multiplier:this.multiplier,air:this.air,airDistance:this.airDistance,fast:this.fast,style:this.style||0,rank:this.data.rank,lane:this.lane,hits:[...this.featureHits],distance:this.totalDistance};}
}

export const obstacleIdentity=b=>b.experienceNode||b.creatureId||b.landmarkId||b.plantId||b.id.replace(/:\d+$/,'');
