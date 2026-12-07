import * as THREE from '../vendor/three.module.js';
import {terrainGeometry} from './continuum-mesh.js';
// The far layer uses the same base/top/ceiling topology as near terrain. A tile
// ownership mask removes the backing once either real near or middle tiles exist.
export function createFarLandscape(scene,material){
 const live=new Map(),centre={value:new THREE.Vector2()},logicalOrigin={value:new THREE.Vector2()},mask=new Uint8Array(17*17),texture=new THREE.DataTexture(mask,17,17,THREE.RedFormat);
 texture.magFilter=texture.minFilter=THREE.NearestFilter;texture.generateMipmaps=false;
 const farMaterial=material.clone();farMaterial.customProgramCacheKey=()=> 'far-open-portals-v2';
 farMaterial.onBeforeCompile=s=>{s.uniforms.tileCentre=centre;s.uniforms.logicalOrigin=logicalOrigin;s.uniforms.tileOwners={value:texture};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 farXZ;uniform vec2 logicalOrigin;').replace('#include <begin_vertex>','#include <begin_vertex>\nfarXZ=(modelMatrix*vec4(position,1.0)).xz+logicalOrigin;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 farXZ;uniform vec2 tileCentre;uniform sampler2D tileOwners;').replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nvec2 cell=floor(farXZ/64.0)-tileCentre+vec2(8.0);if(all(greaterThanEqual(cell,vec2(0.0)))&&all(lessThan(cell,vec2(17.0)))&&texture2D(tileOwners,(cell+.5)/17.0).r>.5)discard;');};
 let queue=[],key='';const tile=512;
 function build(cx,cz){const g=terrainGeometry(cx*8,cz*8,16,512),m=new THREE.Mesh(g,farMaterial);m.userData={cx,cz};scene.add(m);return m;}
 return {update(p,origin,near=new Map(),middle=[]){
  const tx=Math.floor((p.x+origin.x)/64),tz=Math.floor((p.z+origin.z)/64);centre.value.set(tx,tz);logicalOrigin.value.set(origin.x,origin.z);mask.fill(0);
  for(const k of [...near.keys(),...middle]){const [x,z]=k.split(',').map(Number),a=x-tx+8,b=z-tz+8;if(a>=0&&a<17&&b>=0&&b<17)mask[b*17+a]=255;}texture.needsUpdate=true;
  const cx=Math.floor((p.x+origin.x)/tile),cz=Math.floor((p.z+origin.z)/tile),next=`${cx},${cz}`;
  if(key!==next){const wanted=new Set();queue=[];for(let a=-8;a<=8;a++)for(let b=-8;b<=8;b++)if(a*a+b*b<=68){const k=`${cx+a},${cz+b}`;wanted.add(k);if(!live.has(k))queue.push({cx:cx+a,cz:cz+b,key:k,d:a*a+b*b});}queue.sort((a,b)=>a.d-b.d);for(const [k,m]of live)if(!wanted.has(k)){scene.remove(m);m.geometry.dispose();live.delete(k);}key=next;}
  if(queue.length){const q=queue.shift();live.set(q.key,build(q.cx,q.cz));}for(const m of live.values())m.position.set(m.userData.cx*tile-origin.x,0,m.userData.cz*tile-origin.z);
 },get size(){return live.size;},dispose(){for(const m of live.values()){scene.remove(m);m.geometry.dispose();}live.clear();texture.dispose();farMaterial.dispose();}};
}
