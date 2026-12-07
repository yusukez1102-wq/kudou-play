import {walkable} from './surface-rules.js';
import {toggleLocomotion,stepFlight} from './suit-motion.js';
import {IslandPlayer} from './island-player.js';
import {T} from './physics.js';
import {footprint,capsuleFootprint} from './island-collision.js';
import {normal} from './continuum-field.js';

export class ContinuumPlayer extends IslandPlayer{
 reset(reason){super.reset(reason);this.locomotion='walk';this.rampLaunchCeiling=0;}
 get state(){return this.locomotion==='flight'?'FLIGHT':super.state;}
 toggleMode(){return toggleLocomotion(this);}

 cap(){const vertical=this.vy;super.cap();if(this.rampLaunchCeiling&&!this.grounded)this.vy=Math.max(-T.maxFall,Math.min(vertical,this.rampLaunchCeiling));if(this.grounded&&this.support?.creatureId){const v=this.supportVelocity||[0,0,0],x=this.vx+v[0],z=this.vz+v[2],speed=Math.hypot(x,z);if(speed>T.maxHorizontal){this.vx=x*T.maxHorizontal/speed-v[0];this.vz=z*T.maxHorizontal/speed-v[2];}}}
 climbMovingSurface(dt,input){const contact=this.world.wall(this,this.climbContact),b=contact?.box;if(!b?.creatureId)return false;this.climbSupport=b;this.climbContact=contact;const n=contact.normal,s=this.world.surface(b,this.x,this.z),d=s.high-this.y;
  if(n[1]>.45&&d>.05&&d<1.6){for(const reach of [.7,1,1.3]){const x=this.x-n[0]*reach,z=this.z-n[2]*reach,top=this.world.surface(b,x,z);if(top.high-this.y>1.8||(top.normal?.[1]??0)<.66||this.world.overlaps(x,top.high+.03,z,T.height,b))continue;this.mantle={box:b,from:[this.x,this.y,this.z],to:[x,top.high+.01,z],t:0};this.cancelSkills('climb');this.vx=this.vy=this.vz=0;this.emit('climb');return true;}}

  const l=Math.sqrt(Math.max(.01,1-n[1]*n[1])),side=(input.right||0)*3;this.vx=-n[0]*n[1]/l*6+contact.tx*side;this.vz=-n[2]*n[1]/l*6+contact.tz*side;this.vy=l*6;return true;
 }
 direction(input){const d=super.direction(input),a=this.wall?.continuous?(this.wallFrameTurn||0):0,c=Math.cos(a),s=Math.sin(a);return {...d,x:d.x*c+d.z*s,z:d.z*c-d.x*s};}
 shift(){if(this.slide>0){this.slide=0;this.stand();this.emit('slide_cancel');return;}super.shift();}
 jump(){const was=this.grounded,support=was?this.support:null,v=support?this.supportVelocity:null,slide=this.slide>0;
  const surface=was?(support?this.world.surface(support,this.x,this.z):null):null;
  const n=surface?.normal||(was?normal(this.x+this.world.offset.x,this.z+this.world.offset.z,support?.surface==='vault'?'top':'base'):null);
  super.jump();
  if(was&&!this.grounded){
   // The grounded solver follows the slope geometrically. Inherit its vertical
   // tangent at takeoff, otherwise an uphill jump enters the same floor and is
   // incorrectly deflected sideways by the horizontal collision solver.
   if(walkable(n,true))this.vy+=Math.max(0,-(n[0]*this.vx+n[2]*this.vz)/n[1]);
   if(v){this.vx+=v[0];this.vy+=Math.max(0,v[1]);this.vz+=v[2];}
   this.rampLaunchCeiling=Math.max(T.maxUp,this.vy);this.cap();
  }
  if(slide&&!this.grounded)this.slideAir=1;this.support=null;
 }

