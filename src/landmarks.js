import {groundProfile} from './structural-profile.js';
import {expandedLandmark,landmarkDetail} from './landmark-designs.js';
import * as THREE from '../vendor/three.module.js';
import {buildObjectBatch} from './biome-objects.js';
import {IDENTITY,basisAlong} from './solid-shapes.js';
import {landmarkSite,LANDMARK_CELL} from './landmark-sites.js';
import {ground} from './continuum-field.js';
export function landmarkParts(h){
 const p=[],add=(shape,c,s,color,solid=true,basis=IDENTITY)=>p.push({shape,c,s,color,solid,basis}),B=(c,s,col,solid=true)=>add('box',c,s,col,solid),E=(c,s,col)=>add('sphere',c,s,col),C=(c,s,col)=>add('round',c,s,col);
 const beam=(a,b,r,col)=>E(a.map((v,i)=>(v+b[i])/2),[r,Math.hypot(...a.map((v,i)=>v-b[i]))/2+r*.2,r],col);
 const floor=h.groundHigh-h.y+2;
 if(h.kind===0){
  // A civic skyline: three tapering towers with sky gardens and a public arcade.
  for(const [x,z,height,w]of [[-40,0,410,38],[24,-32,520,42],[30,38,300,32]]){
   B([x,height/2,z],[w,height,w],0x9eafa6);for(let y=50;y<height;y+=42){B([x,y,z],[w+7,3,w+7],0x496d70);B([x,y+4,z],[w+3,5,w+3],0x68825c);}
   B([x,height+24,z],[w*.4,48,w*.4],0xc2cbbb);
   for(const side of [-1,1])B([x+side*(w/2+.1),height*.51,z],[.3,height*.82,w*.65],0x385766,false);
  }B([-4,270,0],[78,14,18],0xb2beb2);
 }else if(h.kind===1){
  // Smelting halls, cooling vessels, gantry and four chimneys form one complex.
  B([0,4,-12],[180,8,132],0x64777c);B([0,65,-77],[180,130,2],0x64777c);for(const x of [-89,89])B([x,65,-12],[2,130,132],0x64777c);B([0,100,53],[180,60,2],0x64777c);for(const x of [-86,-24,24,86])B([x,35,53],[8,70,3],0x94a59b);B([0,135,-12],[190,10,140],0x99a4a0);
  for(let i=0;i<6;i++)B([-75+i*30,147,-12],[22,18,136],i%2?0xb3b69c:0x415b64);
  for(const x of [-72,-24,24,72]){C([x,225,-72],[12,450,12],0x9c8065);for(const y of [200,300,400])C([x,y,-72],[12.5,9,12.5],0x44585e);}
  for(const x of [-72,72]){C([x,110,80],[28,220,28],0x92a6a1);E([x,222,80],[28,15,28],0xbac6b6);}
  B([0,180,80],[164,12,14],0xbaad7c);for(const x of [-100,100])B([x,90,80],[8,180,12],0x4c666a);
  for(const x of [-48,48])B([x,35,54.1],[30,55,1],0x233c46);
 }else if(h.kind===2){
  // A broad stepped silhouette, with a narrow stair ribbon and summit temple.
  for(let i=0;i<26;i++){const w=216-i*7.6;B([0,i*10+5,0],[w,10,w],i%3?0xc5a16e:0xa67c50);}
  B([0,273,0],[28,26,28],0xe2c291);B([0,290,0],[38,8,38],0xab7d4d);
  for(let i=0;i<130;i++)B([0,i*2+1,108-i*.77],[9,2,2],0xe4c691);
 }else if(h.kind===3){
  E([0,280,0],[30,310,30],0x5c6650);
  for(let i=0;i<8;i++){const a=i*Math.PI/4,x=Math.cos(a)*90,z=Math.sin(a)*90,basis=basisAlong([0,360,0],[x,480,z]);add('sphere',[x/2,420,z/2],[12,Math.hypot(x,120,z)/2,12],0x6d7653,true,basis);E([x,480+(i%3)*35,z],[62,40,62],i%2?0x64874c:0x436d4d);const rb=basisAlong([0,60,0],[x,0,z]);add('sphere',[x/2,30,z/2],[13,Math.hypot(x,60,z)/2,13],0x61724e,true,rb);}
  E([0,580,0],[85,65,85],0x7e9b5b);
 }else if(h.kind===4){
  // Five exact faceted peaks share their triangle planes with the physics.
  for(const [x,z,height,rx,rz]of [[0,0,510,160,155],[-82,30,290,76,95],[70,-22,360,85,90],[-10,74,235,106,62],[40,-90,260,78,65]])add('peak',[x,height/2,z],[rx,height,rz],height>400?0x929e99:0x6b7d78);

 }
 expandedLandmark(h,add);landmarkDetail(h,p,add);
 // Bases are embedded into sampled terrain; no floating bottom faces.
 if(h.kind<3)B([0,floor/2,0],[h.kind===0?138:h.kind===1?226:220,floor,h.kind===0?138:h.kind===1?226:220],h.kind===2?0xa88054:0x6f7f79);
 const horizontal=[1,.66,.7,1,.5][h.kind]??1;
 return groundProfile(p.map(a=>({...a,c:[a.c[0]*horizontal,a.c[1],a.c[2]*horizontal],s:[a.s[0]*horizontal,a.s[1],a.s[2]*horizontal]})),{organic:h.theme===3||h.kind===3,radius:h.radius||100});
}
export function createLandmarks(scene,world,resources,seed){
 const live=new Map();let created=0,released=0,fresh=true;
 function drop(id){const e=live.get(id);world.remove(id);scene.remove(e.group);for(const m of e.meshes){m.dispose();if(m.userData.ownedGeometry)m.geometry.dispose();}live.delete(id);released++;}
 function add(h){const row={...h,kind:'landmark',landmark:true,materialStyle:h.kind===4?2:h.theme===3?1:h.theme===1?3:0,parts:landmarkParts(h)},group=new THREE.Group(),batch=buildObjectBatch([row],[h.x,0,h.z],h.id,resources);if(batch.meshes.length)group.add(...batch.meshes);group.position.set(h.x-world.offset.x,0,h.z-world.offset.z);scene.add(group);world.add(h.id,batch.solids);live.set(h.id,{h,group,...batch});created++;}
 return {
  update(p){const x=p.x+world.offset.x,z=p.z+world.offset.z,cx=Math.floor(x/LANDMARK_CELL),cz=Math.floor(z/LANDMARK_CELL),pins=new Set([p.support,p.wall?.box,p.grapple?.box,p.climbSupport,p.mantle?.box].map(b=>b?.landmarkId).filter(Boolean));
   if(world.experienceLandmark&&!pins.size){for(const id of [...live.keys()])drop(id);return;}
   for(const [id,e]of live)if(!pins.has(id)&&Math.hypot(e.h.x-x,e.h.z-z)>5600+e.h.radius)drop(id);
   if(!live.size){const candidates=[];for(let a=cx-4;a<=cx+4;a++)for(let b=cz-4;b<=cz+4;b++){const h=landmarkSite(a,b,seed);if(h){const d=Math.hypot(h.x-x,h.z-z);if(fresh||d-h.radius>5200)candidates.push({h,d});}}candidates.sort((a,b)=>a.d-b.d);if(candidates.length){add(candidates[0].h);fresh=false;}}
   for(const e of live.values())e.group.position.set(e.h.x-world.offset.x,0,e.h.z-world.offset.z);
  },
  teleport(){for(const id of [...live.keys()])drop(id);fresh=true;},
  destination(kind,p){const x=p.x+world.offset.x,z=p.z+world.offset.z,cx=Math.floor(x/LANDMARK_CELL),cz=Math.floor(z/LANDMARK_CELL);let best=null;for(let ring=0;ring<=24;ring++){for(let a=cx-ring;a<=cx+ring;a++)for(let b=cz-ring;b<=cz+ring;b++){if(ring&&a!==cx-ring&&a!==cx+ring&&b!==cz-ring&&b!==cz+ring)continue;const h=landmarkSite(a,b,seed);if(h?.kind!==kind)continue;const d=Math.hypot(h.x-x,h.z-z);if(!best||d<best.d)best={...h,d};}if(best&&ring>=2)break;}return best;},
  snapshot(){return {active:live.size,cap:1,created,released,landmarks:[...live.values()].map(e=>({...e.h,parts:e.instances,solids:e.solids.length,height:Math.max(...e.solids.map(b=>b.maxY))-e.h.y}))};},
  dispose(){for(const id of [...live.keys()])drop(id);}
 };
}
