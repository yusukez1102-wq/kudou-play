// Pure, bounded chunk recipes. Logical coordinates survive floating-origin shifts.
import {islandRecipe,repertoireWeights,REPERTOIRE} from './island-recipes.js';
export const CHUNK=64, VIEW_DISTANCE=166, MAX_CHUNKS=80, REBASE_AT=2048;
export const BIOMES=['市街地','工業地帯','緑の廃墟','高架 / 屋上群'];
const smooth=t=>t*t*(3-2*t),mix=(a,b,t)=>a+(b-a)*t;
export function biomeWeights(x,z){
  // A continuous oblique field: wide mixed bands, no map switch at chunk edges.
  const phase=(x*.84+z*.54)/300+Math.sin(z/380)*.22;
  const cell=Math.floor(phase),t=smooth(phase-cell),a=((cell%4)+4)%4,w=[0,0,0,0];
  w[a]=1-t;w[(a+1)%4]=t;return w;
}
export function blendColor(colors,w){let out=0;for(const shift of [16,8,0])out|=Math.round(colors.reduce((s,c,i)=>s+((c>>shift)&255)*w[i],0))<<shift;return out;}
export function legacyRecipe(cx,cz){
  let seed=(Math.imul(cx,73856093)^Math.imul(cz,19349663)^0x3b12fa)>>>0;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const rows=[],solids=[],originX=cx*CHUNK,originZ=cz*CHUNK;
  const put=(id,x,y,z,w,h,d,color,collision=false,glow=false)=>{const r={id,x,y,z,w,h,d,color,glow};rows.push(r);if(collision)solids.push(r);return r;};
  const solid=(id,x,y,z,w,h,d,color)=>put(id,x,y,z,w,h,d,color,true);
  const weights=biomeWeights(originX+32,originZ+32),ground=blendColor([0x68777c,0x777970,0x65776b,0x687c85],weights);
  solid('ground',32,-.4,32,64,.4,64,ground);
  // Every edge and the cross through the centre remain open in every biome.
  for(let i=8;i<64;i+=12){put('road',32,.012,i,.16,.012,4,0xb2b8ac);put('road',i,.013,32,4,.012,.16,0xb2b8ac);}
  for(const [index,[x,z]]of [[16,16],[48,16],[16,48],[48,48]].entries()){
    const w=biomeWeights(originX+x,originZ+z),r=random();
    const color=blendColor([0xa1afb0,0x9d9480,0x7c8c7c,0x9aaeb9],w);
    const h=mix(10,16,r)*w[0]+mix(6,10,r)*w[1]+mix(7,13,r)*w[2]+mix(17,27,r)*w[3];
    const width=20+3*w[1]-2*w[2],depth=20+2*w[1]-2*w[2];
    solid('pavement',x,0,z,27,.16,27,0x9aaba8);
    solid('building-'+index,x,.16,z,width,h,depth,color);
    solid('roof-'+index,x,h+.16,z,width+.4,.24,depth+.4,0xbbc6be);
    // One climbing route per block plus low launch ledges in all four quadrants.
    solid('ledge-'+index,x,0,z-depth/2-1.5,6,1.1,2.4,0xa6b5a8);
    put('fascia',x,h-.5,z+depth/2+.04,width,.26,.1,0x4e666d);
    const floors=Math.min(7,Math.floor(h/3));
    for(let floor=0;floor<floors;floor++)for(let k=-6;k<=6;k+=6){
      const y=2+floor*3;
      put('window',x+k,y,z+depth/2+.035,1.8,1.3,.08,blendColor([0x4e6875,0x647a7a,0x536b59,0x577a90],w));
      put('window',x+k,y,z-depth/2-.035,1.8,1.3,.08,0x576e78);
      put('window',x-width/2-.035,y,z+k,.08,1.3,1.8,0x576e78);
      put('window',x+width/2+.035,y,z+k,.08,1.3,1.8,0x576e78);
    }
    // Industrial rails, roof vents and yellow edged gantries emerge gradually.
    if(w[1]>.08){
      for(const dx of [-6,0,6])solid('duct',x+dx,h+.4,z,1.8,.5+w[1]*1.4,5,0x697477);
      solid('gantry',x,3+w[1]*2,z-depth/2-1,width,.3,1.5,blendColor([color,0xc1a15d,color,color],w));
      for(const dx of [-width/2+.4,width/2-.4])solid('column',x+dx,0,z-depth/2-1,.45,3+w[1]*2,.45,0x68777a);
    }
    if(w[2]>.06){
      for(const offset of [-5,5])for(const side of [-1,1]){
        const length=(3+random()*h*.75)*w[2],bottom=h+.4-length;
        put('vine',x+offset,bottom,z+side*(depth/2+.15),.8,length,.23,0x365d42);
        put('leaves',x+offset,bottom,z+side*(depth/2+.19),1.5,.7+w[2]*.5,.25,0x567b4d);
        put('vine',x+side*(width/2+.15),bottom,z+offset,.23,length,.8,0x365d42);
        put('leaves',x+side*(width/2+.19),bottom,z+offset,.25,.7+w[2]*.5,1.5,0x567b4d);
      }
      for(let v=0;v<Math.ceil(w[2]*6);v++)put('roof-green',x-7+random()*14,h+.4,z-7+random()*14,2,1+w[2],2,0x64815a);
      solid('ruin-wall',x+width/2+1,0,z,1,2+w[2]*4,9,0x788675);
    }
    if(w[3]>.06){
      solid('balcony',x,h*.55,z+depth/2+1,width+2,.4,3,0x94abb2);
      for(const dx of [-7,7])put('vertical',x+dx,0,z+depth/2+.1,.35,h,.2,0x526e7a);
    }
  }
  // A physically continuous stair route to a 9m deck, then rooftop jump links.
  // All rises <=1.1m (mantle range), full 5m wide landings and no sealed rooms.
  const accessHeight=9+weights[3]*3,steps=Math.ceil(accessHeight/1.05);
  for(let i=0;i<steps;i++)solid('access-'+i,3.5,0,7+i*1.65,5,(i+1)*accessHeight/steps,1.66,0x9aaea6);
  solid('access-deck',10,accessHeight,25,18,.35,5,0x9dafa9);
  const elevated=weights[3];
  if(elevated>.07){
    // Bridge leaves the street below open; same logical field on both sides.
    const deck=10+elevated*3;
    solid('skywalk',32,deck,48,12,.45,5,0x9db6bc);
    for(const x of [28,36])solid('pier',x,0,48,.65,deck,.65,0x758b94);
  }
  // Cyan route markers are small repeatable meshes, without per-chunk textures.
  for(const z of [3,61]){put('post',30,0,z,.18,4,.18,0x405d66);put('beacon',30,3.7,z,.7,.2,.35,0x79e4cc,false,true);}
  return {cx,cz,key:`${cx},${cz}`,weights,rows,solids};
}

