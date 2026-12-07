import * as THREE from '../vendor/three.module.js';
import {box,World} from './physics.js';

export const SPAWNS={street:{x:0,y:.02,z:-40,yaw:0},practice:{x:56,y:.02,z:-42,yaw:0},roof:{x:-34,y:16.46,z:34,yaw:Math.PI/2}};
export const checkpoints=[{x:0,y:1.4,z:5,label:'交差点'},{x:-34,y:17.84,z:34,label:'屋上'},{x:-61,y:11.84,z:34,label:'屋上の連鎖'},{x:-70,y:1.4,z:-20,label:'路地'},{x:56,y:1.4,z:-12,label:'練習区画'},{x:0,y:1.4,z:-40,label:'出発点'}];
export function buildCity(scene){
  const solids=[],buckets=new Map(),geo=new THREE.BoxGeometry(1,1,1),dummy=new THREE.Object3D();
  const mats={concrete:new THREE.MeshStandardMaterial({color:0xffffff,roughness:.96}),dark:new THREE.MeshStandardMaterial({color:0x323a3e,roughness:.85}),window:new THREE.MeshStandardMaterial({color:0x617078,roughness:.54,metalness:.18}),light:new THREE.MeshStandardMaterial({color:0xc8cdcb,roughness:.9}),cyan:new THREE.MeshStandardMaterial({color:0x74d8d5,emissive:0x2d7173,emissiveIntensity:.4,roughness:.7})};
  function cube(x,y,z,w,h,d,mat='concrete',color=0xa5aaa7,ry=0){let k=mat;if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push({x,y:y+h/2,z,w,h,d,color,ry});}
  function solid(id,x,y,z,w,h,d,color=0xa5aaa7){solids.push(box(id,x,y,z,w,h,d));cube(x,y,z,w,h,d,'concrete',color);}
  function label(text,x,y,z,w=4,h=1,ry=0,light=false){const c=document.createElement('canvas');c.width=768;c.height=192;let ctx=c.getContext('2d');ctx.fillStyle=light?'#cbd1ce':'#343e43';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle=light?'#303a3e':'#cdd5d3';ctx.font='600 64px "Yu Gothic", sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,384,96);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:tex,roughness:.9}));m.position.set(x,y,z);m.rotation.y=ry;scene.add(m);}
  let seed=83121;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  solid('ground',0,-.3,0,440,.3,440,0x82898a);
  // Continuous broad avenues; sidewalks are physical 16cm steps.
  for(let x of [-106,-68,-30,30,68,106])for(let z of [-106,-68,-30,30,68,106]){
    if(x>40&&x<90&&z<0&&z>-70)continue;
    solid(`pavement-${x}-${z}`,x,0,z,29,.16,29,0xb0b3af);
  }
  function building(id,x,z,w,h,d,color){solid(id,x,.16,z,w,h,d,color);cube(x,.16+h,z,w+.35,.28,d+.35,'light');cube(x,.16+h+.28,z,w-.8,.16,d-.8,'concrete',0x777f80);cube(x,.16+h+.44,z,w*.22,1.05,d*.22,'dark');
    solids.push(box(id+'-roofcap',x,.16+h,z,w+.35,.28,d+.35),box(id+'-roofdeck',x,.16+h+.28,z,w-.8,.16,d-.8),box(id+'-rooftop-unit',x,.16+h+.44,z,w*.22,1.05,d*.22));
    const rows=Math.min(12,Math.floor((h-2)/3));
    for(let f=0;f<rows;f++){
      let y=2.5+f*3;
      for(let i=-w/2+1.6;i<w/2-1;i+=2.5){cube(x+i,y,z+d/2+.04,1.45,1.35,.07,'window');cube(x+i,y,z-d/2-.04,1.45,1.35,.07,'window');}
      for(let i=-d/2+1.6;i<d/2-1;i+=2.5){cube(x+w/2+.04,y,z+i,.07,1.35,1.45,'window');cube(x-w/2-.04,y,z+i,.07,1.35,1.45,'window');}
      if(f%2===0)cube(x,y-.3,z,w+.12,.12,d+.12,'light');
    }
    for(let k of [-1,1])cube(x+k*(w/2-.4),.16,z, .25,h,d+.16,'light');
    if(h<28){cube(x,2.55,z+d/2+.7,w*.82,.16,1.4,'dark');label('渋谷 / '+id.slice(-2),x,3.6,z+d/2+.1,Math.min(6,w*.7),.9);}
  }
  // Distinct low rooftops on the west form reachable wall-jump routes.
  building('roof-01',-28,28,22,15.84,22,0xa8ada9);
  building('roof-02',-61,28,23,9.84,22,0x9ba29f);
  building('roof-03',-28,62,23,20.84,22,0xa7aca9);
  for(let x of [-106,-68,-30,30,68,106])for(let z of [-106,-68,-30,30,68,106]){
    if((x===-30&&(z===30||z===68))||(x===-68&&z===30)||(x>40&&x<90&&z<0&&z>-70)||(x===30&&z===-30))continue;
    const h=9+Math.floor(rnd()*12)*3,w=17+rnd()*7,d=17+rnd()*7,g=.56+rnd()*.17;let col=new THREE.Color(g,g*1.015,g*1.005);
    building(`city-${x}-${z}`,x+(rnd()-.5)*2,z+(rnd()-.5)*2,w,h,d,col.getHex());
  }
  // Close wall on the right of the start: plenty of runway and a clear approach.
  building('wall-01',22,-25,17,12,42,0xa4aaa6);
  label('01  壁走り',13.44,3.5,-31,7,1, -Math.PI/2);
  // Landmark station with canopy and repeating entrance bays, not a survey reconstruction.
  solid('station',-66,.16,-30,30,8.8,23,0x989e9b);
  cube(-66,9,-30,32,.4,25,'light');cube(-66,4,-17.9,27,2.7,.18,'window');
  solid('station-canopy',-66,3.4,-14.8,31,.32,5,0xb7bbb6);
  for(let x=-79;x<-50;x+=7)solid(`station-column${x}`,x,.16,-13.5,.4,3.24,.4,0x9ba2a0);
  label('SHIBUYA  /  渋谷',-66,7.3,-18.4,20,1.65);
  // Surface markings and crossing stripes, all code-made and desaturated.
  for(let z=-200;z<210;z+=9){cube(0,.008,z,.15,.008,3.2,'light');for(let x of [-49,49])cube(x,.008,z,.12,.008,3,'light');}
  for(let x=-200;x<210;x+=9)cube(x,.01,0,3.2,.008,.12,'light');
  for(let s of [-1,1])for(let k=-7;k<=7;k++){cube(k*1.1,.013, s*12,.6,.012,8,'light');cube(s*12,.014,k*1.1,8,.012,.6,'light');}
  for(let x of [-12,12])for(let z of [-12,12]){cube(x,0,z,.17,4.8,.17,'dark');cube(x,4.6,z+1.2,.2,.17,2.4,'dark');cube(x,4.35,z+2.2,.35,.55,.3,'dark');cube(x,4.45,z+2.38,.16,.15,.02,'cyan');}
  // Practice lane: 60cm step, upper steps, wall approach and a low tunnel.
  solid('step-060',56,0,-25,5,.6,4,0xb5bbb6);
  solid('step-120',56,0,-21,5,1.2,4,0xadb4af);
  solid('step-180',56,0,-17,5,1.8,4,0xa1aaa5);
  solid('practice-wall',65,0,2,2,8,48,0x9aa39f);
  solid('slide-beam',50,1.1,22,10,.55,1.8,0xabb3af);
  for(let x of [45,55])solid(`beam-leg${x}`,x,0,22,.3,1.1,.3,0x9da7a1);
  label('段差  →  ジャンプ',56,1.1,-27.02,5,.65);
  label('02  壁走り / SPACE 壁蹴り',63.98,3,0,12,1.1,-Math.PI/2);
  label('SHIFT  滑走',50,2.5,21.06,8,1);
  for(let z=-40;z<25;z+=5)cube(56,.02,z,.12,.014,1.1,'cyan');
  // Small set dressing; no invisible decorative collision traps.
  for(let x of [-11,11])for(let z of [-60,-7,40,82]){cube(x,0,z,.12,5.4,.12,'dark');cube(x,5.4,z,.75,.12,.5,'light');cube(x,5.3,z,.5,.04,.35,'cyan');}
  for(let z of [-82,52]){solid(`bench${z}`,-13,.16,z,.7,.45,3,0x7d8582);cube(-13,.8,z,.12,.6,3,'dark');}
  for(let x=-175;x<=175;x+=35)for(let z of [-175,175])building(`horizon${x}${z}`,x,z,20,25+rnd()*50,19,0x8f9998);
  for(const [name,rows] of buckets){const m=new THREE.InstancedMesh(geo,mats[name],rows.length);m.name=`city-${name}`;m.castShadow=name==='concrete'||name==='dark';m.receiveShadow=true;for(let i=0;i<rows.length;i++){let b=rows[i];dummy.position.set(b.x,b.y,b.z);dummy.rotation.set(0,b.ry,0);dummy.scale.set(b.w,b.h,b.d);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);if(name==='concrete')m.setColorAt(i,new THREE.Color(b.color));}m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();scene.add(m);}
  const world=new World(solids,220);
  return {world,solids,buildings:solids.filter(b=>b.id.startsWith('city')||b.id.startsWith('roof')||b.id.startsWith('horizon')).length,instances:[...buckets.values()].reduce((a,b)=>a+b.length,0),label};
}
