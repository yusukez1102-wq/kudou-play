import {BY_ID,DEFAULT_LOADOUT,normalizeLoadout,resourceKey} from './skills.js';
import {viewBasis} from './view.js';
const timers={evade:'evadeCooldown',charge:'chargeCooldown'};
export function resetSkills(p){p.loadout=normalizeLoadout(p.loadout||DEFAULT_LOADOUT);p.skillCooldowns={};p.skillUses={};p.activeSkill=null;p.slotPrevious={};p.slotBlocked={};p.skillFeedback=null;}
export function cancelSkill(p,reason='cancel'){if(p.activeSkill){p.emit(p.activeSkill.id+'_'+reason);p.activeSkill=null;}p.evade=0;p.charge=0;p.endGrapple(reason);}
export function equip(p,value){cancelSkill(p,'equip');p.loadout=normalizeLoadout(value);p.slotBlocked={q:true,e:true};}
export function cooldown(p,id){if(id==='grapple')return 0;const key=resourceKey(id);return timers[key]?p[timers[key]]:p.skillCooldowns[key]||0;}
function spend(p,id){const s=BY_ID[id],key=resourceKey(id);if(timers[key])p[timers[key]]=s.cooldown;else p.skillCooldowns[key]=s.cooldown;if(!p.grounded&&s.airUses)p.skillUses[key]=(p.skillUses[key]||0)+1;}
export function availability(p,id){
 const s=BY_ID[id];if(!s)return '未選択';
 if(p.locomotion==='flight')return '徒歩形態で使用';
 if(p.mantle)return '登攀中';
 if(cooldown(p,id)>0)return cooldown(p,id).toFixed(1)+'s';
 if(id==='double'&&!p.doubleReady||s.airUses&&!p.grounded&&(p.skillUses[resourceKey(id)]||0)>=s.airUses)return '着地で回復';
 if(['double','wallClimb','glide','brake','redirect','wallKick','hover'].includes(id)&&p.grounded)return '空中で使用';
 if(['charge','longJump','sprint'].includes(id)&&!p.grounded)return '接地で使用';
 if(id==='charge'&&p.slide>0)return '滑走中';
 if(id==='longJump'&&p.speed<4)return '走行4m/s以上';
 if(id==='sprint'&&p.crouched)return '立って使用';
 if(['wallKick','wallClimb'].includes(id)&&!p.world.wall(p))return '壁に近づく';
 if(id==='grapple'&&!p.grappleCandidate())return '壁を照準へ / 130m';
 return null;
}
export function status(p,id){if(id==='charge'&&p.charge>0)return Math.round(p.charge/.8*100)+'%';if(id==='grapple'&&p.grapple)return '牽引中 / 再押下で解除';if(p.activeSkill?.id===id)return '発動中 '+p.activeSkill.remaining.toFixed(1)+'s';if((id==='evadeLeft'||id==='evadeRight')&&p.evade>0)return '回避中';return availability(p,id)||'READY';}
export function activate(p,id,input,T){
 if(id==='grapple'&&p.grapple){p.endGrapple('release');return true;}
 const reason=availability(p,id);if(reason){p.skillFeedback={id,reason,time:p.time};p.emit(id+'_unavailable');return false;}
 cancelSkill(p,'chain');p.wall=null;p.dash=0;p.evade=0;p.slide=0;p.stand();
 const f=viewBasis(p.yaw).forward;
 if(id==='double'){p.doubleReady=false;p.vy=T.doubleUp;p.emit('double_jump');spend(p,id);}
 else if(id==='grapple'){p.grappleStart();return !!p.grapple;}
 else if(id==='evadeLeft'||id==='evadeRight'){p.sidestep(id==='evadeLeft'?-1:1);return p.evade>0;}
 else {
  // Every action changes velocity; collision integration remains in Player.move.
  spend(p,id);
  if(id==='burst'){p.vx+=f[0]*12;p.vz+=f[2]*12;p.activeSkill={id,remaining:.22};}
  if(id==='backstep'){p.vx=-f[0]*20;p.vz=-f[2]*20;p.activeSkill={id,remaining:.18};}

  if(id==='redirect'){const d=p.direction(input),v=Math.max(8,p.speed);p.vx=(d.active?d.x:f[0])*v;p.vz=(d.active?d.z:f[2])*v;}
  if(id==='wallKick'){const w=p.world.wall(p);p.vx=w.nx*18+w.tx*12;p.vz=w.nz*18+w.tz*12;p.vy=12*Math.sqrt(T.gravity/22.5);p.wallJumpLock=.2;}
  if(id==='longJump'){const v=Math.max(30,p.speed+6);p.vx=f[0]*v;p.vz=f[2]*v;p.vy=7*Math.sqrt(T.gravity/22.5);p.grounded=false;}
  const duration={wallClimb:.9,glide:1.8,brake:.8,sprint:1.5,hover:.65}[id];if(duration)p.activeSkill={id,remaining:duration};
  p.emit(id);
 }
 p.skillFeedback={id,reason:'発動',time:p.time};p.cap();return true;
}
export function slotStep(p,dt,input,T){
 for(const key of Object.keys(p.skillCooldowns))p.skillCooldowns[key]=Math.max(0,p.skillCooldowns[key]-dt);
 const held=new Set(),pressed=new Set();
 for(const slot of ['q','e']){const down=!!input[slot];if(!down)p.slotBlocked[slot]=false;if(down&&!p.slotBlocked[slot]){held.add(p.loadout[slot]);if(!p.slotPrevious[slot])pressed.add(p.loadout[slot]);}p.slotPrevious[slot]=down;}
 // Duplicate equipment merges holds and edges; one skill owns one resource budget.
 // Distinct simultaneous presses choose Q first, avoiding two spent budgets for
 // effects that would immediately cancel one another. A later E press can chain.
 for(const id of pressed){if(id==='charge'){if(!availability(p,id))cancelSkill(p,'chain');}else {activate(p,id,input,T);for(const slot of ['q','e'])if(p.loadout[slot]==='charge'&&input[slot]){p.slotBlocked[slot]=true;held.delete('charge');}}break;}
 if(p.activeSkill&&BY_ID[p.activeSkill.id].mode==='hold'&&!held.has(p.activeSkill.id))cancelSkill(p,'release');
 p.chargeStep(dt,held.has('charge'));
 if(p.activeSkill){p.activeSkill.remaining=Math.max(0,p.activeSkill.remaining-dt);if(p.activeSkill.remaining<=0||(p.activeSkill.id==='sprint'?!p.grounded:['glide','brake','hover','wallClimb'].includes(p.activeSkill.id)&&p.grounded))cancelSkill(p,'end');}
}
export function skillMotion(p,dt,input,T){
 const id=p.activeSkill?.id;if(!id)return false;
 if(id==='sprint'){const d=p.direction(input);if(!d.active)return false;const target=34,k=Math.min(1,dt*8);p.vx+=(d.x*target-p.vx)*k;p.vz+=(d.z*target-p.vz)*k;}
 if(id==='glide'){p.vy=Math.max(-3,p.vy-T.gravity*dt*.15);const d=p.direction(input);if(d.active){const v=p.speed,k=Math.min(1,dt*2);p.vx+=(d.x*v-p.vx)*k;p.vz+=(d.z*v-p.vz)*k;}}
 if(id==='brake'){const k=Math.exp(-11*dt);p.vx*=k;p.vz*=k;}
 if(id==='hover')p.vy=0;
 if(id==='wallClimb'){if(p.climbMovingSurface?.(dt,input))return true;const w=p.world.wall(p);if(!w){cancelSkill(p,'wall_end');return false;}const v=Math.min(10,Math.max(4,p.speed));p.vx=w.tx*v;p.vz=w.tz*v;p.vy=6;}
 return true;
}
