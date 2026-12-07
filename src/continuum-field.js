import {objectParts} from './biome-objects.js';
import {partEnvelope} from './object-envelope.js';
import {reservedLandmark} from './landmark-sites.js';
// Global logical metres. Rendering and collision share these 1m triangles.
export const CELL=64, SAMPLE=1, SEED=23023;
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
export const lerp=(a,b,t)=>a+(b-a)*t;
export function hash(x,z,seed=SEED){let n=(Math.imul(x,374761393)^Math.imul(z,668265263)^seed)>>>0;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;}
export const THEME_NAMES=['市街地','工業地帯','砂漠','巨大植物の森林'];
export function biomes(x,z){const a=smooth(.5+.65*Math.sin((x-300)/390+.22*Math.sin(z/530))),b=smooth(.5+.65*Math.sin((z-300)/440-x/1250));return [(1-a)*(1-b),a*(1-b),a*b,(1-a)*b];}
export function baseRaw(x,z){const w=biomes(x,z),rolling=14*Math.sin((x-32)/210)+20*Math.sin((z-32)/260)+9*Math.sin((x+z-64)/115)+3*Math.sin((x-z)/57);return rolling*(1-.38*w[0]-.22*w[1])+w[2]*(3.8*Math.sin((x+z*.31)/28)+1.4*Math.sin(z/17))+w[3]*2.2*Math.sin(x/31)*Math.sin(z/38);}
export function mountainAt(x,z){const rx=Math.floor((x+288)/768),rz=Math.floor((z+160)/768),cx=rx*768+96,cz=rz*768+176;
 const dx=(x-cx)/100,dz=(z-cz)/140;if(Math.abs(dx)>=1||Math.abs(dz)>=1)return null;
 const rise=68*Math.cos(dx*Math.PI/2)**2*Math.cos(dz*Math.PI/2)**2,centre=cx+5*Math.sin((z-cz)/32),d=Math.abs(x-centre),ceiling=d<11?10*Math.sqrt(Math.max(0,1-(d/11)**2)):0;
 return {rise,ceiling,cx,cz,id:`vault:${rx},${rz}`};}
export function vertexValues(x,z){const base=baseRaw(x,z),m=mountainAt(x,z);return [base,base+(m?.rise||0),base+(m?.ceiling||0)];}
function raw(x,z,l){const v=vertexValues(x,z);return v[l==='top'?1:l==='bottom'?2:0];}
export function sample(x,z,layer='base'){const ix=Math.floor(x),iz=Math.floor(z),u=x-ix,v=z-iz,a=raw(ix,iz,layer),b=raw(ix+1,iz,layer),c=raw(ix,iz+1,layer),d=raw(ix+1,iz+1,layer);return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);}
export function normal(x,z,layer='base'){const e=.12,dx=(sample(x+e,z,layer)-sample(x-e,z,layer))/(2*e),dz=(sample(x,z+e,layer)-sample(x,z-e,layer))/(2*e),l=Math.hypot(dx,1,dz);return [-dx/l,1/l,-dz/l];}
// The open portal has no phantom upper deck. Its road and collision are the base.
export function ground(x,z){const b=sample(x,z),t=sample(x,z,'top'),lo=sample(x,z,'bottom');return t>lo+.01?t:b;}
const regionSize=480;
function bare(axis,index,t,seed){const phase=hash(index,axis,seed)*Math.PI*2;return index*(axis===0?160:regionSize)+(axis===0?32:250)+27*Math.sin(t/79+phase)+14*Math.sin(t/173-phase);}
// Through routes bend around the *whole* mountain envelope. A broad plateau in
// the bend keeps the road width off the slope, not just its centre line.
export function roadPoint(axis,index,t,seed=SEED){let c=bare(axis,index,t,seed);const centerOther=axis===0?176:96,alongPeriod=Math.round((t-centerOther)/768),along=alongPeriod*768+centerOther,acrossOther=axis===0?96:176,acrossPeriod=Math.round((bare(axis,index,along,seed)-acrossOther)/768),across=acrossPeriod*768+acrossOther,extent=axis===0?100:140,alongExtent=axis===0?140:100;
 const centre=bare(axis,index,along,seed),delta=centre-across;if(Math.abs(delta)<extent+75){const edge=across+Math.sign(delta||1)*(extent+72),fade=1-smooth((Math.abs(t-along)-alongExtent-24)/110);c+=(edge-centre)*fade;}
 return axis===0?[c,t]:[t,c];}
