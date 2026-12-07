import {groundProfile} from './structural-profile.js';
import {minimumParts} from './object-envelope.js';
import {surfaceMaterial} from './surface-material.js';
import {themeParts} from './theme-parts.js';
import {setPeak,peakTriangles} from './peak-shape.js';
import {plantParts,PLANTS,PLANT_SCALE} from './plant-model.js';
import * as THREE from '../vendor/three.module.js';
import {box} from './physics.js';
import {setEllipsoid,basisAlong,IDENTITY} from './solid-shapes.js';
// Parts are authored in metres inside the placement envelope. Solids are derived
// from these descriptors; small painted facade details are explicitly decorative.
function authoredParts(r){if(r.parts)return r.parts;if(PLANTS.some(p=>p.kind===r.kind)&&r.kind!=='canopy')return plantParts(r);const p=[],add=(shape,c,s,color,solid=true,basis=IDENTITY)=>p.push({shape,c,s,color,solid,basis}),B=(c,s,col,solid=true)=>add('box',c,s,col,solid),E=(c,s,col,solid=true,basis=IDENTITY)=>add('sphere',c,s,col,solid,basis),C=(c,s,col,solid=true)=>add('round',c,s,col,solid),beam=(a,b,rad,col,solid=true)=>E(a.map((v,i)=>(v+b[i])/2),[rad,Math.hypot(...a.map((v,i)=>v-b[i]))/2+rad,rad],col,solid,basisAlong(a,b));
 const h=r.height;const extra=themeParts(r,add);if(extra)return p;
 if(r.kind==='house'||r.kind==='shop'){
  const shop=r.kind==='shop',w=shop?8.8:7.6,d=shop?8:7.5,col=r.variant>.5?0xc9bba1:0xa3b3aa;
  B([0,h/2,0],[w,h,d],col);B([0,.35,0],[w+1,.7,d+1],0x82918b);
  if(shop){B([0,h+.38,0],[w+1.1,.76,d+1.1],0xe0dcc4);B([0,2.7,d/2+.6],[w+.8,.24,1.2],0x5b9c9b);B([0,1.5,d/2+.04],[w*.8,2,.08],0x31525e,false);B([0,3.5,d/2+.06],[w*.72,.55,.12],0x81cabd,false);B([-1.5,h+1.2,0],[2.3,1.3,2.5],0x788a90);}
  else{for(let i=0;i<4;i++)B([0,h+i*.4,0],[w+.8-i*1.6,.45,d+.7],0x655950);B([w*.28,h+1.3,-d*.25],[.7,2,.8],0x797c73);B([-.9,1.25,d/2+.03],[1.15,2.3,.08],0x4c655c,false);B([0,.3,d/2+.5],[2.6,.6,1],0xbbbaa6);}
  for(let y=3.5;y<h-1;y+=3.2)for(const side of [-1,1])for(const x of [-w*.28,w*.28]){B([x,y,side*(d/2+.03)],[1.65,1.65,.08],0x385568,false);B([x,y-.84,side*(d/2+.16)],[1.95,.16,.35],0xd9d7bd,false);}
  for(let y=3.5;y<h-1;y+=3.2)for(const side of [-1,1])for(const z of [-d*.26,d*.26])B([side*(w/2+.03),y,z],[.08,1.65,1.65],0x385568,false);
  B([-w/2+.2,2.3,d/2],[.13,4.6,.13],0x506c72);B([-w/2+.2,4.5,d/2+.5],[.65,.18,1.1],0xd4e4c5,false);
 }else if(r.kind==='factory'||r.kind==='warehouse'){
  const factory=r.kind==='factory';B([0,h*.3,0],[11,h*.6,10],0x75898d);B([0,.4,0],[12,.8,11],0x4a5b60);
  for(let i=0;i<4;i++){B([-4.2+i*2.8,h*.6+.5,0],[2.6,.9,10.5],i%2?0x9baba9:0x5b727b);B([-4.2+i*2.8,h*.6+1,-2.7],[1.8,.9,4.5],0x8b9f9e);}
  for(let x=-4;x<=4;x+=2)B([x,h*.27,5.06],[.14,h*.55,.1],0xc4bb91,false);
  B([0,2,5.1],[4,3.6,.12],0x334b58,false);B([0,.65,6],[5,1.3,1.6],0xa3a59a);
  if(factory){for(const x of [-3.8,3.8]){C([x,h*.62,-2.8],[.9,h*1.25,.9],0xb79575);for(let y=4;y<h*1.25;y+=4)C([x,y,-2.8],[.94,.3,.94],0x455d65);}
   beam([-5,3,-2],[-5,3,4],.45,0xa8babb);beam([-5,3,-2],[-5,h*.7,-2],.45,0xa8babb);
  }else for(const x of [-3,3])B([x,1.2,-6],[3,2.4,1.5],0xa9976a);
 }else if(r.kind==='tank'){
  C([0,h*.43,0],[4.4,h*.86,4.4],0x879d9c);E([0,h*.86,0],[4.4,1.5,4.4],0xb5c4b9);for(let y=1;y<h*.85;y+=3.5)C([0,y,0],[4.48,.18,4.48],0x51696d);B([4.65,h*.45,0],[.28,h*.9,.45],0xc6b284);for(let y=1;y<h*.88;y+=.6)B([4.8,y,0],[.15,.08,1],0xc6b284,false);beam([0,2,0],[0,2,5.3],.45,0x526e7b);
 }else if(r.kind==='mesa'||r.kind==='curve'){
  const radius=r.kind==='curve'?19:(r.authoredRadius??r.radius)*.8;
  if(r.kind==='curve'){E([0,h*.48,0],[radius,h*.52,radius],0xb49b76);}
  else{for(let i=0;i<6;i++){const k=1-i*.055;add('rock',[(i%2)*radius*.08,h*(i+.5)/6,0],[radius*k,h/6+.015,radius*.84*k],[0x9b7251,0xb48757,0xd4b27d,0xb49266,0xc6a16f,0xdac08f][i]);}}
  if(r.kind==='curve')for(let i=1;i<5;i++)E([0,h*i/5,0],[radius*(.66+.18*Math.sin(i)),.16,radius*.7],0x92704f,false);
 }else if(r.kind==='cactus'){
  beam([0,0,0],[0,h,0],.42,0x5a7960);for(const sign of [-1,1]){beam([0,h*.45,0],[sign*1.5,h*.45,0],.29,0x5a7960);beam([sign*1.5,h*.45,0],[sign*1.5,h*(sign===1?.85:.7),0],.3,0x6e8c69);}E([0,h+.1,0],[.45,.23,.45],0xc5ac6c,false);
 }else if(r.kind==='canopy'){
  beam([0,0,0],[1,h*.48,0],3.3,0x536c4b);beam([1,h*.40,0],[-1,h*.8,1],2.8,0x668250);
  for(let i=0;i<7;i++){const a=i*Math.PI*2/7,dx=Math.cos(a),dz=Math.sin(a);beam([0,3.5,0],[dx*15,1,dz*15],1.6,0x526c4c);beam([dx*12,1.6,dz*12],[dx*18,.2,dz*18],.85,0x6a8051);const y=h*(.57+(i%3)*.12);beam([0,y-5,0],[dx*9,y,dz*9],.9,0x647e4d);const leafBasis=[dz,0,-dx,0,1,0,dx,0,dz];E([dx*9,y,dz*9],[3.2,.65,11],i%2?0x759751:0x466e45,true,leafBasis);beam([dx*1,y+.5,dz*1],[dx*19,y+.5,dz*19],.17,0x9bb66a,false);for(const side of [-1,1])for(const k of [5,9,13])beam([dx*k,y+.55,dz*k],[dx*(k+2)+dz*side*2,y+.5,dz*(k+2)-dx*side*2],.07,0x809e56,false);
   if(i%2===0)beam([dx*10,y-1,dz*10],[dx*12,y-20,dz*12],.16,0x527444,false);
  }for(let i=0;i<3;i++){const a=i*Math.PI*2/3,dx=Math.cos(a),dz=Math.sin(a);E([dx*4,h*.86+i,dz*4],[2.8,.6,10],0x82a65c,true,[dz,0,-dx,0,1,0,dx,0,dz]);}
 }else if(r.kind==='fern'||r.kind==='agave'){
  const desert=r.kind==='agave';for(let i=0;i<9;i++){const a=i*Math.PI*2/9,dx=Math.cos(a),dz=Math.sin(a);beam([0,.1,0],[dx*2,h*(.35+.4*(i%2)),dz*2],desert?.22:.37,desert?0x88956a:0x507d47,false);}E([0,.7,0],[.45,.8,.45],desert?0x72875b:0x49723c,false);
 }
 if(['house','shop','factory','warehouse'].includes(r.kind)){const w=r.kind==='house'?7.6:r.kind==='shop'?8.8:11,d=r.kind==='house'?7.5:r.kind==='shop'?8:10,ht=r.kind==='factory'||r.kind==='warehouse'?h*.6:h;for(const side of [-1,1]){for(const x of [-w*.4,w*.4])B([x,ht/2,side*(d/2+.10)],[.22,ht,.2],0x84958b,false);for(const z of [-d*.4,d*.4])B([side*(w/2+.10),ht/2,z],[.2,ht,.22],0x84958b,false);for(let y=2;y<ht;y+=2.4)B([side*(w/2+.04),y,0],[.08,.10,d],0x435b60,false);}B([w*.25,ht+.5,-d*.2],[1.4,1,1.8],0x72888a);}
 return r.kind==='canopy'?p.map(a=>({...a,c:a.c.map(v=>v*(r.scale??PLANT_SCALE)),s:a.s.map(v=>v*(r.scale??PLANT_SCALE))})):p;}
