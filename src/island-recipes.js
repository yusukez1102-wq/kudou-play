import {clipPolygons,polygonArea} from './island-collision.js';
export const REGION=192;
export const REPERTOIRE=Object.freeze([
  ['city','街区 / 屋上群','四角い短い足場と壁走り'],
  ['plateau','大陸台地','幅広い連続地形と段丘'],
  ['forest','針葉樹の森','密度の異なる林と抜け道'],
  ['greatTree','世界樹の森','高さ52mの巨木と枝の経路'],
  ['leviathan','眠る巨獣','巨大な甲羅・頭・四肢の上を渡る'],
  ['crescent','三日月の入り江','内湾を抱く湾曲した輪郭'],
  ['fork','三叉の峡谷','3本の岩の岬と分岐'],
  ['basalt','玄武岩の柱廊','高低の六角岩柱と壁面'],
  ['arch','石の大アーチ','頭上の橋と開いたトンネル'],
  ['terraces','段々庭園','登れる細かい段差と高台'],
  ['mushrooms','胞子の森','大きな傘と幹を渡る'],
  ['crystals','水晶の稜線','鋭い結晶の岩峰と鞍部'],
  ['dunes','砂の遺跡','広い砂丘と崩れた柱列'],
  ['ice','氷の尖塔','細い氷峰と氷橋'],
  ['reef','環礁の群島','環状に散らばる小島とラグーン'],
  ['aqueduct','空中水道','長い高架・桟橋・水路'],
  ['roots','根の迷宮','地表を走る太い根と枝分かれ'],
  ['windMesa','風車のメサ','独立台地と固定した大風車'],
  ['ribs','化石の背骨','巨大な肋骨と背骨の階段'],
  ['hanging','天空の庭','高さの違う浮き庭と垂れた植生']
].map(([id,name,experience])=>Object.freeze({id,name,experience})));
const smooth=t=>t*t*(3-2*t),mix=(a,b,t)=>a+(b-a)*t;
export const hash=(a,b,s=0)=>{let v=(Math.imul(a,73856093)^Math.imul(b,19349663)^Math.imul(s+17,83492791))>>>0;v^=v>>>13;return Math.imul(v,1274126177)>>>0;};
export function repertoireWeights(x,z){
  const phase=(x*.76+z*.65)/260+Math.sin(z/570)*.18-.5,cell=Math.floor(phase),t=smooth(phase-cell),i=((cell%REPERTOIRE.length)+REPERTOIRE.length)%REPERTOIRE.length,w=Array(REPERTOIRE.length).fill(0);
  w[i]=1-t;w[(i+1)%w.length]=t;return w;
}
export function regionDescriptor(rx,rz,forced=null){
  const seed=hash(rx,rz),j=(s)=>hash(rx,rz,s)/4294967296,w=forced===null?repertoireWeights(rx*REGION+96,rz*REGION+96):REPERTOIRE.map((_,i)=>i===forced?1:0),order=w.map((weight,i)=>({i,weight})).sort((a,b)=>b.weight-a.weight);
  return {id:`island:${rx},${rz}`,rx,rz,seed,x:rx*REGION+96+(j(1)-.5)*14,z:rz*REGION+96+(j(2)-.5)*14,rxSize:70+j(3)*31,rzSize:61+j(4)*34,rotation:j(5)*6.28,w,types:order.filter(a=>a.weight>.035)};
}
function oval(x,z,rx,rz,rotation=0,n=18,wave=0,seed=0){return Array.from({length:n},(_,i)=>{const a=i/n*Math.PI*2,r=1+wave*Math.sin(a*3+seed)+wave*.4*Math.sin(a*5-seed),u=Math.cos(a)*rx*r,v=Math.sin(a)*rz*r;return [x+u*Math.cos(rotation)-v*Math.sin(rotation),z+u*Math.sin(rotation)+v*Math.cos(rotation)];});}
function rect(x,z,w,d,a=0){return [[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([u,v])=>[x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a)]);}
const colors=[0x8d9f9e,0x749274,0x467e65,0x45856a,0x879d87,0xb5a383,0x9b8974,0x77868b,0x929c8e,0x8eaf80,0x789682,0x8eb6b6,0xc5b18b,0xa6c7cf,0x8cbaa7,0x97aba4,0x8d9c70,0xb5a48a,0xb6ad91,0x81a995];
function colorMix(w){return [16,8,0].reduce((s,shift)=>s|(Math.round(w.reduce((a,v,i)=>a+((colors[i]>>shift)&255)*v,0))<<shift),0);}

