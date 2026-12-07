import {ACHIEVEMENTS, BY_ID, LEGACY_IDS, METRICS} from './achievement-catalog.js';

const number = n => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 1e10;
const object = o => o && typeof o === 'object' && !Array.isArray(o);
const vector = v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
const SET_LIMITS = {walls:10,anchors:10,biomes:4,cells:50,landmarks:3,species:5};
export const freshAchievements = () => ({version:1,metrics:{},sets:{},unlocked:{},legacyNames:[]});

export function validAchievements(s) {
  if (!object(s) || s.version !== 1 || !object(s.metrics) || !object(s.sets) || !object(s.unlocked) || !Array.isArray(s.legacyNames)) return false;
  if (Object.entries(s.metrics).some(([k,v])=>!METRICS.has(k)||!number(v))) return false;
  if (Object.entries(s.sets).some(([k,v])=>!SET_LIMITS[k]||!Array.isArray(v)||v.length>SET_LIMITS[k]||new Set(v).size!==v.length||v.some(x=>typeof x!=='string'||x.length>160))) return false;
  if (Object.entries(s.unlocked).some(([id,v])=>!BY_ID.has(id)||!object(v)||!number(v.value)||typeof v.at!=='string'||v.at.length>40||typeof v.migrated!=='boolean')) return false;
  return s.legacyNames.length<=128 && s.legacyNames.every(x=>typeof x==='string'&&x.length<=80);
}

// v1/v2 records remain intact; the six historical titles map to stable IDs.
export function migrateAchievements(data) {
  if (data.achievementState !== undefined && !validAchievements(data.achievementState)) throw Error('Invalid achievement state');
  const s = data.achievementState ??= freshAchievements();
  for (const old of data.achievements || []) {
    const id = LEGACY_IDS[old] || (BY_ID.has(old) ? old : null);
    if (id && !s.unlocked[id]) s.unlocked[id] = {value:BY_ID.get(id).target,at:'',migrated:true};
    if (!id && !s.legacyNames.includes(old)) s.legacyNames.push(old);
  }
  data.achievements = Object.keys(s.unlocked);
  if(s.unlocked['world-007'])data.bingoRewarded=true;
  return s;
}

export function achievementRows(data) {
  const s = data.achievementState || freshAchievements();
  return ACHIEVEMENTS.map(a=>{const unlocked=s.unlocked[a.id];return {...a,unlocked:!!unlocked,at:unlocked?.at||'',migrated:!!unlocked?.migrated,value:unlocked?.value??(s.metrics[a.metric]||0),progress:Math.min(a.target,unlocked?.value??(s.metrics[a.metric]||0))};});
}