export function buildObjectBatch(rows,origin,chunkKey,shared){const sets={box:[],round:[],sphere:[],rock:[],peak:[]},solids=[],temp=new THREE.Object3D(),colour=new THREE.Color(),cy=origin[1]||0;
 for(const r of rows){const co=Math.cos(r.yaw||0),si=Math.sin(r.yaw||0),rot=v=>[co*v[0]+si*v[2],v[1],-si*v[0]+co*v[2]];objectParts(r).forEach((p,i)=>{if(shared.visualOnly&&((!p.solid&&Math.max(...p.s)<3)||Math.max(...p.s)<1.5))return;const c=rot(p.c).map((v,k)=>v+[r.x,r.y,r.z][k]),basis=[...rot(p.basis.slice(0,3)),...rot(p.basis.slice(3,6)),...rot(p.basis.slice(6,9))];sets[p.shape].push({...p,c:c.map((v,k)=>v-origin[k]),basis,style:r.materialStyle??(r.giant||r.theme===3?1:['mesa','curve','hoodoo','cairn'].includes(r.kind)?2:r.theme===1?3:0),detail:p.solid||Math.max(...p.s)>3?0:1,ordinary:r.independent||r.giant?1:0,ownerClass:r.giant?1:0,owner:[Math.floor(r.x/64),Math.floor(r.z/64)]});if(shared.visualOnly||!p.solid)return;let b;if(p.shape==='peak')b=setPeak({id:r.id+':'+i},[c[0]-shared.offset.x,c[1],c[2]-shared.offset.z],p.s);else if(p.shape==='sphere')b=setEllipsoid({id:r.id+':'+i},[c[0]-shared.offset.x,c[1],c[2]-shared.offset.z],p.s,basis);else{const points=(p.shape==='round'?Array.from({length:16},(_,j)=>[Math.sin(j*Math.PI*2/16)*2,Math.cos(j*Math.PI*2/16)*2]):p.shape==='rock'?Array.from({length:7},(_,j)=>[Math.sin(j*Math.PI*2/7)*2,Math.cos(j*Math.PI*2/7)*2]):[[-1,-1],[1,-1],[1,1],[-1,1]]).map(([x,z])=>rot([x*p.s[0]/2,0,z*p.s[2]/2])).map(v=>[v[0]+c[0]-shared.offset.x,v[2]+c[2]-shared.offset.z]);b={id:r.id+':'+i,points,minX:Math.min(...points.map(p=>p[0])),maxX:Math.max(...points.map(p=>p[0])),minZ:Math.min(...points.map(p=>p[1])),maxZ:Math.max(...points.map(p=>p[1])),minY:c[1]-p.s[1]/2,maxY:c[1]+p.s[1]/2};}b.center??=[c[0]-shared.offset.x,c[1],c[2]-shared.offset.z];b.chunkKey=chunkKey;b.objectKind=r.kind;if(r.giant)b.plantId=r.id;if(r.landmark)b.landmarkId=r.id;solids.push(b);});}
 const meshes=[];for(const [shape,parts]of Object.entries(sets)){if(!parts.length)continue;const mesh=new THREE.InstancedMesh(shared.geometry[shape],shared.material,parts.length),m=new THREE.Matrix4();parts.forEach((p,i)=>{const b=p.basis;m.makeBasis(new THREE.Vector3(...b.slice(0,3)),new THREE.Vector3(...b.slice(3,6)),new THREE.Vector3(...b.slice(6,9)));temp.quaternion.setFromRotationMatrix(m);temp.position.set(...p.c);temp.scale.set(...p.s);temp.updateMatrix();mesh.setMatrixAt(i,temp.matrix);mesh.setColorAt(i,colour.setHex(p.color));});mesh.geometry=shared.geometry[shape].clone();mesh.geometry.setAttribute('ordinaryObject',new THREE.InstancedBufferAttribute(new Float32Array(parts.map(p=>p.ordinary)),1));mesh.geometry.setAttribute('surfaceStyle',new THREE.InstancedBufferAttribute(new Float32Array(parts.map(p=>p.style)),1));mesh.geometry.setAttribute('detailLevel',new THREE.InstancedBufferAttribute(new Float32Array(parts.map(p=>p.detail)),1));mesh.userData.ownedGeometry=true;if(shared.visualOnly){mesh.geometry.setAttribute('ownerClass',new THREE.InstancedBufferAttribute(new Float32Array(parts.map(p=>p.ownerClass)),1));mesh.geometry.setAttribute('ownerCell',new THREE.InstancedBufferAttribute(new Float32Array(parts.flatMap(p=>p.owner)),2));mesh.userData.ownedGeometry=true;}mesh.userData.shape=shape;mesh.castShadow=!shared.visualOnly;mesh.receiveShadow=true;mesh.computeBoundingSphere();meshes.push(mesh);}return {meshes,solids,instances:Object.values(sets).reduce((n,p)=>n+p.length,0)};}
export function objectResources(offset){const peak=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(peakTriangles(),3));peak.computeVertexNormals();return {offset,geometry:{peak,rock:new THREE.CylinderGeometry(1,1,1,7,1),box:new THREE.BoxGeometry(1,1,1),round:new THREE.CylinderGeometry(1,1,1,16),sphere:new THREE.SphereGeometry(1,16,10)},material:surfaceMaterial({distanceDetail:true})};}

export function objectParts(r){if(["grass","mushroom","fern","agave"].includes(r.kind))return [];if(r.partsNormalized)return r.parts;const parts=authoredParts(r),shaped=r.landmark?parts:groundProfile(parts,{organic:r.giant||r.theme===3,tiers:r.giant?24:4});return minimumParts(shaped,r);}