function path(points,id,kind='arterial',halfWidth=6){points.id=id;points.kind=kind;points.halfWidth=halfWidth;points.cave=kind==='tunnel';points.bounds=[Math.min(...points.map(p=>p[0]))-halfWidth,Math.min(...points.map(p=>p[1]))-halfWidth,Math.max(...points.map(p=>p[0]))+halfWidth,Math.max(...points.map(p=>p[1]))+halfWidth];return points;}
function curve(a,b,bend=22){const out=[],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1,n=Math.ceil(l/1.5)+1;for(let i=0;i<=n;i++){const t=i/n,s=Math.sin(t*Math.PI)**2*bend;out.push([a[0]+dx*t-dz/l*s,a[1]+dz*t+dx/l*s]);}return out;}
function safe(points,width){return points.every(p=>{for(const dx of [-width,0,width])for(const dz of [-width,0,width])if(mountainAt(p[0]+dx,p[1]+dz))return false;return true;});}
const networks=new Map(),chunkRoads=new Map();
export function loopFor(x,z,seed=SEED){const rx=Math.floor(x/480),rz=Math.floor(z/480);return {x:rx*480+240,z:rz*480+240,r:57+hash(rx,rz,seed)*12};}
export function loopConnector(c,seed=SEED){const k=Math.floor(c.x/480)*3,a=[c.x-c.r,c.z],b=roadPoint(0,k,c.z,seed);return curve(a,b,14);}
function network(rx,rz,seed){const key=`${rx},${rz},${seed}`;if(networks.has(key))return networks.get(key);const x0=rx*480,z0=rz*480,weights=biomes(x0+240,z0+240),theme=weights.indexOf(Math.max(...weights)),out=[],add=(p,id,kind,width,check=false)=>{if(!check||safe(p,width+3))out.push(path(p,`${key}:${id}`,kind,width));};
 const a=[];for(let z=z0-40;z<=z0+520;z+=1.5)a.push(roadPoint(0,rx*3,z,seed));add(a,'through',theme===3?'trail':theme===2?'track':'arterial',theme===3?2.2:theme===2?3.4:6.5);
 const cross=[];for(let x=x0-90;x<=x0+550;x+=1.5)cross.push(roadPoint(1,rz,x,seed));add(cross,'link',theme===3?'trail':theme===2?'track':'connector',theme===3?1.6:theme===2?3:6);
 if(theme===0){const c=loopFor(x0+240,z0+240,seed),ring=[];for(let i=0;i<=192;i++){const t=i/192*Math.PI*2;ring.push([c.x+c.r*Math.cos(t),c.z+c.r*Math.sin(t)]);}const access=loopConnector(c,seed);if(safe(ring,7.5)&&safe(access,7.5)){add(ring,'neighbourhood-ring','street',4.5);add(access,'ring-connection','street',4.5);}
  for(const sign of [-1,1])for(const j of [0,1,2]){const z=z0+70+j*150,p=roadPoint(0,rx*3,z,seed);add(curve(p,[p[0]+sign*(65+j*14),z+22],sign*12),`residential-${sign}-${j}`,'street',3.8,true);}
 }else if(theme===1){const centre=[x0+245,z0+235],loop=[];for(let i=0;i<=160;i++){const t=i/160*Math.PI*2;loop.push([centre[0]+100*Math.cos(t),centre[1]+60*Math.sin(t)]);}const access=curve(roadPoint(0,rx*3,centre[1],seed),[centre[0]-100,centre[1]],20);if(safe(loop,10)&&safe(access,10)){add(loop,'freight-loop','freight',7);add(access,'freight-access','freight',7);for(const sign of [-1,1])add(curve([centre[0]+sign*70,centre[1]-50],[centre[0]+sign*70,centre[1]-100],0),`loading-${sign}`,'loading',5,true);}
 }else if(theme===2){const a=roadPoint(0,rx*3,z0+330,seed);add(curve(a,[x0+190,z0+380],-30),'oasis-spur','track',2.5,true);}
 if(networks.size>=40)networks.delete(networks.keys().next().value);networks.set(key,out);return out;}