export function recipe(cx,cz,options={}){
  const island=islandRecipe(cx,cz,options),cityWeight=island.region.w[0];
  if(cityWeight>.55){
    // Retain the short rectangular urban system as a real, playable part of the journey.
    // Its outskirts share the organic foundation and landmark/vegetation mixture.
    const old=legacyRecipe(cx,cz),base=[...island.rows];
    // Every existing building has its own visible island plinth, instead of a flat square sea.
    for(const r of old.rows)if(r.id!=='ground'&&r.id!=='road')base.push(r);
    const solids=[...island.solids.filter(r=>base.includes(r)),...old.solids.filter(r=>r.id!=='ground')];
    // Urban quadrants remain supported even near the coast.
    for(const [i,[x,z]]of [[16,16],[48,16],[16,48],[48,48]].entries()){
      const r={id:'urban-island-'+i,x,z,y:-7,h:7,w:28,d:28,color:0x718b83};base.push(r);solids.push(r);
    }
    return {...old,rows:base,solids,region:island.region,repertoire:island.region.w};
  }
  return {...island,weights:biomeWeights(cx*64+32,cz*64+32),repertoire:island.region.w};
}
export {repertoireWeights,REPERTOIRE};

export function wantedChunks(p,{offsetX=0,offsetZ=0,aspect=1.6,range=130}={}){
  const gx=p.x+offsetX,gz=p.z+offsetZ,cx=Math.floor(gx/64),cz=Math.floor(gz/64),out=new Map();
  const add=(x,z,priority)=>{const key=`${x},${z}`;if(!out.has(key)||priority<out.get(key).priority)out.set(key,{cx:x,cz:z,key,priority});};
  // Safety bubble covers a snap turn, the ground and the maximum single frame.
  for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++)add(cx+x,cz+z,Math.hypot(x,z));
  const fx=Math.sin(p.yaw),fz=Math.cos(p.yaw),distance=Math.max(VIEW_DISTANCE,range+24),fov=Math.min(Math.PI*.49,Math.atan(Math.tan(82*Math.PI/360)*aspect)+.28);
  const extent=Math.ceil(distance/64)+1;
  for(let x=-extent;x<=extent;x++)for(let z=-extent;z<=extent;z++){
    const dx=(cx+x+.5)*64-gx,dz=(cz+z+.5)*64-gz,d=Math.hypot(dx,dz);
    if(d>distance+46)continue;
    const dot=(dx*fx+dz*fz)/(d||1),margin=Math.asin(Math.min(1,46/(d||1)));
    if(dot>=Math.cos(fov+margin))add(cx+x,cz+z,3+d/64);
  }
  // Two seconds of maximum-speed movement lead the camera when travelling sideways.
  const speed=Math.hypot(p.vx||0,p.vz||0);
  if(speed>1)for(let t=.25;t<=2.25;t+=.25){const x=Math.floor((gx+p.vx*t)/64),z=Math.floor((gz+p.vz*t)/64);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)add(x+a,z+b,2+t);}
  return [...out.values()].sort((a,b)=>a.priority-b.priority).slice(0,MAX_CHUNKS-20);
}