// A region owns its shapes, while each chunk owns only its clipped visual/collider fragment.
// There is no global feature cache and no regeneration based on player position or current biome.
export function islandRecipe(cx,cz,{forced=null}={}){
  const ox=cx*64,oz=cz*64,rx=Math.floor(cx/3),rz=Math.floor(cz/3),region=regionDescriptor(rx,rz,forced),rows=[],solids=[];
  function poly(id,points,y,h,color,collision=true,extra={}){
    const parts=clipPolygons(points,ox,oz,ox+64,oz+64);
    for(const [part,p]of parts.entries()){if(p.length<3||polygonArea(p)<.003)continue;
    const local=p.map(v=>[v[0]-ox,v[1]-oz]),xs=local.map(v=>v[0]),zs=local.map(v=>v[1]),minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs);
    const role=`${region.id}/${id}`,r={id:role+(parts.length>1?`/part-${part}`:''),role,featureKey:region.id,featureChunks:{minX:rx*3,maxX:rx*3+2,minZ:rz*3,maxZ:rz*3+2},points:local,x:(minX+maxX)/2,z:(minZ+maxZ)/2,y,h,w:maxX-minX,d:maxZ-minZ,color,...extra};rows.push(r);if(collision)solids.push(r);}
  }
  const disc=(id,x,z,r,y,h,c,ratio=1,n=14)=>poly(id,oval(x,z,r,r*ratio,0,n),y,h,c);
  const bar=(id,x,z,w,d,y,h,c,a=0)=>poly(id,rect(x,z,w,d,a),y,h,c);
  const {x,z,rxSize,rzSize,rotation,w}=region,primary=region.types[0].i;
  const jitter=s=>hash(rx,rz,s)/4294967296;
  // A through-route along the western third stays clear at body height; large
  // landmarks occupy the centre. This preserves long uninterrupted runs as well as detours.
  const avoidThroughRoute=(px,radius)=>{const lane=rx*REGION+32,dx=px-lane;return Math.abs(dx)<radius+4?lane+(dx<0?-1:1)*(radius+5):px;};
  // Morph radius, relief and contour using the same broad continuous field as vegetation.
  const broad=w[1]*.3+w[9]*.15+w[12]*.1,branch=w[6]*.34+w[16]*.16,lagoon=w[5]+w[14]*.65;
  let hull=oval(x,z,Math.min(91,rxSize*(1+broad)),Math.min(88,rzSize*(1+broad)),rotation,28,.055+branch,region.seed%31);
  if(lagoon>.15){const angle=rotation,outer=[],inner=[],start=.45*lagoon,end=2*Math.PI-.45*lagoon;
    for(let i=0;i<=22;i++){const a=start+(end-start)*i/22;outer.push([x+Math.cos(a+angle)*rxSize,z+Math.sin(a+angle)*rzSize]);}
    for(let i=22;i>=0;i--){const a=start+(end-start)*i/22;inner.push([x+Math.cos(a+angle)*rxSize*(.24+.42*lagoon),z+Math.sin(a+angle)*rzSize*(.24+.42*lagoon)]);}hull=[...outer,...inner];}
  const top=colorMix(w),depth=8+jitter(8)*15;
  poly('bedrock',hull,-depth,depth,top);
  poly('lower-rock',hull.map(p=>[x+(p[0]-x)*.77,z+(p[1]-z)*.77]),-depth-7,7,0x5a7475);
  // The fixed 6m causeways are continuous across seams and have real visible collision.
  // They connect terrain at y=0 without filling the bays or all negative space.
  bar('route-ns',ox+32,oz+32,6,64,-1,1,0x9caba3);
  bar('route-ew',ox+32,oz+32,64,6,-1.01,1.01,0x9caba3);
  // Small initial landing joins the first causeway; the rest of the world has real gaps.
  disc('initial-landing',0,0,8,-2,2,0x8faaa1,1,16);
  bar('initial-link',16,16,5,47,-1,1,0x9caba3,-Math.PI/4);
  for(const edge of [3,61]){bar('route-mark-'+edge,ox+30,oz+edge,.45,1.6,.025,.035,0x8ff1d3);}

  function stairs(id,sx,sz,height,angle=0,width=4){const n=Math.ceil(height/.6);for(let k=0;k<n;k++)bar(`${id}-${k}`,sx+Math.sin(angle)*k*.95,sz+Math.cos(angle)*k*.95,width,1.04,0,(k+1)*height/n,0xa2b39c, -angle);}
  function tree(id,tx,tz,height,base=0){const trunk=Math.max(.45,height*.075);tx=avoidThroughRoute(tx,trunk);disc(id+'-trunk',tx,tz,trunk,base,height*.77,0x706b50,1,9);for(let j=0;j<3;j++)disc(id+'-crown-'+j,tx,tz,height*(.28-j*.055),base+height*(.52+j*.15),height*.19,0x3b7359+j*0x081009,1,9);}
  function terrace(id,height,radius,tx=x,tz=z){const n=Math.ceil(height/.6);for(let i=0;i<n;i++)poly(id+'-'+i,oval(tx,tz,radius-i*.55,radius*.72-i*.35,rotation,16,.04,i*.01),i*.6,.6,top);}
  function feature(type,weight){
    const m=weight,scale=(.18+.82*Math.sqrt(m))*(.84+jitter(28)*.32),shift=region.types.length>1?(type===primary?0:31):0,tx=x+shift,tz=z;
    switch(REPERTOIRE[type].id){
      case 'city': // The old system is supplied by terrain.mjs; mixed outskirts add ruins here.
        for(let i=0;i<4;i++)bar('ruin-'+i,x-32+i*19,z+24,8,6,0,3+13*m,0x96aaa7);break;
      case 'plateau':terrace('continental',12*scale,48*scale);bar('plateau-spine',tx,tz,7,50,12*scale,1.2,0xb6c4aa);break;
      case 'forest':
        for(let i=0;i<22*m+3;i++){const a=i*2.4,r=16+(i%5)*9;tree('pine-'+i,tx+Math.sin(a)*r,tz+Math.cos(a)*r,(8+jitter(i+35)*10)*scale);}break;
      case 'greatTree':{
        const h=52*scale;disc('world-tree-trunk',tx,tz,7.5*scale,0,h,0x776d50,1,14);
        disc('world-tree-summit',tx,tz,22*scale,h-5,6,0x3c815e,1.1,18);disc('world-tree-top',tx,tz,15*scale,h+1,4,0x4b9369,1.1,16);
        for(let i=0;i<6;i++){const a=i*Math.PI/3,y=8+i*5;bar('world-tree-branch-'+i,tx+Math.sin(a)*13,tz+Math.cos(a)*13,5,30,y,2,0x817956,-a);disc('world-tree-crown-'+i,tx+Math.sin(a)*19,tz+Math.cos(a)*19,16*scale,y+4,5,0x3c815e,1.1);}
        for(let i=0;i<34;i++){const a=i*.22;bar('trunk-stair-'+i,tx+Math.sin(a)*9,tz+Math.cos(a)*9,4,3,0,(i+1)*.6,0x97a47a,a);}
        for(let i=0;i<5;i++)tree('grove-'+i,tx+Math.sin(i*1.4)*45,tz+Math.cos(i*1.4)*43,14);break;}
      case 'leviathan':{
        for(let i=0;i<9;i++)poly('shell-'+i,oval(tx,tz,40-i*2.8,25-i*1.8,rotation,20),i*2.2,2.2,0x6d897a+i*0x020302);
        disc('beast-head',tx,tz+39,12,0,16,0x91a48a,1.4);disc('beast-snout',tx,tz+52,8,0,9,0xa2ad92,1.2);
        for(const s of [-1,1]){disc('beast-eye-'+s,tx+s*7,tz+54,2.4,11,3.3,0xcee9b6);disc('beast-pupil-'+s,tx+s*7,tz+55.6,1.1,11.8,1.7,0x304c43);for(const f of [-1,1])poly(`flipper-${s}-${f}`,oval(tx+s*36,tz+f*18,16,8,s*f*.6,10),-1,4,0x839d83);}
        bar('beast-mouth',tx,tz+60.5,9,1,4.8,.8,0x4f6b59);poly('beast-tail',[[tx-7,tz-22],[tx+7,tz-22],[tx+3,tz-59],[tx-2,tz-67]],-1,5,0x839d83);
        stairs('beast-back-route',tx,tz-49,18,0,5);break;}
      case 'crescent':
        for(let i=0;i<5;i++){const a=rotation+.9+i*.65;disc('bay-stack-'+i,avoidThroughRoute(x+Math.cos(a)*rxSize*.83,7),z+Math.sin(a)*rzSize*.83,7,0,5+i*3,0xadb399);}break;
      case 'fork':for(let i=0;i<3;i++){const a=rotation+i*2.094;bar('fork-ridge-'+i,tx+Math.sin(a)*24,tz+Math.cos(a)*24,8,45,0,(7+i*3)*scale,0x9c947f,-a);stairs('fork-stairs-'+i,tx+Math.sin(a)*4,tz+Math.cos(a)*4,7+i*3,a,4);}break;
      case 'basalt':for(let i=0;i<18*m+4;i++){const a=i*2.4,r=9+Math.sqrt(i)*8;disc('basalt-'+i,tx+Math.sin(a)*r,tz+Math.cos(a)*r,5.3,0,(5+i%6*4)*scale,0x687f86,1,6);}break;
      case 'arch':
        for(const s of [-1,1])bar('arch-pier-'+s,tx+s*22,tz,10,14,0,19*scale,0x9eaa9b);
        for(let i=-10;i<=10;i++){const dx=i*2.5,yy=(17+Math.sqrt(Math.max(0,26**2-dx**2))*.28)*scale;bar('arch-voussoir-'+i,tx+dx,tz,2.55,14,yy,4,0xb2bda4);}
        stairs('arch-ramp',tx-22,tz-42,25*scale,0,5);break;
      case 'terraces':terrace('garden',15*scale,43);for(let i=0;i<6;i++)tree('garden-tree-'+i,tx+Math.sin(i)*34,tz+Math.cos(i)*32,7);break;
      case 'mushrooms':
        for(let i=0;i<8*m+2;i++){const a=i*2.4,r=10+Math.sqrt(i)*12,h=(8+i%4*4)*scale,mx=tx+Math.sin(a)*r,mz=tz+Math.cos(a)*r;disc('stalk-'+i,mx,mz,1.6,0,h,0xb6b79d,1,10);disc('cap-rim-'+i,mx,mz,9,h,1.2,0xb99386,1.1);disc('cap-'+i,mx,mz,6.8,h+1.2,2,0xa87e75,1.1);}break;
      case 'crystals':for(let i=0;i<11*m+2;i++){const a=i*2.35,r=12+i*3.4,h=(12+i%5*6)*scale,cx=avoidThroughRoute(tx+Math.sin(a)*r,4),cz=tz+Math.cos(a)*r;disc('crystal-'+i,cx,cz,4,0,h,0x86babc,1,5);for(let k=0;k<7;k++)disc('crystal-tip-'+i+'-'+k,cx,cz,3.7-k*.52,h+k*.8,.8,0xafd1c7,1,5);}break;
      case 'dunes':terrace('sand-dune',7*scale,45);for(let i=0;i<8;i++)bar('sand-pillar-'+i,tx-28+i*8,tz+18,3,3,0,(6+i%3*4)*scale,0xb5a990);bar('ruin-lintel',tx-12,tz+18,32,4,10*scale,2,0xc5bba3);break;
      case 'ice':for(let i=0;i<9*m+2;i++){const a=i*2.4,r=8+i*5;poly('ice-spire-'+i,oval(tx+Math.sin(a)*r,tz+Math.cos(a)*r,5,8,a,5),0,(8+i%4*9)*scale,0xaccbd1);}bar('ice-bridge',tx,tz,72,5,16*scale,1.5,0xc2dde0,.3);break;
      case 'reef':for(let i=0;i<9;i++){const a=i/9*Math.PI*2;disc('reef-islet-'+i,x+Math.sin(a)*73,z+Math.cos(a)*66,10+i%3*4,-5,5,0xb2c1a1,1.2);tree('reef-palm-'+i,x+Math.sin(a)*73,z+Math.cos(a)*66,9);}break;
      case 'aqueduct':bar('waterway',tx,tz,100*scale,8,19*scale,2,0xa7b9b0);bar('water',tx,tz,100*scale,3,21*scale,.08,0x5eaaa2);for(let i=0;i<7;i++)bar('aqueduct-pier-'+i,tx-45+i*15,tz,4,7,0,19*scale,0x899f9b);stairs('aqueduct-stairs',tx-45,tz-35,19*scale,0,5);break;
      case 'roots':for(let i=0;i<8;i++){const a=i*.785;bar('root-'+i,tx+Math.sin(a)*22,tz+Math.cos(a)*22,4+i%2*2,48,0,1+i%3*2,0x7d8660,-a);}disc('root-heart',tx,tz,10,0,24*scale,0x788164,1,12);break;
      case 'windMesa':
        for(const s of [-1,1]){terrace('mesa-'+s,12*scale,22,tx+s*32,tz);bar('mill-tower-'+s,tx+s*32,tz,5,5,12*scale,16*scale,0xb4b59d);bar('mill-horizontal-'+s,tx+s*32,tz-3,23,1.2,26*scale,1.5,0xd1cdb3);bar('mill-vertical-'+s,tx+s*32,tz-3,1.5,1.2,16*scale,22*scale,0xd1cdb3);}
        bar('mesa-link',tx,tz,50,4,12*scale,1,0xa6b198);break;
      case 'ribs':
        for(let i=0;i<9;i++){const yy=3+Math.sin(i/8*Math.PI)*13;bar('vertebra-'+i,tx,tz-40+i*10,8,9,yy,3,0xb8b49d);for(const s of [-1,1]){bar(`rib-${i}-${s}`,tx+s*17,tz-40+i*10,3,3,0,yy+1,0xc3bfaa);for(let j=0;j<4;j++)bar(`rib-crown-${i}-${s}-${j}`,tx+s*(16-j*4),tz-40+i*10,4.3,3,yy+Math.sqrt(1-((16-j*4)/18)**2)*7,2,0xd1cbb4);}}break;
      case 'hanging':
        for(let i=0;i<7;i++){const a=i*2.4,r=12+i*5,hh=4+i*4*scale,hx=tx+Math.sin(a)*r,hz=tz+Math.cos(a)*r;disc('floating-garden-'+i,hx,hz,13,hh,3,0x94b48c,1.2);for(let j=0;j<4;j++)bar(`hanging-vine-${i}-${j}`,hx-8+j*5,hz+10,1,1,hh-8,8,0x4b8862);tree('floating-tree-'+i,hx,hz,8,hh+3);}
        stairs('hanging-access',tx,tz-30,10,0,5);break;
    }
  }
  for(const {i,weight}of region.types)if(i>0||primary!==0)feature(i,weight);
  return {cx,cz,key:`${cx},${cz}`,region,rows,solids};
}