function tunnelPaths(mx,mz,seed){const x=mx*768+96,z=mz*768+176,p=[];for(let zz=z-170;zz<=z+170;zz+=1.5)p.push([x+5*Math.sin((zz-z)/32),zz]);const out=[path(p,`tunnel:${mx},${mz}`,'tunnel',5)];for(const end of [p[0],p.at(-1)]){const k=Math.round((end[0]-32)/480)*3,target=roadPoint(0,k,end[1],seed),link=curve(end,target,0);if(safe(link,6))out.push(path(link,`portal:${mx},${mz}:${end[1]}`,'access',5));}return out;}
export function roadPaths(cx,cz,seed=SEED){const key=`${cx},${cz},${seed}`;if(chunkRoads.has(key))return chunkRoads.get(key);const x0=cx*64,z0=cz*64,out=[],seen=new Set(),take=p=>{const b=p.bounds;if(!seen.has(p.id)&&b[0]<=x0+160&&b[2]>=x0-96&&b[1]<=z0+160&&b[3]>=z0-96){seen.add(p.id);out.push(p);}};
 const rx=Math.floor(x0/480),rz=Math.floor(z0/480);for(let a=rx-1;a<=rx+1;a++)for(let b=rz-1;b<=rz+1;b++)for(const p of network(a,b,seed))take(p);
 const mx=Math.round((x0-96)/768),mz=Math.round((z0-176)/768);for(let a=mx-1;a<=mx+1;a++)for(let b=mz-1;b<=mz+1;b++)if(Math.abs(a*768+96-x0)<650&&Math.abs(b*768+176-z0)<250)for(const p of tunnelPaths(a,b,seed))take(p);
 if(chunkRoads.size>=180)chunkRoads.delete(chunkRoads.keys().next().value);chunkRoads.set(key,out);return out;}
