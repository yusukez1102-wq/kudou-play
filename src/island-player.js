import {Player,T} from './physics.js';
import {footprint} from './island-collision.js';

// Keep the existing input, skills, gravity, caps and state machine. Only the geometric
// contact kernel changes from an AABB footprint to the same polygon that is rendered.
export class IslandPlayer extends Player{
  move(dt){
    const wasGround=this.grounded,oldY=this.y,ny=this.y+this.vy*dt;let x=this.x+this.vx*dt,z=this.z+this.vz*dt;
    const candidates=this.world.near(x,z,2);
    for(let iter=0;iter<3;iter++)for(const b of candidates){
      if(oldY>=b.maxY-.005||oldY+this.height<=b.minY+.001)continue;
      const {distance:l,nx,nz}=footprint(b,x,z);if(l>=T.radius)continue;
      if(wasGround&&b.maxY-oldY<=T.step+.001&&b.maxY>oldY+.005&&!this.world.overlaps(x,b.maxY,z,this.height,b)){this.y=b.maxY;this.vy=0;this.emit('step_up');continue;}
      x+=nx*(T.radius-l+.00001);z+=nz*(T.radius-l+.00001);const into=this.vx*nx+this.vz*nz;if(into<0){this.vx-=into*nx;this.vz-=into*nz;}
    }
    this.x=x;this.z=z;let next=this.y===oldY?ny:this.y;this.grounded=false;
    for(const b of this.world.near(x,z,1)){
      if(footprint(b,x,z).distance>Math.sqrt(T.radius*T.radius-.00001))continue;
      if(this.vy<=0&&oldY>=b.maxY-.01&&next<=b.maxY+.001){next=Math.max(next,b.maxY);this.vy=0;this.grounded=true;}
      else if(this.vy>0&&oldY+this.height<=b.minY+.01&&next+this.height>=b.minY){next=Math.min(next,b.minY-this.height);this.vy=0;this.dash=0;if(this.activeSkill?.id==='wallClimb')this.cancelSkills('ceiling');}
    }
    this.y=next;if(this.grounded&&!wasGround){this.ready=true;this.doubleReady=true;this.skillUses={};this.wallBudget=T.wallTime;this.dash=0;this.wall=null;this.endGrapple('land');if(this.activeSkill)this.cancelSkills('land');this.land=.38;this.emit('land');}if(this.wall&&this.grounded)this.wall=null;
  }
}
