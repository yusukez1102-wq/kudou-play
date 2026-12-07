import {ground,sample,hash,roadAt} from './continuum-field.js';
import {basisAlong,IDENTITY} from './solid-shapes.js';
export const SPECIES=[
 {name:'甲殻歩獣 / ATLAS',body:[15,8,20],hip:10,legs:[[-12,-12],[12,-12],[-12,13],[12,13]],skin:0x758c83,light:0xb4b995},
 {name:'長頸歩獣 / TALLNECK',body:[8,6,13],hip:24,legs:[[-6,-9],[6,-9],[-6,9],[6,9]],skin:0x9b8d70,light:0xd3c6a4},
 {name:'八脚歩獣 / STRIDER',body:[12,4.8,14],hip:12,legs:[[-22,-14],[22,-14],[-25,-5],[25,-5],[-25,6],[25,6],[-22,15],[22,15]],skin:0x557f85,light:0xa7c3a9},
 {name:'二足尾獣 / RUNNER',body:[7.5,9,11],hip:23,legs:[[-7,-1],[7,-1]],skin:0x856b62,light:0xc3aa88},
 {name:'翼膜歩獣 / SAILBACK',body:[9,6,16],hip:15,legs:[[-9,-10],[9,-10],[-9,11],[9,11]],skin:0x6e818b,light:0xb5c3bb}
];
export const CREATURE_SCALE=20;
export const creatureSize=h=>.5+.5*hash(h.rx,h.rz,(h.seed??23023)+719);
export const creatureScale=h=>CREATURE_SCALE*creatureSize(h);
export const CREATURE_PERIOD=3.8*Math.sqrt(CREATURE_SCALE);
const footCache=new Map();
export function creatureRoot(h,time,scale=creatureScale(h)){const a=time*.085/Math.sqrt(scale)+hash(h.rx,h.rz)*6.28;return {x:h.x+Math.sin(a)*12*scale,z:h.z+Math.cos(a)*10*scale,yaw:Math.atan2(Math.cos(a)*12,-Math.sin(a)*10)};}
function rootPoint(r,p,y){const c=Math.cos(r.yaw),s=Math.sin(r.yaw);return [r.x+c*p[0]+s*p[2],y+p[1],r.z-s*p[0]+c*p[2]];}
export function creaturePose(h,time,{scale=creatureScale(h),terrain=ground,avoidRoads=true}={}){const S=scale,slow=Math.sqrt(S),clock=time/slow,rp=(r,p,y)=>rootPoint(r,p.map(v=>v*S),y);const spec=SPECIES[h.kind],root=creatureRoot(h,time,S),y=terrain(root.x,root.z)+spec.hip*S+Math.sin(clock*1.65)*.14*S,parts=[],feet=[],rotation=[Math.cos(root.yaw),0,-Math.sin(root.yaw),0,1,0,Math.sin(root.yaw),0,Math.cos(root.yaw)];
 const ell=(name,c,radii,color=spec.skin,solid=true,basis=IDENTITY)=>{const center=rp(root,c,y),rot=v=>[rotation[0]*v[0]+rotation[6]*v[2],v[1],rotation[2]*v[0]+rotation[8]*v[2]];parts.push({id:`${h.id}:${name}`,name,center,radii:radii.map(v=>v*S),color,solid,basis:[...rot(basis.slice(0,3)),...rot(basis.slice(3,6)),...rot(basis.slice(6,9))]});};
 const link=(name,a,b,r,color=spec.skin,solid=true)=>ell(name,a.map((v,i)=>(v+b[i])/2),[r,Math.hypot(...a.map((v,i)=>v-b[i]))/2+r*.4,r],color,solid,basisAlong(a,b));
 ell('body',[0,0,0],spec.body);
 if(h.kind===0){ell('shell',[0,3,-1],[16.5,9,20.5],spec.light);for(let i=0;i<5;i++)ell(`shell-ridge-${i}`,[0,10-i*.3,-14+i*7],[7,1.6,3.2],0x718578);for(const side of [-1,1])for(let i=0;i<4;i++)ell(`shell-plate-${side}-${i}`,[side*9,7,-12+i*8],[4.7,2.2,3.8],i%2?0x869887:0x9ba68b);ell('head',[0,-1,23],[6,4.5,7]);for(const s of [-1,1])ell(`cheek-${s}`,[s*5,-2,24],[2.7,2,6],spec.light);link('tail',[0,-2,-18],[0,-4,-28],2.6);}
 if(h.kind===1){let a=[0,1,9];for(let i=0;i<3;i++){const b=[Math.sin(clock*.5+i)*.5,9+i*8,12+i*2];link(`neck-${i}`,a,b,3.5-i*.35);a=b;}for(let i=0;i<6;i++)ell(`neck-scale-${i}`,[0,6+i*3.6,11+i*.95],[3,.6,3.1],spec.light);ell('head',[a[0],a[1]+1,a[2]+4],[4.3,3.4,6],spec.light);for(const s of [-1,1])link(`horn-${s}`,[s*2.5,a[1]+3,a[2]+3],[s*3.5,a[1]+9,a[2]+2],.7,spec.light);link('tail',[0,0,-12],[Math.sin(clock)*2,-5,-25],1.7);}
 if(h.kind===2){ell('carapace',[0,2,0],[13,5,15],spec.light);for(const side of [-1,1])for(let i=0;i<4;i++)ell(`carapace-ridge-${side}-${i}`,[side*8,4.6,-10+i*6],[3,.8,2],0x6c9da0);ell('face',[0,-1,15],[8,3,5]);for(const s of [-1,1]){link(`claw-arm-${s}`,[s*8,-1,10],[s*17,-3,21],1.8);ell(`claw-${s}`,[s*18,-3,25],[4,2,6]);link(`claw-tip-${s}`,[s*20,-3,26],[s*18,-3,33],1.3,spec.light);}}
 if(h.kind===3){ell('chest',[0,6,5],[6,9,7],spec.light);link('neck',[0,10,9],[0,14,15],3);ell('head',[0,15,18],[4.5,3.5,7]);for(const s of [-1,1]){link(`arm-${s}`,[s*5,6,8],[s*7,0,13],1.8);link(`finger-${s}`,[s*7,0,13],[s*7,-2,17],1);}
  for(let i=0;i<5;i++)ell(`dorsal-${i}`,[0,9-i*.8,-7+i*4],[.7,2.5,1.4],0x635a51);let a=[0,0,-8];for(let i=0;i<4;i++){const b=[Math.sin(clock*.6-i*.4)*(i+1)*.4,-i*1.6,-17-i*6];link(`tail-${i}`,a,b,4-i*.8);a=b;}}
 if(h.kind===4){ell('chest',[0,2,10],[8,7,10],spec.light);link('neck',[0,4,16],[0,8,23],3.2);ell('head',[0,8,27],[4.2,3.2,6]);for(const s of [-1,1]){link(`horn-${s}`,[s*2.5,10,25],[s*5,16,21],.9,spec.light);const tip=[s*27,8+Math.sin(clock*.7)*1.4,-4];link(`wing-spar-${s}`,[s*6,4,5],tip,1.2);ell(`membrane-${s}`,[s*16,5,-4],[14,1.2,13],0x7e9697,true);for(let i=0;i<4;i++)link(`wing-rib-${s}-${i}`,[s*7,6,6-i*2],[s*(27-i*3),6,-6-i*4],.24,spec.light,false);link(`wing-finger-${s}`,[s*24,7,-4],[s*14,3,-19],.7,spec.light);}link('tail',[0,0,-13],[Math.sin(clock*.5)*4,-2,-33],2.8);}
 // Species-specific flank armour and tendon folds follow the body basis and scale once.
 for(const side of [-1,1])for(let i=0;i<7;i++){
  const z=(-.75+i*.25)*spec.body[2],x=side*spec.body[0]*Math.sqrt(Math.max(.1,1-(z/spec.body[2])**2));
  ell(`flank-${side}-${i}`,[x*.94,-.7,z],[.6,spec.body[1]*.45,1.1],i%2?spec.light:spec.skin,true);
 }
 for(let i=0;i<6;i++)ell(`ventral-${i}`,[0,-spec.body[1]*.88,-spec.body[2]*.6+i*spec.body[2]*.23],[spec.body[0]*.65,.6,1.4],spec.light,true);
 // Two-bone stance/swing legs. Stance contacts remain fixed in global space;
 // spawning the same creature in another chunk recomputes the identical gait.
 const period=3.8*slow;for(let i=0;i<spec.legs.length;i++){const phase=time/period+(i%2)*.5+Math.floor(i/2)*.24,cycle=Math.floor(phase),f=phase-cycle,offset=(i%2)*.5+Math.floor(i/2)*.24,footAt=c=>{const key=`${h.id}:${h.seed}:${h.kind}:${h.x}:${h.z}:${S}:${c}:${i}:${avoidRoads}`;if(footCache.has(key))return [...footCache.get(key)];const r=creatureRoot(h,(c+.32-offset)*period,S),f=rp(r,[spec.legs[i][0],0,spec.legs[i][1]],0);if(avoidRoads&&S>1){let best=null;for(let ring=0;ring<=9&&!best;ring++){const count=ring?ring*8:1;for(let j=0;j<count;j++){const a=j/count*Math.PI*2,x=f[0]+Math.cos(a)*ring*25,z=f[2]+Math.sin(a)*ring*25;if(roadAt(x,z,h.seed).clearance>4.8*S+12){best=[x,0,z];break;}}}if(best){f[0]=best[0];f[2]=best[2];}}if(footCache.size>512)footCache.delete(footCache.keys().next().value);footCache.set(key,[...f]);return f;};let foot=footAt(cycle),swing=0;if(f>.65){const u=(f-.65)/.35,t=u*u*(3-2*u),to=footAt(cycle+1);foot=foot.map((v,k)=>v+(to[k]-v)*t);swing=Math.sin(u*Math.PI)*(h.kind===1?3.8:2.5);}const floor=terrain(foot[0],foot[2]);foot[1]=floor+1.1*S+swing*S;feet.push({point:foot,stance:f<=.65,ground:floor,phase:f});
  const l=spec.legs[i],hip=rp(root,[l[0]*(h.kind===2?.36:.65),-2,l[1]*.60],y),d=foot.map((v,k)=>v-hip[k]),dist=Math.hypot(...d),dir=d.map(v=>v/dist),L=Math.max(spec.hip*S*.64,dist*.58),half=dist/2,bend=Math.sqrt(Math.max(0,L*L-half*half)),preferred=rootPoint({...root,x:0,z:0},[Math.sign(l[0]),0,h.kind===3?1:.3],0),dot=preferred.reduce((v,x,k)=>v+x*dir[k],0),perp=preferred.map((v,k)=>v-dot*dir[k]),pn=Math.hypot(...perp)||1,knee=hip.map((v,k)=>v+d[k]*.5+perp[k]/pn*bend);
  const worldBone=(name,a,b,r)=>parts.push({id:`${h.id}:${name}`,name,center:a.map((v,k)=>(v+b[k])/2),radii:[r,Math.hypot(...a.map((v,k)=>v-b[k]))/2+.25*S,r],basis:basisAlong(a,b),color:spec.skin,solid:true});const rad=h.kind===0?2.5:h.kind===2?1.35:h.kind===3?2.5:1.8;worldBone(`thigh-${i}`,hip,knee,rad*S);worldBone(`shin-${i}`,knee,foot,rad*.75*S);parts.push({id:`${h.id}:foot-${i}`,name:`foot-${i}`,center:foot,radii:[h.kind===2?2:2.5,1.1,3.3].map(v=>v*S),basis:rotation,color:spec.light,solid:true});}
 // Eyes are attached to the actual moving head, never independent world markers.
 const head=parts.find(p=>p.name==='head'||p.name==='face');if(head)for(const sign of [-1,1]){const rr=[...head.center];rr[0]+=Math.cos(root.yaw)*sign*head.radii[0]*.85;rr[2]-=Math.sin(root.yaw)*sign*head.radii[0]*.85;rr[1]+=.5*S;parts.push({id:`${h.id}:eye-${sign}`,name:`eye-${sign}`,center:rr,radii:[.7,.7,.7].map(v=>v*S),basis:IDENTITY,color:0xe6d999,solid:false});}
 return {id:h.id,kind:h.kind,name:spec.name,root:{...root,y},scale:S,period,parts,feet};}