const ACTIONS = {jump:'jumps',slide_jump:'slideJumps',wall_jump:'wallJumps',dash:'dashes',slide:'slides',wall_run:'wallRuns',grapple:'grapples'};
export class AchievementTracker {
  constructor(data) { this.data=data; migrateAchievements(data); this.sequence=0; this.clock=0; this.last=null; this.pending=[]; this.modeJourney=[]; this.contactTimes=new Map();this.actionTimes=new Map();this.resetSegment(); }
  bind(data) { this.data=data; if(!data.achievementState) migrateAchievements(data); }
  suspend(){this.last=null;this.resetSegment();this.modeJourney=[];}
  resetSegment() {
    this.segmentDistance=0; this.startY=null; this.airDistance=0; this.airPeak=null; this.airMoved=0;
    this.jumpDashAir=false;this.airActions=new Set(); this.chain=[]; this.combo=0; this.chainAt=-10; this.actionDistance=2;
    this.streaks={}; this.distances={}; this.lastAngle=null; this.rider=null;
  }
  add(k,v) { if(METRICS.has(k)&&v>0) this.data.achievementState.metrics[k]=Math.min(1e10,(this.data.achievementState.metrics[k]||0)+v); }
  max(k,v) { if(METRICS.has(k)&&number(v)) this.data.achievementState.metrics[k]=Math.max(this.data.achievementState.metrics[k]||0,v); }
  set(k,value) { if(value==null)return;const list=this.data.achievementState.sets[k]??=[];const id=String(value).slice(0,160);if(!list.includes(id)&&list.length<SET_LIMITS[k]) list.push(id);this.max(k,list.length); }
  streak(k,yes,delta=0) { this.streaks[k]=yes?(this.streaks[k]||0)+delta:0;this.max(k,this.streaks[k]); }
  distance(k,yes,d) { this.distances[k]=yes?(this.distances[k]||0)+d:0;this.max(k,this.distances[k]); }
  checkpoint(now=new Date()) {
    const s=this.data.achievementState, fresh=[];
    for(const a of ACHIEVEMENTS) if(!s.unlocked[a.id]&&(s.metrics[a.metric]||0)+1e-7>=a.target) {
      const record={value:s.metrics[a.metric],at:now.toISOString(),migrated:false};
      s.unlocked[a.id]=record; this.data.achievements.push(a.id); fresh.push({...a,...record});
    }
    this.pending.push(...fresh); return fresh;
  }
  takeUnlocks() { return this.pending.splice(0); }
  inkLoop(now) { this.max('inkLoop',1); this.checkpoint(now); }
  step(dt,s,{eligible=true,discontinuity=false,contacts=[],near=[]}={}) {
    const previous=this.last, events=(s.events||[]).filter(e=>Number.isInteger(e.seq)&&e.seq>this.sequence);
    this.sequence=Math.max(this.sequence,s.eventsSequence||0,...events.map(e=>e.seq));
    this.last=vector(s.position)&&vector(s.velocity)?{...s,position:[...s.position],velocity:[...s.velocity]}:null;
    if(!this.last||!previous) {this.resetSegment();return;}
    const delta=s.position.map((v,i)=>v-previous.position[i]-(s.grounded?(s.supportVelocity?.[i]||0)*dt:0));
    const d=Math.hypot(...delta), raw=Math.hypot(...s.position.map((v,i)=>v-previous.position[i]));
    if(!eligible||discontinuity||!Number.isFinite(dt)||dt<=0||dt>.06||d>Math.max(4,dt*100)||raw>Math.max(6,dt*160)||s.recoveries!==previous.recoveries||events.some(e=>['restart','recovery'].includes(e.event))) {
      this.resetSegment(); if(discontinuity||raw>6||s.recoveries!==previous.recoveries)this.modeJourney=[];return;
    }
    if(s.mode!==previous.mode){this.resetSegment();return;}
    this.clock+=dt;this.startY??=s.position[1];
    const moving=d>.002 && d/dt> .5, speed=moving?Math.min(Number.isFinite(s.speed)?s.speed:0,d/dt):0;
    const walking=s.mode!=='flight', flight=!walking, slide=walking&&s.grounded&&s.state==='SLIDE', wall=walking&&s.wall, grapple=!!contacts.find(c=>c.kind==='grapple');
    if(moving) {
      this.add('distance',d); this.add(walking?'walkDistance':'flightDistance',d);this.add('movingTime',dt);if(s.grounded)this.add('groundTime',dt);
      this.segmentDistance+=d;this.max('segmentDistance',this.segmentDistance);this.actionDistance+=d;
      this.add('ascent',Math.max(0,delta[1]));this.add('descent',Math.max(0,-delta[1]));this.max('rise',s.position[1]-this.startY);
      if(s.grounded&&previous.grounded)this.add('groundAscent',Math.max(0,delta[1]));
      if(Number.isFinite(s.groundHeight)){const height=s.position[1]-s.groundHeight;this.max('height',Math.max(0,height));if(flight){this.max('flightHeight',Math.max(0,height));if(height>=2&&height<=10)this.add('lowFlightDistance',d);}}
      if(Number.isInteger(s.biome)&&s.biome>=0&&s.biome<4){this.add('biome'+s.biome,d);this.set('biomes',s.biome);}
      this.set('cells',`${Math.floor(s.position[0]/100)},${Math.floor(s.position[2]/100)}`);
      for(const c of contacts) {if(c.kind==='wall')this.set('walls',c.id);if(c.kind==='grapple')this.set('anchors',c.id);if(c.landmarkId)this.set('landmarks',c.landmarkId);}
      if(flight){this.add('flightTime',dt);this.add('flightAscent',Math.max(0,delta[1]));this.add('flightDescent',Math.max(0,-delta[1]));}
      let mode=this.modeJourney.at(-1);if(!mode||mode.mode!==s.mode){mode={mode:s.mode,d:0};this.modeJourney.push(mode);this.modeJourney=this.modeJourney.slice(-3);}mode.d+=d;
      if(this.modeJourney.length===3&&this.modeJourney.every(x=>x.d>=10)&&this.modeJourney.map(x=>x.mode).join(',')==='walk,flight,walk')this.max('walkFlightWalk',1);
      this.max('bothModes',Math.min(this.data.achievementState.metrics.walkDistance||0,this.data.achievementState.metrics.flightDistance||0));
    }
    this.streak('flightStreak',flight&&moving,dt);
    if(slide&&moving){this.add('slideDistance',d);this.max('slideSpeed',speed);}
    const downhill=slide&&s.downSlope>.055&&moving;
    if(downhill)this.add('downSlideDistance',d);
    this.streak('downSlideLongest',downhill,dt);this.distance('slideLongest',slide&&moving,d);
    if(wall&&moving)this.add('wallDistance',d);this.distance('wallLongest',wall&&moving,d);
    if(grapple&&moving)this.add('grappleDistance',d);this.distances.grappleStart=grapple?(this.distances.grappleStart??s.position[1]):null;
    if(grapple&&moving)this.max('grappleRise',s.position[1]-this.distances.grappleStart);
    this.streak('fast',speed>=25,dt);
    const angle=Math.atan2(s.velocity[0],s.velocity[2]),turn=this.lastAngle===null?0:Math.abs(Math.atan2(Math.sin(angle-this.lastAngle),Math.cos(angle-this.lastAngle)));
    this.streak('smooth',speed>=10&&turn<=dt*.7,dt);this.lastAngle=moving?angle:null;
    if(!s.grounded){this.airDistance+=Math.hypot(delta[0],delta[2]);this.airMoved+=d;this.airPeak=Math.max(this.airPeak??s.position[1],s.position[1]);this.max('airDistance',this.airDistance);}
    if(this.clock-this.chainAt>4){this.chain=[];this.combo=0;}
    for(const e of events) {
      if(!ACTIONS[e.event]||!moving||this.clock-(this.actionTimes.get(e.event)??-100)<.2)continue;
      const c=contacts.find(c=>c.kind===(e.event==='grapple'?'grapple':e.event==='wall_run'?'wall':null)),key=c&&e.event+':'+c.id;
      if(key&&this.clock-(this.contactTimes.get(key)??-100)<15)continue;
      if(key)this.contactTimes.set(key,this.clock);
      if(this.contactTimes.size>128)this.contactTimes.delete(this.contactTimes.keys().next().value);
      this.add(ACTIONS[e.event],1);this.actionTimes.set(e.event,this.clock);
      if(e.event==='dash'&&this.airActions.has('jump'))this.jumpDashAir=true;
      this.airActions.add(e.event);
      if(this.actionDistance<2||this.clock-this.chainAt<.2)continue;
      this.combo++;this.chainAt=this.clock;this.actionDistance=0;
      this.chain.push(e.event);this.chain=this.chain.slice(-10);
      this.max('combo',this.combo);this.max('diversity',new Set(this.chain).size);
      if(this.chain.includes('wall_jump')&&this.chain.includes('grapple'))this.max('wallGrapple',1);
      if(this.chain.slice(-2).join(',')==='grapple,dash')this.max('grappleDash',1);
      if(this.chain.slice(-3).join(',')==='jump,dash,grapple')this.max('jumpDashGrapple',1);
    }
    if(s.grounded&&!previous.grounded&&this.airMoved>=2){
      this.add('landings',1);this.max('landingDrop',Math.max(0,(this.airPeak??s.position[1])-s.position[1]));
      if(this.airActions.has('wall_jump'))this.max('wallJumpLanding',1);
      if(this.airActions.has('grapple'))this.max('grappleLanding',1);
      if(this.jumpDashAir)this.max('jumpDashLanding',1);
      if(walking&&this.modeJourney.some(x=>x.mode==='flight'&&x.d>=10))this.max('flightWalkLanding',1);
      if(s.creatureId)this.max('beastLandings',1);
    }
    if(s.grounded){this.airDistance=0;this.airMoved=0;this.airPeak=null;this.airActions.clear();this.jumpDashAir=false;}
    if(this.rider!==s.creatureId)this.streaks.beastRide=0;this.rider=s.creatureId;
    this.streak('beastRide',!!s.creatureId&&s.grounded,dt);
    for(const [key,entry]of Object.entries(this.data.discoveries||{}))if(entry.id===26&&key.startsWith('species:'))this.set('species',key);
    this.max('daily',Object.values(this.data.daily||{}).filter(x=>x.done).length);this.max('bingo',new Set(this.data.bingo||[]).size);
    for(const r of this.data.results||[])if(r.success&&r.ranked!==false&&r.uid)this.max('win'+r.id,1);
    this.checkpoint(s.now||new Date());
  }
}

// Max 100 distinct IDs, no timers per item, and no input/focus/pointer-lock calls.
export class AchievementQueue {
  constructor(seconds=3.2){this.seconds=seconds;this.items=[];this.seen=new Set();this.current=null;this.remaining=0;}
  enqueue(rows){for(const row of rows)if(!this.seen.has(row.id)){this.seen.add(row.id);this.items.push(row);}}
  tick(dt){if(this.current){this.remaining-=Math.max(0,Math.min(.1,dt));if(this.remaining<=0)this.current=null;}if(!this.current&&this.items.length){this.current=this.items.shift();this.remaining=this.seconds;}return this.current;}
}