 step(dt,input={}){
  if(!Number.isFinite(dt)||dt<0)return super.step(dt,input);
  if(this.locomotion==='flight'){stepFlight(this,dt,input);return;}dt=Math.min(dt,.05);
  if(this.activeSkill?.id==='wallClimb'&&this.world.wall(this)?.box.creatureId)this.activeSkill.remaining=Math.max(this.activeSkill.remaining,dt+.1);
  const previousMantle=this.mantle;this.world.advanceKinematics?.(this,dt);
  if(this.wall?.continuous){const contact=this.world.wall(this,this.wall,true);if(contact){this.wallBudget=T.wallTime;const a=Math.atan2(this.wall.tx,this.wall.tz),b=Math.atan2(contact.tx,contact.tz);this.wallFrameTurn=(this.wallFrameTurn||0)+Math.atan2(Math.sin(b-a),Math.cos(b-a));}}
  else this.wallFrameTurn=0;
  this.downSlope=0;
  if(this.slide>0&&this.grounded){const floor=this.support?this.world.surface(this.support,this.x,this.z):null,n=floor?.normal||normal(this.x+this.world.offset.x,this.z+this.world.offset.z,this.y>this.world.heights(this.x,this.z).base+1?'top':'base'),speed=this.speed;
   this.downSlope=(n[0]*this.vx+n[2]*this.vz)/Math.max(.01,speed*n[1]);
   if(this.downSlope>.055&&speed>6){this.slide=Math.max(this.slide,dt+.12);this.vx+=T.gravity*n[0]*n[1]*dt;this.vz+=T.gravity*n[2]*n[1]*dt;}
   else if(this.downSlope<-.04){this.vx+=T.gravity*n[0]*n[1]*dt;this.vz+=T.gravity*n[2]*n[1]*dt;}
  }else if(this.slide>0)this.slide=Math.max(0,this.slide-dt);
  super.step(dt,input);if(previousMantle?.box&&!this.mantle&&this.grounded)this.support=previousMantle.box;this.climbSupport=this.activeSkill?.id==='wallClimb'?this.world.wall(this)?.box:null;if(this.grounded){this.slideAir=0;this.rampLaunchCeiling=0;}if(!this.wall)this.wallFrameTurn=0;
  if(this.support&&!this.grounded)this.support=null;
 }
 snapshot(){return {...super.snapshot(),locomotion:this.locomotion,slide:this.slide,downSlope:this.downSlope,support:this.support?.id||null,supportVelocity:this.supportVelocity||[0,0,0],wallFrameTurn:this.wallFrameTurn||0,grappleAnchor:this.grapple?{point:[...this.grapple.point],solid:this.grapple.box.id}:null,wallContact:this.wall?{normal:this.wall.normal||[this.wall.nx,0,this.wall.nz],tangent:[this.wall.tx,0,this.wall.tz],solid:this.wall.box.id}:null};}
 move(dt){const oldSupport=this.support;const was=this.grounded,canStep=was&&this.locomotion!=='flight',oldY=this.y,oldX=this.x,oldZ=this.z;let x=oldX+this.vx*dt,z=oldZ+this.vz*dt,next=oldY+this.vy*dt;
  const candidates=this.world.near(x,z,2);
  for(let iter=0;iter<3;iter++)for(const b of candidates){const s=this.world.surface(b,x,z);if(s.high<=s.low+.001)continue;
   if(b.surface){if(x<b.minX||x>b.maxX||z<b.minZ||z>b.maxZ)continue;
    if(b.surface==='vault'&&oldY<s.high-.01&&oldY+this.height>s.low+.001&&oldY>=this.world.heights(oldX,oldZ).base-.02){
     const previous=this.world.surface(b,oldX,oldZ);if(previous.low>=oldY+this.height-.03){const n=normal(x+this.world.offset.x,z+this.world.offset.z,'bottom'),l=Math.hypot(n[0],n[2]);if(l>.01){x=oldX;z=oldZ;const nx=-n[0]/l,nz=-n[2]/l,into=this.vx*nx+this.vz*nz;if(into<0){this.vx-=into*nx;this.vz-=into*nz;}}continue;}
    }
    const prior=this.world.surface(b,oldX,oldZ);if(this.vy>0&&next>=s.high+.001&&oldY>=prior.high-.06)continue;if(canStep&&oldY>=prior.high-.06&&Math.abs(s.high-oldY)<=T.step&&this.vy<=0){const n=normal(x+this.world.offset.x,z+this.world.offset.z,b.surface==='base'?'base':'top');if(walkable(n,oldSupport===b)&&!this.world.overlaps(x,s.high+.002,z,this.height,b)){next=s.high;continue;}}
    if(oldY>=s.high-.006||oldY+this.height<=s.low+.001)continue;
    // A steep rising surface rejects forward penetration without an invisible
    // rectangular wall. Tangential movement remains available.
    const n=normal(x+this.world.offset.x,z+this.world.offset.z,b.surface==='base'?'base':'top'),l=Math.hypot(n[0],n[2]);if(l>.05&&oldY>=prior.high-.06){x=oldX;z=oldZ;const into=this.vx*n[0]/l+this.vz*n[2]/l;if(into<0){this.vx-=into*n[0]/l;this.vz-=into*n[2]/l;}next=Math.max(next,prior.high);}continue;
   }
   // Follow a walkable curved support down as well as up. Losing contact on
   // each descending step would bypass ground braking and fling a rider off.
   const prior=this.world.surface(b,oldX,oldZ);
   if((b.ellipsoid||b.peak)&&canStep&&this.vy<=0&&Math.abs(oldY-prior.high)<.06&&Math.abs(s.high-oldY)<=T.step&&walkable(s.normal,oldSupport===b)&&!this.world.overlaps(x,s.high+.002,z,this.height,b)){next=s.high;continue;}
   if(oldY>=s.high-.005||oldY+this.height<=s.low+.001||this.vy>0&&next>=s.high+.001&&oldY>=prior.high-.02)continue;const f=capsuleFootprint(b,x,z,oldY,this.height);if(f.distance>=T.radius)continue;
   if(canStep&&walkable(s.normal,oldSupport===b)&&s.high-oldY<=T.step&&s.high>oldY+.005&&!this.world.overlaps(x,s.high,z,this.height,b)){next=s.high;this.vy=0;continue;}
   x+=f.nx*(T.radius-f.distance+.00001);z+=f.nz*(T.radius-f.distance+.00001);const into=this.vx*f.nx+this.vz*f.nz;if(into<0){this.vx-=into*f.nx;this.vz-=into*f.nz;}
  }
  this.x=x;this.z=z;this.grounded=false;this.support=null;
  for(const b of this.world.near(x,z,1)){if(b.surface&&(x<b.minX||x>b.maxX||z<b.minZ||z>b.maxZ))continue;const s=this.world.surface(b,x,z);if(!b.surface&&!b.ellipsoid&&!b.peak&&footprint(b,x,z).distance>T.radius-.00001)continue;if(s.high<=s.low+.001)continue;
   const before=this.world.surface(b,oldX,oldZ);if(this.vy<=0&&walkable(s.normal,oldSupport===b)&&(oldY>=s.high-(this.locomotion==='flight'?1e-7:.02)||canStep&&oldY>=before.high-.02&&Math.abs(s.high-oldY)<=T.step)&&next<=s.high+.003){next=Math.max(next,s.high);this.vy=0;this.grounded=true;this.support=b;}
   else if(this.vy>0&&oldY+this.height<=s.low+.01&&next+this.height>=s.low){next=s.low-this.height;this.vy=0;this.dash=0;if(this.activeSkill?.id==='wallClimb')this.cancelSkills('ceiling');}
  }
  this.y=next;
  // Overlapping roots can push one contact into another. If bounded projection
  // cannot find free space, keep the last safe position and allow steering out.
  if(this.world.overlaps(this.x,this.y,this.z,this.height)&&!this.world.overlaps(oldX,oldY,oldZ,this.height)){this.x=oldX;this.y=oldY;this.z=oldZ;this.grounded=was;this.support=oldSupport;this.vx=this.vz=0;if(next!==oldY)this.vy=0;return;}
  // Correct the radial drift of a tangent step at the exact smooth surface.
  if(this.wall?.continuous||this.activeSkill?.id==='wallClimb'&&this.climbSupport?.creatureId){const f=capsuleFootprint(this.wall?.box||this.climbSupport,x,z,this.y,this.height);if(f.distance<1.15){const delta=T.radius+.035-f.distance,ax=this.x+f.nx*delta,az=this.z+f.nz*delta;
   // Attachment is another movement: a clear tangent step must not be pulled
   // into neighboring armor or an overlapping root by the final correction.
   if(!this.world.overlaps(ax,this.y,az,this.height)){this.x=ax;this.z=az;}}}
  if(this.grounded&&!was){this.ready=true;this.doubleReady=true;this.skillUses={};this.wallBudget=T.wallTime;this.dash=0;this.wall=null;this.endGrapple('land');if(this.activeSkill)this.cancelSkills('land');this.land=.38;this.emit('land');}if(this.grounded)this.wall=null;
 }
}
