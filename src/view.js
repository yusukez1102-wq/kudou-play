// Three's camera looks down local -Z. Looking towards world +Z means screen right
// is world -X. All view-relative movement uses forward cross world-up.
export const CAMERA=Object.freeze({arm:3.4,boost:.2,shoulder:.22,pivot:1.45,fov:72,speedFov:4,boostFov:2,sensitivity:.002094});
export function viewBasis(yaw,pitch=0){
  const sy=Math.sin(yaw),cy=Math.cos(yaw),cp=Math.cos(pitch);
  return {forward:[sy*cp,Math.sin(pitch),cy*cp],right:[-cy,0,sy]};
}
export const shoulderOffset=aspect=>CAMERA.shoulder*Math.min(1,Math.max(.1,aspect)/1.2);
// Pixel offset is shared by the reticle, camera ray and dash/grapple aiming.
export const RETICLE=Object.freeze({x:-4,y:-80});
export const aimNdc=(width,height)=>[2*RETICLE.x/width,-2*RETICLE.y/height];

// Observation angles never mutate Player.yaw/pitch, the movement/skill frame.
export class FreeLook {
  constructor(){this.cancel();}
  cancel(){this.held=false;this.yaw=0;this.pitch=0;}
  press(){this.held=true;}
  release(){this.held=false;}
  get active(){return this.held||this.yaw!==0||this.pitch!==0;}
  move(yawDelta,pitchDelta,basePitch){
    if(!this.held)return;
    this.yaw=Math.max(-Math.PI,Math.min(Math.PI,this.yaw+yawDelta));
    this.pitch=Math.max(-1.35-basePitch,Math.min(1.45-basePitch,this.pitch+pitchDelta));
  }
  update(dt){
    if(this.held)return;
    const decay=Math.exp(-14*Math.max(0,dt));this.yaw*=decay;this.pitch*=decay;
    if(Math.abs(this.yaw)<.0001)this.yaw=0;if(Math.abs(this.pitch)<.0001)this.pitch=0;
  }
  angles(p){return {yaw:p.yaw+this.yaw,pitch:Math.max(-1.35,Math.min(1.45,p.pitch+this.pitch))};}
  snapshot(){return {held:this.held,active:this.active,yaw:this.yaw,pitch:this.pitch};}
}

// Feet-relative pivot for every pose. A low ceiling can still retract it safely.
// Resolve the full arm each frame (including the return orbit), never interpolate
// through solids. A second sweep protects lateral motion around thin corners.
export function cameraPlacement(world,p,yaw,pitch,arm,aspect,previous=null,lower=0){
  const pivotHeight=CAMERA.pivot-Math.max(0,Math.min(.4,lower));
  const low=p.y+.3;let ceiling=null,cursor=low;
  // On a curved walkable back, the inflated floor can contain the low ray
  // origin. Its upward-facing surface is support, not a low ceiling.
  for(let i=0;i<4&&cursor<p.y+pivotHeight;i++){const hit=world.ray([p.x,cursor,p.z],[0,1,0],p.y+pivotHeight-cursor,.28);if(!hit)break;if(hit.normal[1]<-.05){ceiling={distance:cursor-low+hit.distance};break;}cursor+=Math.max(.35,hit.distance+.02);}
  const pivot=[p.x,ceiling?Math.min(p.y+pivotHeight,low+Math.max(0,ceiling.distance-.02)):p.y+pivotHeight,p.z];
  const basis=viewBasis(yaw,pitch),offset=shoulderOffset(aspect);
  const delta=basis.forward.map((v,i)=>-v*arm+basis.right[i]*offset),length=Math.hypot(...delta),direction=delta.map(v=>v/length);
  const hit=world.ray(pivot,direction,length,.28),distance=hit?Math.max(0,hit.distance-.08):length;
  let position=pivot.map((v,i)=>v+direction[i]*distance);
  if(previous){const d=position.map((v,i)=>v-previous[i]),n=Math.hypot(...d);
    if(n>.0001&&n<10){const h=world.ray(previous,d.map(v=>v/n),n,.12);
      if(h&&h.distance>0)position=previous.map((v,i)=>v+d[i]/n*Math.max(0,h.distance-.02));
    }
  }
  return {pivot,position,basis,distance:Math.hypot(...position.map((v,i)=>v-pivot[i]))};
}
