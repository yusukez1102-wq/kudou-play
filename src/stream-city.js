import {wallRunAllowed} from './wall-run-surface.js';
import * as THREE from '../vendor/three.module.js';
import {World,box,T} from './physics.js';
import {CHUNK,MAX_CHUNKS,REBASE_AT,recipe,wantedChunks,REPERTOIRE,repertoireWeights} from './terrain.js';
import {raySolid,footprint} from './island-collision.js';
import {prismGeometry} from './island-mesh.js';

// Mutable spatial index: removed chunks leave neither solids nor cell entries behind.
export class StreamWorld extends World{
  constructor(){super([],Infinity);this.chunks=new Map();this.large=new Set();}
  index(b,remove=false){
    if(remove&&this.large.delete(b))return;
    if(!remove&&(Math.floor(b.maxX/16)-Math.floor(b.minX/16)+1)*(Math.floor(b.maxZ/16)-Math.floor(b.minZ/16)+1)>64){this.large.add(b);return;}
    for(let x=Math.floor(b.minX/16);x<=Math.floor(b.maxX/16);x++)for(let z=Math.floor(b.minZ/16);z<=Math.floor(b.maxZ/16);z++){
    const k=`${x},${z}`;if(remove){const a=this.cells.get(k);if(a){const i=a.indexOf(b);if(i>=0)a.splice(i,1);if(!a.length)this.cells.delete(k);}}
    else{if(!this.cells.has(k))this.cells.set(k,[]);this.cells.get(k).push(b);}
  }}
  near(x,z,r=2){const out=super.near(x,z,r);for(const b of this.large)if(b.minX<=x+r&&b.maxX>=x-r&&b.minZ<=z+r&&b.maxZ>=z-r)out.add(b);return out;}
  add(key,solids){if(this.chunks.has(key))return;this.chunks.set(key,solids);for(const b of solids){this.boxes.push(b);this.index(b);}}
  remove(key){const rows=this.chunks.get(key);if(!rows)return;for(const b of rows)this.index(b,true);const gone=new Set(rows);this.boxes=this.boxes.filter(b=>!gone.has(b));this.chunks.delete(key);}
  overlaps(x,y,z,h=T.height,ignore=null){for(const b of this.near(x,z,1))if(b!==ignore&&y+h>b.minY+.001&&y<b.maxY-.001&&footprint(b,x,z).distance<T.radius-.00001)return true;return false;}
  wall(p,previous=null,forRunning=false){let best=null,score=-Infinity;
    for(const b of this.near(p.x,p.z,T.wallReach+1)){
      if(b.minY>p.y+.25||b.maxY<p.y+1.3||forRunning&&!wallRunAllowed(b,p.x,p.y+p.height/2,p.z))continue;
      const faces=[];
      if(b.points){const c=footprint(b,p.x,p.z);faces.push([c.nx,c.nz,c.distance]);}
      else for(const [nx,nz,d,along,min,max]of [[-1,0,b.minX-p.x,p.z,b.minZ,b.maxZ],[1,0,p.x-b.maxX,p.z,b.minZ,b.maxZ],[0,-1,b.minZ-p.z,p.x,b.minX,b.maxX],[0,1,p.z-b.maxZ,p.x,b.minX,b.maxX]])if(along>=min&&along<=max)faces.push([nx,nz,d]);
      for(const [nx,nz,distance]of faces){if(distance<T.radius-.02||distance>T.wallReach)continue;let tx=nz,tz=-nx;if(tx*p.vx+tz*p.vz<0){tx=-tx;tz=-tz;}let s=(T.wallReach-distance)*2+Math.abs(p.vx*tx+p.vz*tz)*.03;if(previous)s+=(tx*previous.tx+tz*previous.tz)*2+(nx*previous.nx+nz*previous.nz);if(s>score){score=s;best={nx,nz,tx,tz,box:b,distance};}}
    }return best;
  }
  shift(x,z){this.cells.clear();this.large.clear();for(const b of this.boxes){b.minX-=x;b.maxX-=x;b.minZ-=z;b.maxZ-=z;if(b.points)for(const p of b.points){p[0]-=x;p[1]-=z;}this.index(b);}}
  ray(origin,dir,length,pad=0){
    // Swept ray visits spatial cells, instead of scanning every active collider.
    const candidates=new Set(),n=Math.max(1,Math.ceil(length/8));
    for(let j=0;j<=n;j++){const t=j*length/n;for(const b of this.near(origin[0]+dir[0]*t,origin[2]+dir[2]*t,8+pad))candidates.add(b);}
    let best=null;
    for(const b of candidates){const hit=raySolid(b,origin,dir,length,pad);if(hit&&(!best||hit.distance<best.distance))best=hit;}return best;
  }
}