function nearest(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)),px=a[0]+dx*t,pz=a[1]+dz*t;return {distance:Math.hypot(x-px,z-pz),x:px,z:pz,yaw:Math.atan2(dx,dz)};}
export function roadAt(x,z,seed=SEED,includeCave=true){let best={distance:Infinity,clearance:Infinity,halfWidth:0,yaw:0,kind:null};for(const p of roadPaths(Math.floor(x/64),Math.floor(z/64),seed)){if(!includeCave&&p.cave)continue;const b=p.bounds;if(x<b[0]-80||x>b[2]+80||z<b[1]-80||z>b[3]+80)continue;for(let i=0;i<p.length-1;i+=3){const r=nearest(x,z,p[i],p[Math.min(i+3,p.length-1)]),clearance=r.distance-p.halfWidth;if(clearance<best.clearance)best={...r,clearance,halfWidth:p.halfWidth,kind:p.kind,id:p.id};}}return best;}
export const roadDistance=(x,z,seed=SEED,includeCave=true)=>roadAt(x,z,seed,includeCave).distance;
export const clearRoad=(x,z,radius=0,seed=SEED)=>roadAt(x,z,seed).clearance>radius+2.5;
export function colour(x,z,height=ground(x,z)){const w=biomes(x,z),palette=[[.48,.54,.46],[.42,.46,.46],[.76,.59,.34],[.28,.40,.26]],grain=Math.sin(x*1.73+z*.7)*Math.sin(z*2.3-x*.41)*.013;return [0,1,2].map(i=>palette.reduce((s,c,j)=>s+c[i]*w[j],0)+grain+clamp((height-45)/90)*.08);}
// World-level owners reserve the full swept creature envelope. Roads can pass
// below the torso; actual planted feet use deterministic road-clear contacts.
export const HABITAT_CELL=3072, HABITAT_RADIUS=1140; // legacy maximum, actual reservations are species/scale specific
export function habitat(rx,rz,seed=SEED){
 const kind=((rx+2*rz)%5+5)%5,scale=10+10*hash(rx,rz,seed+719);
 // Root orbit <=12S; furthest anatomy includes tail/claw/wing, feet can search
 // 9*25m for road-clear stance. 32m margin covers knee bend and gait variation.
 const anatomy=[34,32,42,46,42][kind],radius=(12+anatomy)*scale+225+32;
 return {id:`walker:${rx},${rz}`,x:rx*HABITAT_CELL+2176,z:rz*HABITAT_CELL+128,rx,rz,kind,radius,scale,seed,reservation:{orbit:12*scale,anatomy:anatomy*scale,footSearch:225,margin:32}};
}
export function inHabitat(x,z,radius=0,seed=SEED){const rx=Math.floor(x/HABITAT_CELL),rz=Math.floor(z/HABITAT_CELL);for(let a=rx-1;a<=rx+1;a++)for(let b=rz-1;b<=rz+1;b++){const h=habitat(a,b,seed);if(Math.hypot(x-h.x,z-h.z)<h.radius+radius)return true;}return false;}
// Global slots have one owner irrespective of chunk boundaries or theme weights.
export const OBJECT_PITCH=20;
const objectCache=new Map();
export function objects(cx,cz,seed=SEED){const key=`${cx},${cz},${seed}`;if(objectCache.has(key))return objectCache.get(key);const out=[],x0=cx*64,z0=cz*64;
 const kinds=[['house','shop','arcade','cafe','workshop','rowhouse'],['factory','warehouse','tank','pipeRack','substation','container'],['mesa','hoodoo','ruin','cairn','cactus'],['sapling','deadwood','branchTree','cedar','rootTower']];
 for(let ix=Math.floor(x0/20)-1;ix<=Math.ceil((x0+64)/20);ix++)for(let iz=Math.floor(z0/20)-1;iz<=Math.ceil((z0+64)/20);iz++){
  const x=ix*20+10+((iz%2+2)%2)*10+(hash(ix,iz,seed)-.5)*3.5,z=iz*20+10+(hash(iz,ix,seed+1)-.5)*3.5;if(Math.floor(x/64)!==cx||Math.floor(z/64)!==cz)continue;
  const w=biomes(x,z),r=hash(ix,iz,seed+2);let theme=0,sum=w[0];while(r>sum&&theme<3)sum+=w[++theme];const list=kinds[theme],kind=list[Math.floor(hash(ix,iz,seed+7)*list.length)],road=roadAt(x,z,seed),row={id:`object:${ix},${iz}`,kind,x,z,y:ground(x,z)-.08,height:7+hash(ix,iz,seed+8)*5,theme,authoredRadius:4.5,independent:true,sizeFactor:.5+.5*hash(ix,iz,seed+733),yaw:theme===0||theme===1?road.yaw:hash(ix,iz,seed+29)*Math.PI*2,variant:r,why:'road-clear globally spaced traversal structure'};
  const parts=objectParts(row),bounds=partEnvelope(parts);
  row.radius=Math.hypot(Math.max(Math.abs(bounds.min[0]),Math.abs(bounds.max[0])),Math.max(Math.abs(bounds.min[2]),Math.abs(bounds.max[2])));row.bounds=bounds;
  if(row.radius>7.5||inHabitat(x,z,row.radius,seed)||reservedLandmark(x,z,row.radius,seed)||road.clearance<=row.radius+2.5||normal(x,z)[1]<.82)continue;
  row.y-=bounds.min[1];out.push(row);
 }
 if(objectCache.size>=600)objectCache.delete(objectCache.keys().next().value);objectCache.set(key,out);return out;}
