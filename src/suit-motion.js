import {T,clamp} from './physics.js';
export const GAIT_HZ=1.8;
// vx/vz are relative to a carried support: kinematic carry is applied to position
// separately. Never derive suit effort from the avatar's world displacement.
export function suitMotion(p){const speed=Math.hypot(p.vx||0,p.vz||0),flight=p.locomotion==='flight',run=!flight&&p.grounded&&speed>.6&&!p.crouched&&!p.wall&&!p.mantle&&!p.grapple&&!p.land;
 return {speed,run,flight,hz:run?(speed>=4?GAIT_HZ:.75+(GAIT_HZ-.75)*speed/4):0,foot:run?clamp((speed-14)/22,0,1):0,thrust:flight?.22+.78*clamp(Math.hypot(speed,p.vy||0)/42,0,1):0};}
export const FLIGHT={cruise:24,boost:42,vertical:18,acceleration:36,braking:30,verticalAcceleration:28,ceiling:3000};
export function toggleLocomotion(p){
 const next=p.locomotion==='flight'?'walk':'flight';
 if(p.crouched&&p.world.overlaps(p.x,p.y,p.z,T.height)){p.emit('mode_blocked');return false;}
 const carry=p.grounded&&next==='flight'?p.supportVelocity:null;
 p.cancelSkills('mode');p.wall=null;p.wallFrameTurn=0;p.mantle=null;p.slide=0;p.slideAir=0;p.dash=0;p.evade=0;p.charge=0;p.crouched=false;p.climbSupport=null;p.climbContact=null;p.support=null;p.land=0;
 if(carry){p.vx+=carry[0];p.vy+=carry[1];p.vz+=carry[2];}
 p.supportVelocity=[0,0,0];if(next==='flight'&&p.grounded)p.vy=Math.max(3,p.vy);p.grounded=false;p.locomotion=next;p.previous={jump:true,shift:true};p.slotBlocked={q:true,e:true};p.cap();p.emit('mode_'+next);return true;
}
const approach=(a,b,amount)=>a+clamp(b-a,-amount,amount);
export function stepFlight(p,dt,input){
 dt=clamp(dt,0,.05);p.time+=dt;p.world.advanceKinematics?.(p,dt);p.support=null;p.supportVelocity=[0,0,0];
 for(const k of Object.keys(p.skillCooldowns))p.skillCooldowns[k]=Math.max(0,p.skillCooldowns[k]-dt);
 for(const k of ['evadeCooldown','chargeCooldown'])p[k]=Math.max(0,p[k]-dt);
 if(p.skillsSuspended)p.basicGrapple(input);
 const d=p.direction(input),hooked=p.stepGrapple(dt,d),speed=input.shift?FLIGHT.boost:FLIGHT.cruise,tx=d.x*speed,tz=d.z*speed,dx=tx-p.vx,dz=tz-p.vz,len=Math.hypot(dx,dz),a=(d.active?FLIGHT.acceleration:FLIGHT.braking)*dt,k=Math.min(1,a/(len||1));
 if(!hooked){p.vx+=dx*k;p.vz+=dz*k;}const up=(input.jump?1:0)-(input.descend?1:0),ceiling=Math.max(0,Math.min(1,(FLIGHT.ceiling-p.y)/40));
 if(!hooked)p.vy=approach(p.vy,up*FLIGHT.vertical*(up>0?ceiling:1),FLIGHT.verticalAcceleration*dt);p.cap();
 const n=Math.max(1,Math.ceil(Math.hypot(p.vx,p.vy,p.vz)*dt/.12));for(let i=0;i<n;i++)p.move(dt/n);
 if(p.grounded&&up<0&&p.speed<5){p.locomotion='walk';p.emit('mode_land');p.previous={jump:false,shift:false};}
}