export function buildStreamCity(scene){
  const world=new StreamWorld(),active=new Map(),pool=[],geometry=new THREE.BoxGeometry(1,1,1);
  const material=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.91});
  const glowMaterial=new THREE.MeshStandardMaterial({color:0xffffff,emissive:0x32776b,emissiveIntensity:.4,roughness:.7});
  // Depth priority resolves coplanar causeway/terrain flicker without moving either
  // the rendered world coordinates or their exact shared collision surfaces.
  const terrainMaterial=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.94,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});
  const routeMaterial=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.94,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4});
  const isRoute=r=>r.points&&(r.id.includes('/route-')||r.id.endsWith('/initial-link'));
  const dummy=new THREE.Object3D(),color=new THREE.Color(),origin={x:0,z:0};
  const stats={generated:0,released:0,reused:0,rebases:0,maxActive:0,maxBuildMs:0,lastBuildMs:0,pending:0,totalShiftX:0,totalShiftZ:0};
  let aspect=1.6,disposed=false,checkpointTime=0,pins=[];
  function destroy(group){for(const mesh of group.children){if(mesh.isInstancedMesh)mesh.dispose();else mesh.geometry.dispose();}}
  function acquire(){if(pool.length){stats.reused++;return pool.pop();}const group=new THREE.Group();
    for(const [mat,count]of [[material,512],[glowMaterial,16]]){const mesh=new THREE.InstancedMesh(geometry,mat,count);mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.castShadow=mat===material;mesh.receiveShadow=true;group.add(mesh);}for(const mat of [terrainMaterial,routeMaterial]){const mesh=new THREE.Mesh(new THREE.BufferGeometry(),mat);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);}return group;
  }
  function release(key){const c=active.get(key);if(!c)return;world.remove(key);scene.remove(c.group);active.delete(key);stats.released++;for(const i of [2,3]){c.group.children[i].geometry.dispose();c.group.children[i].geometry=new THREE.BufferGeometry();}if(pool.length<4)pool.push(c.group);else destroy(c.group);}
  function build(cx,cz){const key=`${cx},${cz}`;if(active.has(key))return active.get(key);
    if(active.size>=MAX_CHUNKS)throw new Error('Streaming chunk cap reached');
    const began=performance.now(),data=recipe(cx,cz),group=acquire(),counts=[0,0];group.position.set(cx*CHUNK-origin.x,0,cz*CHUNK-origin.z);group.name='chunk-'+key;
    for(const row of data.rows){if(row.points)continue;const bucket=row.glow?1:0,mesh=group.children[bucket],index=counts[bucket]++;
      if(index>=mesh.instanceMatrix.count)throw new Error('Chunk instance budget exceeded');
      dummy.position.set(row.x,row.y+row.h/2,row.z);dummy.scale.set(row.w,row.h,row.d);dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);mesh.setColorAt(index,color.setHex(row.color));
    }
    for(const [i,rows]of [[2,data.rows.filter(r=>r.points&&!isRoute(r))],[3,data.rows.filter(isRoute)]]){group.children[i].geometry.dispose();group.children[i].geometry=prismGeometry(rows);group.children[i].visible=rows.length>0;}
    for(let i=0;i<2;i++){const mesh=group.children[i];mesh.count=counts[i];mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.computeBoundingBox();mesh.computeBoundingSphere();}
    const solids=data.solids.map(r=>Object.assign(box(r.id,cx*64-origin.x+r.x,r.y,cz*64-origin.z+r.z,r.w,r.h,r.d),{chunkKey:key,role:r.role||r.id,featureKey:r.featureKey,featureChunks:r.featureChunks,...(r.points?{points:r.points.map(p=>[p[0]+cx*64-origin.x,p[1]+cz*64-origin.z])}:{})}));
    const chunk={key,cx,cz,group,solids,weights:data.weights,repertoire:data.repertoire,region:data.region,instances:data.rows.length};world.add(key,solids);scene.add(group);active.set(key,chunk);
    stats.generated++;stats.maxActive=Math.max(stats.maxActive,active.size);stats.lastBuildMs=performance.now()-began;stats.maxBuildMs=Math.max(stats.maxBuildMs,stats.lastBuildMs);return chunk;
  }
  function protectedKeys(p){const keys=new Set();const keep=b=>{if(b?.chunkKey)keys.add(b.chunkKey);if(b?.featureChunks){const a=b.featureChunks;for(let x=a.minX;x<=a.maxX;x++)for(let z=a.minZ;z<=a.maxZ;z++)keys.add(`${x},${z}`);}};
    for(const b of [p.grapple?.box,p.wall?.box])keep(b);
    // Preserve the entire shared landmark while standing on it, including behind the camera.
    for(const b of world.near(p.x,p.z,1))if(Math.abs(b.maxY-p.y)<.08&&footprint(b,p.x,p.z).distance<T.radius)keep(b);
    if(p.mantle)for(const a of [p.mantle.from,p.mantle.to])keys.add(`${Math.floor((a[0]+origin.x)/64)},${Math.floor((a[2]+origin.z)/64)}`);
    keys.add(`${Math.floor((p.spawn.x+origin.x)/64)},${Math.floor((p.spawn.z+origin.z)/64)}`);return keys;
  }
  function rebase(p){if(Math.max(Math.abs(p.x),Math.abs(p.z))<REBASE_AT)return false;
    const dx=Math.trunc(p.x/64)*64,dz=Math.trunc(p.z/64)*64;origin.x+=dx;origin.z+=dz;p.x-=dx;p.z-=dz;p.spawn.x-=dx;p.spawn.z-=dz;
    if(p.grapple){p.grapple.point[0]-=dx;p.grapple.point[2]-=dz;}
    if(p.mantle)for(const a of [p.mantle.from,p.mantle.to]){a[0]-=dx;a[2]-=dz;}
    if(p.aim)for(const name of ['origin','target']){const a=p.aim[name];if(a){a[0]-=dx;a[2]-=dz;}}
    for(const chunk of active.values()){chunk.group.position.x-=dx;chunk.group.position.z-=dz;}
    world.shift(dx,dz);stats.rebases++;stats.totalShiftX=origin.x;stats.totalShiftZ=origin.z;return true;
  }
  function update(p,{budgetMs=1.5,maxBuild=1,full=false,viewYaw=p.yaw}={}){
    if(disposed)return false;const rebased=rebase(p),protectedSet=protectedKeys(p);pins=[...protectedSet];
    const options={offsetX:origin.x,offsetZ:origin.z,aspect,range:T.grappleRange},union=new Map(wantedChunks(p,options).map(c=>[c.key,c]));
    if(viewYaw!==p.yaw)for(const c of wantedChunks({...p,yaw:viewYaw},options))if(!union.has(c.key)||c.priority<union.get(c.key).priority)union.set(c.key,c);
    const wanted=[...union.values()].sort((a,b)=>a.priority-b.priority).slice(0,MAX_CHUNKS-20),desired=new Set(wanted.map(c=>c.key));
    // No invisible history cache. Hysteresis is the safety bubble, with explicit pins.
    for(const key of active.keys())if(!desired.has(key)&&!protectedSet.has(key))release(key);
    const began=performance.now();let built=0;
    for(const c of wanted)if(!active.has(c.key)){
      if(active.size>=MAX_CHUNKS)break;
      // Safety bubble is urgent only at entry; ordinary distant work is sliced.
      if(c.priority>1.5&&!full&&(built>=maxBuild||performance.now()-began>budgetMs))break;
      build(c.cx,c.cz);built++;
    }
    for(const key of protectedSet)if(!active.has(key)&&active.size<MAX_CHUNKS){const [x,z]=key.split(',').map(Number);build(x,z);}
    stats.pending=wanted.filter(c=>!active.has(c.key)).length;return rebased;
  }
  function afterStep(p,dt){
    checkpointTime+=dt;
    // Save a *local safe landing*, so falling never returns to an unloaded old city.
    if(p.grounded&&checkpointTime>.5&&!world.overlaps(p.x,p.y+.03,p.z,T.height)){
      p.spawn={x:p.x,y:p.y+.02,z:p.z,yaw:p.yaw};checkpointTime=0;
    }
  }
  function ensureSafety(p){
    // Physics never advances into a pending ground chunk, including QA jumps.
    const cx=Math.floor((p.x+origin.x)/64),cz=Math.floor((p.z+origin.z)/64);
    if(!active.has(`${cx},${cz}`))update(p);
  }
  function destination(name,p){update(p);if(name==='street')return {...p.spawn};
    const cx=Math.floor((p.x+origin.x)/64),cz=Math.floor((p.z+origin.z)/64),c=build(cx,cz);
    if(name==='roof'){const b=c.solids.filter(b=>b.maxY>1).sort((a,b)=>b.maxY-a.maxY)[0];if(b){const x=(b.minX+b.maxX)/2,z=(b.minZ+b.maxZ)/2;if(footprint(b,x,z).distance<=0&&!world.overlaps(x,b.maxY+.02,z,T.height))return {x,y:b.maxY+.02,z,yaw:0};}}
    return {x:cx*64-origin.x+32,y:.18,z:cz*64-origin.z+32,yaw:0};
  }
  const city={world,get solids(){return world.boxes;},get instances(){return [...active.values()].reduce((s,c)=>s+c.instances,0);},get buildings(){return active.size*4;},update,afterStep,ensureSafety,destination,
    setAspect(value){aspect=value;},
    position(p){return {x:p.x+origin.x,y:p.y,z:p.z+origin.z};},
    area(p){const w=repertoireWeights(p.x+origin.x,p.z+origin.z),order=w.map((v,i)=>({v,i})).sort((a,b)=>b.v-a.v);return REPERTOIRE[order[0].i].name+(order[1].v>.18?' × '+REPERTOIRE[order[1].i].name:'');},
    checkpoint(p){return {x:p.x+Math.sin(p.yaw)*55,y:p.y+1.3,z:p.z+Math.cos(p.yaw)*55,label:'進む先に、新しい街'};},
    snapshot(){return {...stats,active:active.size,cap:MAX_CHUNKS,pool:pool.length,colliders:world.boxes.length,cells:world.cells.size,instances:city.instances,vertices:[...active.values()].reduce((n,c)=>n+[2,3].reduce((s,i)=>s+(c.group.children[i].geometry.attributes.position?.count||0),0),0),origin:{...origin},pins:[...pins],chunks:[...active.values()].map(c=>({key:c.key,weights:c.weights,repertoire:c.repertoire,regionId:c.region.id,seed:c.region.seed}))};},
    dispose(){for(const key of [...active.keys()])release(key);for(const group of pool)destroy(group);pool.length=0;geometry.dispose();material.dispose();glowMaterial.dispose();terrainMaterial.dispose();routeMaterial.dispose();disposed=true;}
  };
  update({x:0,z:0,yaw:0,vx:0,vz:0,spawn:{x:0,z:0}},{full:true});return city;
}
