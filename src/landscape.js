import * as THREE from '../vendor/three.module.js';
import {buildObjectBatch} from './biome-objects.js';
// A bounded full-circle ordinary-object ring, independent of camera yaw.
// Exact placements share the near silhouette; distance air fades the outer ring.
export const LANDSCAPE_RADIUS=448;
export function createLandscape(scene,world,resources,seed){
 const live=new Map(),ready=[],jobs=new Set(),mask=new Uint8Array(128*128),texture=new THREE.DataTexture(mask,128,128,THREE.RedFormat);texture.needsUpdate=true;const plantMask=new Uint8Array(128*128),plantTexture=new THREE.DataTexture(plantMask,128,128,THREE.RedFormat);plantTexture.needsUpdate=true;
 const uniforms={origin:{value:new THREE.Vector2()},eye:{value:new THREE.Vector3()},mask:{value:texture},plants:{value:plantTexture}};
 const mat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.86,transparent:true,depthWrite:true,alphaTest:.015});
 mat.onBeforeCompile=s=>{
  s.uniforms.landOrigin=uniforms.origin;s.uniforms.landEye=uniforms.eye;s.uniforms.nearMask=uniforms.mask;s.uniforms.plantMask=uniforms.plants;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 ownerCell;attribute float ownerClass;varying float landClass;varying vec2 landOwner;varying vec3 landPoint;').replace('#include <begin_vertex>','#include <begin_vertex>\nlandOwner=ownerCell;landClass=ownerClass;landPoint=(modelMatrix*instanceMatrix*vec4(position,1.0)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <fog_fragment>','#include <fog_fragment>\nfloat air=smoothstep(180.0,410.0,length(landPoint.xz-landEye.xz));gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,air*.65);gl_FragColor.a*=coverage;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 landOwner;varying vec3 landPoint;varying float landClass;uniform sampler2D nearMask;uniform sampler2D plantMask;uniform vec3 landEye;').replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
vec2 uv=(mod(landOwner,128.0)+.5)/128.0;if(landClass>.5?texture2D(plantMask,uv).r>.5:texture2D(nearMask,uv).r>.5)discard;
float d=length(landPoint.xz-landEye.xz);float coverage=1.0-smoothstep(240.0,448.0,d);
if(coverage<.015)discard;
`);
 };
 const proxy={...resources,visualOnly:true,material:mat,geometry:{...resources.geometry,round:new THREE.CylinderGeometry(1,1,1,8),sphere:new THREE.SphereGeometry(1,8,6)}};
 let queue=[],centre='',wanted=new Set(),initialKeys=[],initialReady=false,built=0,released=0,maxBuildMs=0;
 const worker=typeof Worker==='undefined'?null:new Worker(new URL('./landscape-worker.js',import.meta.url),{type:'module'});
 if(worker)worker.onmessage=({data:q})=>{jobs.delete(q.key);if(wanted.has(q.key)&&!live.has(q.key))ready.push(q);};
 function drop(k){const e=live.get(k);scene.remove(e.group);for(const m of e.meshes){m.dispose();if(m.userData.ownedGeometry)m.geometry.dispose();}live.delete(k);released++;}
 function build(q){const t=performance.now(),group=new THREE.Group(),batch=buildObjectBatch(q.rows,[q.tx*(q.tile||256),0,q.tz*(q.tile||256)],q.key,proxy);if(batch.meshes.length)group.add(...batch.meshes);scene.add(group);live.set(q.key,{...q,group,meshes:batch.meshes,instances:batch.instances});built++;maxBuildMs=Math.max(maxBuildMs,performance.now()-t);}
 return {
  update(p,near,groveRows=[]){const x=p.x+world.offset.x,z=p.z+world.offset.z,tx=Math.floor(x/256),tz=Math.floor(z/256),key=`${tx},${tz}`;
   if(key!==centre){wanted=new Set();queue=[];for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){if(Math.hypot(a,b)>2)continue;const q={tx:tx+a,tz:tz+b,key:`${tx+a},${tz+b}`,seed,d:Math.hypot(a,b)};wanted.add(q.key);if(!live.has(q.key)&&!jobs.has(q.key))queue.push(q);}queue.sort((a,b)=>a.d-b.d);if(!initialKeys.length)initialKeys=queue.filter(q=>q.d<=3).map(q=>q.key);for(const k of live.keys())if(!wanted.has(k))drop(k);ready.splice(0,ready.length,...ready.filter(q=>wanted.has(q.key)));centre=key;}
   while(worker&&jobs.size<2&&queue.length){const q=queue.shift();jobs.add(q.key);worker.postMessage(q);}if(ready.length){const q=ready.shift();if(wanted.has(q.key)&&!live.has(q.key))build(q);}
   if(!initialReady&&initialKeys.every(k=>live.has(k)))initialReady=true;mask.fill(0);for(const key of near.keys()){const [a,b]=key.split(',').map(Number);mask[((b%128+128)%128)*128+(a%128+128)%128]=255;}texture.needsUpdate=true;plantMask.fill(0);for(const r of groveRows){const a=Math.floor(r.x/64),b=Math.floor(r.z/64);plantMask[((b%128+128)%128)*128+(a%128+128)%128]=255;}plantTexture.needsUpdate=true;
   uniforms.eye.value.set(p.x,p.y,p.z);uniforms.origin.value.set(world.offset.x,world.offset.z);
   for(const e of live.values())e.group.position.set(e.tx*(e.tile||256)-world.offset.x,0,e.tz*(e.tile||256)-world.offset.z);
  },snapshot(){return {initialReady,tiles:live.size,cap:13,pending:queue.length+jobs.size+ready.length,workerJobs:jobs.size,instances:[...live.values()].reduce((n,e)=>n+e.instances,0),built,released,maxBuildMs,radius:LANDSCAPE_RADIUS};},dispose(){worker?.terminate();for(const k of [...live.keys()])drop(k);texture.dispose();plantTexture.dispose();proxy.geometry.round.dispose();proxy.geometry.sphere.dispose();mat.dispose();}
 };
}
