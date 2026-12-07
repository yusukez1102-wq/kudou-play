import {peakSurface,peakNormal} from './peak-shape.js';
import {wallRunAllowed} from './wall-run-surface.js';
import {wallable} from './surface-rules.js';
import {ellipsoidSurface,shapeNormal} from './solid-shapes.js';
import {StreamWorld} from './stream-city.js';
import {T,box} from './physics.js';
import {sample,normal,vertexValues,SEED} from './continuum-field.js';
import {footprint,capsuleFootprint,raySolid} from './island-collision.js';

export class ContinuumWorld extends StreamWorld{
 constructor(seed=SEED){super();this.seed=seed;this.offset={x:0,z:0};this.continuum=true;this.fields=new Map();}
 heights(x,z){x+=this.offset.x;z+=this.offset.z;const cx=Math.floor(x/64),cz=Math.floor(z/64),field=this.fields.get(`${cx},${cz}`);if(!field)return {base:sample(x,z),top:sample(x,z,'top'),bottom:sample(x,z,'bottom')};const ix=Math.floor(x)-cx*64,iz=Math.floor(z)-cz*64,u=x-Math.floor(x),v=z-Math.floor(z),i=(iz*65+ix)*3,out=[];for(let k=0;k<3;k++){const a=field[i+k],b=field[i+3+k],c=field[i+195+k],d=field[i+198+k];out[k]=u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);}return {base:out[0],top:out[1],bottom:out[2]};}
 surface(b,x,z){if(b.peak)return peakSurface(b,x,z);if(b.ellipsoid)return ellipsoidSurface(b,x,z);if(!b.surface)return {low:b.minY,high:b.maxY};const h=this.heights(x,z);return b.surface==='base'?{low:-150,high:h.base}:{low:h.bottom,high:h.top};}
 addTerrain(key,cx,cz,packedField=null){const x=cx*64-this.offset.x,z=cz*64-this.offset.z,field=packedField||new Float64Array(65*65*3);if(!packedField)for(let iz=0;iz<=64;iz++)for(let ix=0;ix<=64;ix++)field.set(vertexValues(cx*64+ix,cz*64+iz),(iz*65+ix)*3);this.fields.set(key,field);this.add(key,['base','vault'].map(surface=>Object.assign(box(`terrain:${key}:${surface}`,x+32,-150,z+32,64,400,64),{surface,chunkKey:key})));}
 remove(key){super.remove(key);this.fields.delete(key);}
 overlaps(x,y,z,h=T.height,ignore=null){
  for(const b of this.near(x,z,1)){if(b===ignore)continue;const a=this.surface(b,x,z);if(a.high<=a.low+.001||y+h<=a.low+.001||y>=a.high-.001)continue;if(b.surface){if(x>=b.minX&&x<=b.maxX&&z>=b.minZ&&z<=b.maxZ)return true;}else if(capsuleFootprint(b,x,z,y,h).distance<T.radius-.00001)return true;}return false;
 }
 wall(p,previous=null,forRunning=false){let best=null,score=-Infinity;
  for(const b of this.near(p.x,p.z,2)){if(b.surface)continue;if(b.ellipsoid?(b.minY>p.y+p.height-.15||b.maxY<p.y+.1):(b.minY>p.y+.25||b.maxY<p.y+1.3))continue;const f=capsuleFootprint(b,p.x,p.z,p.y,p.height);if(f.distance<T.radius-.02||f.distance>T.wallReach)continue;
   const contactNormal=b.peak?peakNormal(b,[p.x,f.contactY,p.z]):b.ellipsoid?shapeNormal(b,[p.x,f.contactY,p.z]):[f.nx,0,f.nz];if(forRunning&&(!wallable(contactNormal,previous?.box===b)||!wallRunAllowed(b,p.x,f.contactY??p.y+p.height/2,p.z)))continue;
   let tx=f.nz,tz=-f.nx;if(tx*p.vx+tz*p.vz<0){tx=-tx;tz=-tz;}const s=(T.wallReach-f.distance)*2+Math.abs(tx*p.vx+tz*p.vz)*.03+(previous?(tx*previous.tx+tz*previous.tz)*2:0)+(previous?.box===b?1:0);
   if(s>score){score=s;best={nx:f.nx,nz:f.nz,tx,tz,distance:f.distance,box:b,continuous:!!(b.circle||b.ellipsoid),contactY:f.contactY??p.y+p.height/2,normal:contactNormal};}}
  return best;
 }
 shift(x,z){super.shift(x,z);this.offset.x+=x;this.offset.z+=z;for(const b of this.boxes){if(b.circle){b.circle.x-=x;b.circle.z-=z;}if(b.ellipsoid||b.peak){b.center[0]-=x;b.center[2]-=z;}}}
 ray(o,d,length,pad=0){let best=null;const candidates=new Set();for(let t=0;t<=length;t+=8)for(const b of this.near(o[0]+d[0]*t,o[2]+d[2]*t,8+pad))if(!b.surface)candidates.add(b);
  for(const b of candidates){const hit=raySolid(b,o,d,length,pad);if(hit&&(!best||hit.distance<best.distance))best=hit;}
  const limit=Math.min(length,best?.distance??length),ox=o[0]+this.offset.x,oz=o[2]+this.offset.z;
  // Traverse every triangle boundary. Within an interval both surfaces and ray
  // are linear, so clipping inequalities cannot skip thin ceilings or ridges.
  let t=0;for(let count=0;t<limit+1e-8&&count<1600;count++){
   let end=limit;for(const [a,v]of [[ox,d[0]],[oz,d[2]],[ox+oz,d[0]+d[2]]])if(Math.abs(v)>1e-10){const at=a+v*(t+1e-7),edge=v>0?Math.floor(at)+1:Math.ceil(at)-1;end=Math.min(end,(edge-a)/v);}end=Math.max(t+1e-7,end);
   const x=o[0]+d[0]*t,z=o[2]+d[2]*t,ex=o[0]+d[0]*end,ez=o[2]+d[2]*end,a=this.heights(x,z),b=this.heights(ex,ez),y=o[1]+d[1]*t,ey=o[1]+d[1]*end;
   for(const layer of ['base','vault']){let lo=0,hi=1;const planes=layer==='base'?[[a.base+pad-y,b.base+pad-ey]]:[[a.top+pad-y,b.top+pad-ey],[y-a.bottom+pad,ey-b.bottom+pad],[a.top-a.bottom-.00001,b.top-b.bottom-.00001]];
    for(const [u,v]of planes){if(u<0&&v<0){hi=-1;break;}if(u<0)lo=Math.max(lo,-u/(v-u));else if(v<0)hi=Math.min(hi,-u/(v-u));}
    if(lo<=hi){const hitT=t+(end-t)*lo,gx=ox+d[0]*hitT,gz=oz+d[2]*hitT,key=`${Math.floor((gx+d[0]*1e-6)/64)},${Math.floor((gz+d[2]*1e-6)/64)}`,collider=this.chunks.get(key)?.find(c=>c.surface===layer);if(collider){let n=normal(gx,gz,layer==='base'?'base':'top');if(layer==='vault'&&Math.abs(o[1]+d[1]*hitT-sample(gx,gz,'bottom'))<.1+pad)n=normal(gx,gz,'bottom').map(v=>-v);const hit={distance:hitT,normal:n,box:collider};if(!best||hitT<best.distance)best=hit;return best;}}
   }if(end>=limit)break;t=end;
  }return best;
 }
}
