import {reservedLandmark} from './landmark-sites.js';
import * as THREE from '../vendor/three.module.js';
import {PLANTS} from './plant-model.js';
import {objectParts,buildObjectBatch} from './biome-objects.js';
import {biomes,hash,ground,roadAt,inHabitat,normal} from './continuum-field.js';
export const GROVE_CELL=192,MAX_PLANTS=16;
const homes=new Map();
export function partBounds(parts){const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(const p of parts){for(let i=0;i<3;i++){const e=p.shape==='sphere'?Math.hypot(p.basis[i]*p.s[0],p.basis[i+3]*p.s[1],p.basis[i+6]*p.s[2]):p.s[i]*(['box','peak'].includes(p.shape)&&i===1?.5:p.shape==='box'?.5:1);min[i]=Math.min(min[i],p.c[i]-e);max[i]=Math.max(max[i],p.c[i]+e);}}return {min,max,size:max.map((v,i)=>v-min[i])};}
export function plantHome(cx,cz,seed=23023){
 const key=`${cx},${cz},${seed}`;if(homes.has(key))return homes.get(key);
 const x=cx*GROVE_CELL+96+(hash(cx,cz,seed)-.5)*24,z=cz*GROVE_CELL+96+(hash(cz,cx,seed+1)-.5)*24,w=biomes(x,z)[3];let row=null;
 if(hash(cx,cz,seed+11)<w*1.35&&!inHabitat(x,z,140,seed)&&!reservedLandmark(x,z,160,seed)&&normal(x,z)[1]>.88){
  const index=((cx+3*cz)%10+10)%10,kind=PLANTS[index].kind,height=52+hash(cz,cx,seed)*32,sizeFactor=.5+.5*hash(cx,cz,seed+733),r={id:`plant:${cx},${cz}`,giant:true,kind,index,x,y:ground(x,z)-1.25,z,height,sizeFactor,scale:5*sizeFactor,yaw:0,variant:hash(cx,cz),theme:3,why:'moist forest / road-clear root and canopy envelope'};
  const parts=objectParts(r),bounds=partBounds(parts),low=parts.filter(p=>p.c[1]-Math.max(...p.s)<18),radius=Math.max(...low.map(p=>Math.hypot(p.c[0],p.c[2])+Math.max(p.s[0],p.s[2])));
  if(roadAt(x,z,seed).clearance>radius+4)row={...r,bounds,radius:Math.max(Math.abs(bounds.min[0]),bounds.max[0],Math.abs(bounds.min[2]),bounds.max[2]),rootRadius:radius};
 }
 if(homes.size>=1200)homes.delete(homes.keys().next().value);homes.set(key,row);return row;
}
export function createGrove(scene,world,resources,seed){const groveMaterial=resources.material.clone();groveMaterial.transparent=true;groveMaterial.depthWrite=true;groveMaterial.alphaTest=.015;groveMaterial.customProgramCacheKey=()=>resources.material.customProgramCacheKey()+'-grove-air';groveMaterial.onBeforeCompile=s=>{resources.material.onBeforeCompile(s);s.fragmentShader=s.fragmentShader.replace('#include <fog_fragment>','#include <fog_fragment>\n float groveCoverage=1.0-smoothstep(240.0,448.0,airDistance);if(groveCoverage<.015)discard;gl_FragColor.a*=groveCoverage;');};const groveResources={...resources,material:groveMaterial};const live=new Map(),low={sphere:new THREE.SphereGeometry(1,12,8),round:new THREE.CylinderGeometry(1,1,1,12),box:resources.geometry.box,rock:resources.geometry.rock};let created=0,released=0,maxLive=0;
 function drop(id){const e=live.get(id);world.remove(id);scene.remove(e.group);for(const m of e.meshes){m.dispose();m.userData.authoredGeometry?.dispose();}live.delete(id);released++;}
 function add(row){const group=new THREE.Group(),batch=buildObjectBatch([row],[row.x,0,row.z],row.id,groveResources);group.position.set(row.x-world.offset.x,0,row.z-world.offset.z);for(const m of batch.meshes)m.userData.authoredGeometry=m.geometry;if(batch.meshes.length)group.add(...batch.meshes);scene.add(group);world.add(row.id,batch.solids);live.set(row.id,{row,group,...batch});created++;maxLive=Math.max(maxLive,live.size);}
 return {
  update(p,{full=false}={}){const x=p.x+world.offset.x,z=p.z+world.offset.z,cx=Math.floor(x/GROVE_CELL),cz=Math.floor(z/GROVE_CELL),pinned=new Set([p.support,p.wall?.box,p.grapple?.box,p.climbSupport,p.mantle?.box].map(b=>b?.plantId).filter(Boolean));
   for(const [id,e]of live)if(!pinned.has(id)&&Math.hypot(e.row.x-x,e.row.z-z)>480+e.row.radius)drop(id);
   const candidates=[];for(let a=cx-4;a<=cx+4;a++)for(let b=cz-4;b<=cz+4;b++){const row=plantHome(a,b,seed);if(row&&!live.has(row.id)){const d=Math.hypot(row.x-x,row.z-z)-row.radius;if(d<448)candidates.push({row,d});}}
   candidates.sort((a,b)=>a.d-b.d);let built=0;for(const c of candidates){if(live.size>=MAX_PLANTS)break;if(!full&&c.d>180&&built>=1)break;add(c.row);built++;}
   for(const e of live.values()){const d=Math.hypot(e.row.x-x,e.row.z-z)-e.row.radius;e.lod=d>350?1:0;e.group.position.set(e.row.x-world.offset.x,0,e.row.z-world.offset.z);for(const m of e.meshes){m.geometry=(e.lod?low[m.userData.shape]:m.userData.authoredGeometry);m.castShadow=!e.lod;}}
  },
  rows(){return [...live.values()].map(e=>e.row);},
  destination(index,p){const x=p.x+world.offset.x,z=p.z+world.offset.z,cx=Math.floor(x/GROVE_CELL),cz=Math.floor(z/GROVE_CELL);let best=null;for(let ring=0;ring<=40;ring++){for(let a=cx-ring;a<=cx+ring;a++)for(const b of ring?[cz-ring,cz+ring]:[cz]){const r=plantHome(a,b,seed);if(r?.index===index){const d=Math.hypot(r.x-x,r.z-z);if(!best||d<best.d)best={...r,d};}}for(let b=cz-ring+1;b<cz+ring;b++)for(const a of [cx-ring,cx+ring]){const r=plantHome(a,b,seed);if(r?.index===index){const d=Math.hypot(r.x-x,r.z-z);if(!best||d<best.d)best={...r,d};}}if(best&&ring*GROVE_CELL>best.d+GROVE_CELL)return best;}return best;},
  snapshot(){return {active:live.size,cap:MAX_PLANTS,created,released,maxLive,plants:[...live.values()].map(e=>({id:e.row.id,kind:e.row.kind,index:e.row.index,position:[e.row.x,e.row.y,e.row.z],bounds:e.row.bounds,scale:e.row.scale,sizeFactor:e.row.sizeFactor,lod:e.lod,solids:e.solids.length,instances:e.instances}))};},
  dispose(){for(const id of [...live.keys()])drop(id);low.sphere.dispose();low.round.dispose();groveMaterial.dispose();}
 };
}
