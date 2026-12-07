// Metres, y-up. Native baseline: runtime17/Source/KUDOU/KudouMovementTuning.h.
// Browser tuning: 27m/s² gravity with height-preserving launch compensation.
import {resetSkills,equip,slotStep,skillMotion,cancelSkill,status as skillStatus} from './skill-engine.js';
import {wallRunAllowed} from './wall-run-surface.js';
import {viewBasis,CAMERA} from './view.js';
export const JUMP_SCALE=Math.sqrt(1.2);
export const T = Object.freeze({speed:16.7,slide:28,gain:5.5,slideJump:33,dash:27,dashTime:.3,accel:60,airAccel:8.5,airTurn:2.1,viewTurn:.7,jump:8.7*JUMP_SCALE,wallOut:12.5,wallUp:11.2*JUMP_SCALE,wallMin:15.8,wallMax:23.3,wallGrace:.12,slideTime:.68,height:1.75,crouch:1,radius:.3,step:.65,gravity:27,wallReach:1.15,maxHorizontal:42,maxUp:18,maxFall:32,wallTime:1.6,doubleUp:8.4*JUMP_SCALE,evadeTime:.16,evadeCooldown:.9,chargeTime:.8,chargeCooldown:1.1,grappleRange:130,grappleTime:1.4,grappleCooldown:0,grapplePull:32,grappleSteer:14,grappleGravity:.45});
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const hypot=Math.hypot, angleDiff=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
export function box(id,x,y,z,w,h,d){return {id,minX:x-w/2,maxX:x+w/2,minY:y,maxY:y+h,minZ:z-d/2,maxZ:z+d/2};}
export class World {
  constructor(boxes=[],bound=220){this.boxes=boxes;this.bound=bound;this.cells=new Map();for(const b of boxes){for(let x=Math.floor(b.minX/16);x<=Math.floor(b.maxX/16);x++)for(let z=Math.floor(b.minZ/16);z<=Math.floor(b.maxZ/16);z++){let k=`${x},${z}`;if(!this.cells.has(k))this.cells.set(k,[]);this.cells.get(k).push(b);}}}
  near(x,z,r=2){const out=new Set();for(let a=Math.floor((x-r)/16);a<=Math.floor((x+r)/16);a++)for(let c=Math.floor((z-r)/16);c<=Math.floor((z+r)/16);c++)for(const b of this.cells.get(`${a},${c}`)||[])out.add(b);return out;}
  overlaps(x,y,z,h=T.height,ignore=null){for(const b of this.near(x,z,1)){if(b===ignore||y+h<=b.minY+.001||y>=b.maxY-.001)continue;let dx=x-clamp(x,b.minX,b.maxX),dz=z-clamp(z,b.minZ,b.maxZ);if(dx*dx+dz*dz<T.radius*T.radius-.00001)return true;}return false;}
  // Slab ray against gameplay solid boxes; shared by wall probes and camera obstruction.
  ray(origin,dir,length,pad=0){let best=null;for(const b of this.boxes){let lo=0,hi=length,n=[0,0,0];let valid=true;for(let i=0;i<3;i++){let min=[b.minX,b.minY,b.minZ][i]-pad,max=[b.maxX,b.maxY,b.maxZ][i]+pad;if(Math.abs(dir[i])<1e-9){if(origin[i]<min||origin[i]>max){valid=false;break;}}else{let a=(min-origin[i])/dir[i],c=(max-origin[i])/dir[i],sign=-Math.sign(dir[i]);if(a>c)[a,c]=[c,a];if(a>lo){lo=a;n=[0,0,0];n[i]=sign;}hi=Math.min(hi,c);if(lo>hi){valid=false;break;}}}if(valid&&hi>=0&&lo>=0&&(!best||lo<best.distance))best={distance:lo,normal:n,box:b};}return best;}
  wall(p,previous=null,forRunning=false){
    let best=null,score=-Infinity;
    for(const b of this.near(p.x,p.z,T.wallReach+1)){
      // A runnable face must support the torso; floors, lips and ceilings fail.
      if(b.minY>p.y+.25||b.maxY<p.y+1.3||forRunning&&!wallRunAllowed(b,p.x,p.y+p.height/2,p.z))continue;
      const faces=[[-1,0,b.minX-p.x,p.z,b.minZ,b.maxZ],[1,0,p.x-b.maxX,p.z,b.minZ,b.maxZ],[0,-1,b.minZ-p.z,p.x,b.minX,b.maxX],[0,1,p.z-b.maxZ,p.x,b.minX,b.maxX]];
      for(const [nx,nz,distance,along,min,max] of faces){
        if(distance<T.radius-.02||distance>T.wallReach||along<min||along>max)continue;
        let tx=nz,tz=-nx;if(tx*p.vx+tz*p.vz<0){tx=-tx;tz=-tz;}
        let s=(T.wallReach-distance)*2+Math.abs(p.vx*tx+p.vz*tz)*.03;
        if(previous)s+=(tx*previous.tx+tz*previous.tz)*2+(nx*previous.nx+nz*previous.nz);
        if(s>score){score=s;best={nx,nz,tx,tz,box:b,distance};}
      }
    }return best;
  }
}
export class Player {
  constructor(world,spawn={x:0,y:0,z:0,yaw:0}){this.world=world;this.spawn={...spawn};this.events=[];this.recoveries=0;this.reset();}
  reset(reason='restart'){Object.assign(this,this.spawn,{vx:0,vy:0,vz:0,grounded:false,slide:0,crouched:false,dash:0,wall:null,mantle:null,ready:true,pitch:-.12,time:0,land:0,wallJumpLock:0,previous:{},grapplePrevious:false,doubleReady:true,evade:0,evadeCooldown:0,charge:0,chargeCooldown:0,grapple:null,grappleCooldown:0,wallBudget:T.wallTime,aim:null,slideAir:0,support:null,climbSupport:null,climbContact:null,supportVelocity:null,wallFrameTurn:0});resetSkills(this);this.emit(reason);}
  emit(event){this.eventSequence=(this.eventSequence||0)+1;this.events.push({event,time:this.time||0,seq:this.eventSequence});if(this.events.length>100)this.events.shift();}
  get speed(){return hypot(this.vx,this.vz);}
  get height(){return this.crouched?T.crouch:T.height;}
  get state(){return this.mantle?'CLIMB':this.grapple?'GRAPPLE':this.activeSkill?this.activeSkill.id.toUpperCase():this.evade>0?'SIDESTEP':this.charge>0?'CHARGE':this.dash>0?'AIR DASH':this.wall?'WALL RUN':this.slide>0?'SLIDE':this.land>0&&this.speed<1?'LAND':this.grounded?(this.speed>.5?'RUN':'GROUND'):this.vy>0?'JUMP':'FALL';}
  cap(){const s=this.speed;if(s>T.maxHorizontal){this.vx*=T.maxHorizontal/s;this.vz*=T.maxHorizontal/s;}this.vy=clamp(this.vy,-T.maxFall,T.maxUp);}
  stand(){if(!this.world.overlaps(this.x,this.y,this.z,T.height))this.crouched=false;}
  endGrapple(reason='release'){if(this.grapple){this.grapple=null;this.emit('grapple_'+reason);}}
  suspendSkills(){this.cancelSkills('suspended');this.skillsSuspended=true;this.grapplePrevious=false;}
  basicGrapple(input){const held=!!input.grapple;if(input.grapplePressed||held&&!this.grapplePrevious){if(this.grapple)this.endGrapple('release');else this.grappleStart();}this.grapplePrevious=held;}
  setLoadout(value){equip(this,value);}
  cancelSkills(reason='cancel'){cancelSkill(this,reason);}
  skillStatus(id){return skillStatus(this,id);}
  grappleCandidate(){
    const a=this.aim,b=viewBasis(this.yaw,this.pitch),origin=a?.origin||[this.x,this.y+1.3,this.z],dir=a?.direction||b.forward;
    const hit=this.world.ray(origin,dir,T.grappleRange);
    if(!hit||hit.distance<1.5||hit.box.id==='ground')return null;
    const point=origin.map((v,i)=>v+dir[i]*hit.distance),body=[this.x,this.y+1.1,this.z],delta=point.map((v,i)=>v-body[i]),length=hypot(...delta);
    if(length>T.grappleRange||length<1.15)return null;
    const block=this.world.ray(body,delta.map(v=>v/length),length);
    if(block&&block.box!==hit.box&&block.distance<length-.15)return null;
    return {...hit,point,bodyDistance:length};
  }
  grappleStart(){
    if(this.grapple||this.mantle)return;
    const hit=this.grappleCandidate();if(!hit){this.emit('grapple_miss');return;}
    if(this.grounded)this.vy=Math.max(3,this.vy);this.grapple={point:hit.point,box:hit.box,t:0,ropeLength:hit.bodyDistance};this.grappleCooldown=0;this.wall=null;this.slide=0;this.dash=0;this.charge=0;this.grounded=false;this.stand();this.emit('grapple');
  }
  stepGrapple(dt,d){
    if(!this.grapple)return false;{const g=this.grapple;g.t+=dt;const delta=g.point.map((v,i)=>v-[this.x,this.y+1.1,this.z][i]),length=hypot(...delta),dir=delta.map(v=>v/(length||1)),block=this.world.ray([this.x,this.y+1.1,this.z],dir,length);if(!this.world.boxes.includes(g.box)||g.t>=T.grappleTime||length<1.15||length>T.grappleRange+2||block&&block.box!==g.box&&block.distance<length-.15)this.endGrapple('end');else{
      // Elastic reel tension adds radial acceleration. No position snap or
      // replacement of tangent velocity; input acts in the rope tangent plane.
      g.ropeLength=Math.max(2,(g.ropeLength??length)-12*dt);
      const pull=T.grapplePull+clamp((length-g.ropeLength)*10,0,40);
      const dot=d.x*dir[0]+d.z*dir[2],steer=[d.x-dir[0]*dot,-dir[1]*dot,d.z-dir[2]*dot];
      this.vx+=(dir[0]*pull+steer[0]*T.grappleSteer)*dt;
      this.vy+=(dir[1]*pull+steer[1]*T.grappleSteer-T.gravity*T.grappleGravity)*dt;
      this.vz+=(dir[2]*pull+steer[2]*T.grappleSteer)*dt;
    }}
    return !!this.grapple;
  }
  sidestep(sign){
    if(this.evadeCooldown>0||this.mantle||this.charge>0||!sign)return;
    const b=viewBasis(this.yaw),r=b.right,f=b.forward;
    // Reserve a useful lateral component at the cap; retain forward momentum
    // completely whenever the circle of radius 42 has room for it.
    const side=clamp(this.vx*r[0]+this.vz*r[2]+sign*24,-28,28),budget=Math.sqrt(Math.max(0,T.maxHorizontal**2-side**2));
    const front=clamp(this.vx*f[0]+this.vz*f[2],-budget,budget);
    this.cancelSkills('chain');this.wall=null;this.dash=0;this.slide=0;this.stand();this.vx=f[0]*front+r[0]*side;this.vz=f[2]*front+r[2]*side;this.evade=T.evadeTime;this.evadeCooldown=T.evadeCooldown;this.cap();this.emit('sidestep');
  }
  chargeStep(dt,held){
    if(held&&this.grounded&&!this.slide&&!this.mantle&&!this.grapple&&this.chargeCooldown<=0){if(!this.charge)this.emit('charge');this.charge=Math.min(T.chargeTime,this.charge+dt);}
    else if(this.charge>0){const amount=this.charge;this.charge=0;if(this.grounded&&amount>=.18&&this.chargeCooldown<=0){this.stand();this.vy=(10+5*amount/T.chargeTime)*JUMP_SCALE;this.grounded=false;this.chargeCooldown=T.chargeCooldown;this.emit('charge_jump');}else this.emit('charge_cancel');}
  }
  direction(input){const f=input.forward||0,r=input.right||0,l=Math.max(1,hypot(f,r)),b=viewBasis(this.yaw);return {x:(b.forward[0]*f+b.right[0]*r)/l,z:(b.forward[2]*f+b.right[2]*r)/l,active:!!(f||r)};}
  jump(){
    this.cancelSkills('jump');this.evade=0;
    if(this.wall){const w=this.wall;this.wall=null;this.vx=w.nx*T.wallOut;this.vz=w.nz*T.wallOut;this.vy=T.wallUp;this.ready=true;this.wallJumpLock=.15;this.cap();this.emit('wall_jump');return;}
    if(!this.grounded)return;
    if(this.slide>0){const v=Math.min(T.maxHorizontal,Math.max(T.slideJump,this.speed+T.gain)),l=this.speed||1;this.vx=this.vx/l*v;this.vz=this.vz/l*v;this.slide=0;this.slideAir=1;this.emit('slide_jump');}else{this.slideAir=0;this.emit('jump');}
    this.stand();this.vy=T.jump;this.grounded=false;this.ready=true;this.cap();
  }
  shift(){
    if(this.mantle)return;this.cancelSkills('shift');
    if(this.grounded){if(this.slide>0||this.speed<4)return;const v=Math.min(T.maxHorizontal,Math.max(T.slide,this.speed+T.gain)),l=this.speed;this.vx=this.vx/l*v;this.vz=this.vz/l*v;this.slide=T.slideTime;this.crouched=true;this.emit('slide');}
    else if(this.ready){this.endGrapple();this.wall=null;this.slide=0;this.evade=0;this.stand();const speed=Math.min(T.maxHorizontal,Math.max(T.dash,hypot(this.vx,this.vy,this.vz)+T.gain)),b=viewBasis(this.yaw,this.pitch),offset=this.aim?0:(this.viewShoulder??CAMERA.shoulder)/T.dashTime,dir=this.aim?.dashDirection||b.forward;this.vx=dir[0]*speed+b.right[0]*offset;this.vz=dir[2]*speed+b.right[2]*offset;this.vy=dir[1]*speed;const scale=Math.min(1,this.vy>0?T.maxUp/(this.vy||1):T.maxFall/(-this.vy||1));this.vx*=scale;this.vy*=scale;this.vz*=scale;this.dash=T.dashTime;this.ready=false;this.emit('dash');}this.cap();
  }
  // Browser extension for the requested short ledge climb; native only has 65cm stepping.
  tryMantle(d){if(this.mantle||this.grounded||this.wall||this.dash>0||!d.active)return false;const hit=this.world.ray([this.x,this.y+.3,this.z],[d.x,0,d.z],.95);if(!hit||Math.abs(hit.normal[1])>.25)return false;const top=hit.box.maxY;if(top-this.y<.3||top-this.y>1.35)return false;const x=this.x+d.x*(hit.distance+.38),z=this.z+d.z*(hit.distance+.38);if(this.world.overlaps(this.x,top+.03,this.z,T.height)||this.world.overlaps(x,top+.03,z,T.height))return false;this.cancelSkills('climb');this.evade=0;this.charge=0;this.mantle={from:[this.x,this.y,this.z],to:[x,top,z],t:0};this.vx=this.vy=this.vz=0;this.slide=0;this.crouched=false;this.emit('climb');return true;}
  step(dt,input={}){if(!Number.isFinite(dt)||![this.x,this.y,this.z,this.vx,this.vy,this.vz].every(Number.isFinite)){this.recoveries++;this.reset('recovery');return;}dt=clamp(dt,0,.05);this.time+=dt;this.cap();this.wallJumpLock=Math.max(0,this.wallJumpLock-dt);this.land=Math.max(0,this.land-dt);
    for(const key of ['evade','evadeCooldown','chargeCooldown'])this[key]=Math.max(0,this[key]-dt);
    const d=this.direction(input),edge=key=>input[key]&&!this.previous[key];
    if(this.skillsSuspended)this.basicGrapple(input);else slotStep(this,dt,input,T);
    if(edge('jump')){if(!this.tryMantle(d))this.jump();}
    if(edge('shift')&&!this.mantle)this.shift();
    this.previous={jump:!!input.jump,shift:!!input.shift};
    if(this.mantle){let m=this.mantle;m.t+=dt;const t=clamp(m.t/.3,0,1),lift=clamp(t/.65,0,1),across=clamp((t-.65)/.35,0,1);this.x=m.from[0]+(m.to[0]-m.from[0])*across;this.z=m.from[2]+(m.to[2]-m.from[2])*across;this.y=m.from[1]+(m.to[1]-m.from[1])*lift;if(t>=1){this.mantle=null;this.grounded=true;this.ready=true;this.doubleReady=true;this.skillUses={};this.wallBudget=T.wallTime;this.emit('climb_end');}return;}
    if(!this.grounded&&!this.wall&&!this.grapple&&!this.activeSkill&&this.evade<=0&&this.dash<=0&&this.wallJumpLock<=0&&this.wallBudget>0&&d.active&&this.speed>=9){let w=this.world.wall(this,null,true);if(w&&d.x*w.nx+d.z*w.nz<.35&&(Math.abs(this.vx*w.tx+this.vz*w.tz)>=6&&w.distance<=.8||-(this.vx*w.nx+this.vz*w.nz)>5.2)){this.wall={...w,y:this.y,grace:T.wallGrace};this.vy=0;this.emit('wall_run');}}
    if(this.grapple){this.stepGrapple(dt,d);}
    else if(skillMotion(this,dt,input,T)){}
    else if(this.evade>0){}
    else if(this.dash>0){this.dash=Math.max(0,this.dash-dt);}
    else if(this.wall){this.wallBudget=Math.max(0,this.wallBudget-dt);let w=this.world.wall(this,this.wall,true);if(w){Object.assign(this.wall,w,{grace:T.wallGrace});}else {this.wall.grace-=dt;const contact=this.world.wall(this,this.wall);if(contact&&!wallRunAllowed(contact.box,this.x,contact.contactY??this.y+this.height/2,this.z))this.wall.grace=0;}this.wall.supported=!!w;if(this.wall.grace<=0||this.wallBudget<=0||!d.active||d.x*this.wall.nx+d.z*this.wall.nz>.35){this.wall=null;this.wallJumpLock=.2;this.emit('wall_exit');}else if(w){let s=clamp(this.speed+7.2*dt,T.wallMin,T.wallMax);this.vx=this.wall.tx*s;this.vz=this.wall.tz*s;this.vy=0;this.y=this.wall.y;}}
    else if(this.grounded){if(this.charge>0){const k=Math.max(0,1-10*dt);this.vx*=k;this.vz*=k;}else if(this.slide>0){this.slide=Math.max(0,this.slide-dt);}else{let speed=this.speed;if(d.active){let target=Math.max(T.speed,speed),dx=d.x*target-this.vx,dz=d.z*target-this.vz,l=hypot(dx,dz),k=Math.min(1,T.accel*dt/(l||1));this.vx+=dx*k;this.vz+=dz*k;}else{let ns=Math.max(0,speed-(T.accel+8*speed)*dt),k=ns/(speed||1);this.vx*=k;this.vz*=k;}}}
    else{let s=this.speed;if(s<.1){if(d.active){this.vx=d.x*T.airAccel*dt;this.vz=d.z*T.airAccel*dt;}}else{let a=Math.atan2(this.vx,this.vz),b=d.active?Math.atan2(d.x,d.z):a,r=d.active?(this.slideAir?Math.min(T.airTurn,14/Math.max(1,s)):T.airTurn):0;a+=clamp(angleDiff(a,b),-r*dt,r*dt);s=Math.max(s,Math.min(T.speed,s+T.airAccel*dt));this.vx=Math.sin(a)*s;this.vz=Math.cos(a)*s;}}
    if(this.slide<=0&&this.crouched&&!this.world.overlaps(this.x,this.y,this.z,T.height))this.crouched=false;
    if((!this.wall||this.wall.supported===false)&&this.dash<=0&&!this.grapple&&!['glide','hover','wallClimb'].includes(this.activeSkill?.id))this.vy-=T.gravity*dt;
    this.cap();
    const n=Math.max(1,Math.ceil(hypot(this.vx,this.vy,this.vz)*dt/.14));for(let i=0;i<n;i++)this.move(dt/n);if(this.grounded)this.slideAir=0;
    if(![this.x,this.y,this.z,this.vx,this.vy,this.vz].every(Number.isFinite)||Math.abs(this.x)>this.world.bound+100||Math.abs(this.z)>this.world.bound+100||this.y< -100||this.y>(this.world.continuum?6000:1100)){this.recoveries++;this.reset('recovery');}
  }
  move(dt){const wasGround=this.grounded,oldY=this.y,ny=this.y+this.vy*dt;let x=this.x+this.vx*dt,z=this.z+this.vz*dt;let candidates=this.world.near(x,z,2);
    for(let iter=0;iter<3;iter++)for(const b of candidates){if(oldY>=b.maxY-.005||oldY+this.height<=b.minY+.001)continue;let cx=clamp(x,b.minX,b.maxX),cz=clamp(z,b.minZ,b.maxZ),dx=x-cx,dz=z-cz,l=hypot(dx,dz);if(l>=T.radius)continue;if(wasGround&&b.maxY-oldY<=T.step+.001&&b.maxY>oldY+.005&&!this.world.overlaps(x,b.maxY,z,this.height,b)){this.y=b.maxY;this.vy=0;this.emit('step_up');continue;}let nx,nz;if(l>1e-8){nx=dx/l;nz=dz/l;}else{let faces=[[Math.abs(x-b.minX),-1,0],[Math.abs(x-b.maxX),1,0],[Math.abs(z-b.minZ),0,-1],[Math.abs(z-b.maxZ),0,1]].sort((a,c)=>a[0]-c[0]);[,nx,nz]=faces[0];l=-faces[0][0];}x+=nx*(T.radius-l+.00001);z+=nz*(T.radius-l+.00001);let into=this.vx*nx+this.vz*nz;if(into<0){this.vx-=into*nx;this.vz-=into*nz;}}
    this.x=x;this.z=z;let next=this.y===oldY?ny:this.y;this.grounded=false;
    for(const b of this.world.near(x,z,1)){let dx=x-clamp(x,b.minX,b.maxX),dz=z-clamp(z,b.minZ,b.maxZ);if(dx*dx+dz*dz>T.radius*T.radius-.00001)continue;if(this.vy<=0&&oldY>=b.maxY-.01&&next<=b.maxY+.001){next=Math.max(next,b.maxY);this.vy=0;this.grounded=true;}else if(this.vy>0&&oldY+this.height<=b.minY+.01&&next+this.height>=b.minY){next=Math.min(next,b.minY-this.height);this.vy=0;this.dash=0;if(this.activeSkill?.id==='wallClimb')this.cancelSkills('ceiling');}}
    this.y=next;if(this.grounded&&!wasGround){this.ready=true;this.doubleReady=true;this.skillUses={};this.wallBudget=T.wallTime;this.dash=0;this.wall=null;this.endGrapple('land');if(this.activeSkill)this.cancelSkills('land');this.land=.38;this.emit('land');}if(this.wall&&this.grounded)this.wall=null;
  }
  snapshot(){return {x:this.x,y:this.y,z:this.z,vx:this.vx,vy:this.vy,vz:this.vz,speed:this.speed,state:this.state,grounded:this.grounded,ready:this.ready,crouched:this.crouched,wall:!!this.wall,dash:this.dash,recoveries:this.recoveries,yaw:this.yaw,pitch:this.pitch,skills:{suspended:!!this.skillsSuspended,doubleReady:this.doubleReady,evade:this.evade,evadeCooldown:this.evadeCooldown,charge:this.charge,chargeCooldown:this.chargeCooldown,grapple:!!this.grapple,grappleCooldown:this.grappleCooldown,loadout:{...this.loadout},cooldowns:{...this.skillCooldowns},uses:{...this.skillUses},active:this.activeSkill?{...this.activeSkill}:null,feedback:this.skillFeedback,wallBudget:this.wallBudget}};}
}
