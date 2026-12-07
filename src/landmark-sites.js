import {biomes,ground,roadAt,inHabitat,mountainAt} from './continuum-field.js';
export const LANDMARK_CELL=1536;
export const LANDMARK_NAMES=['市街の空中庭園塔','大製錬工場','太陽の階段ピラミッド','森の始祖樹','風裂き山','環状議事堂','交差空中駅','螺旋天文台','段丘集合都市','冷却塔発電所','鉱石巻上櫓','巨大造船ドック','精留塔プラント','砂の柱廊神殿','隊商の城砦','双柱の星見門','胞子の大聖堂','編み根の巨門','螺旋シダの塔','蓮葉の空中湖'];
export const THEME_LANDMARKS=[[0,5,6,7,8],[1,9,10,11,12],[2,4,13,14,15],[3,16,17,18,19]];
export const LANDMARK_RADII=[72,80,90,58,90,72,78,65,80,82,65,85,85,86,82,75,68,72,65,78];
const mod=(n,k)=>(n%k+k)%k;
const cache=new Map();
export function landmarkSite(cx,cz,seed=23023){
 const key=`${cx},${cz},${seed}`;if(cache.has(key))return cache.get(key);
 const theme=mod(cx+cz*2,4),variant=mod(cx+cz*3+Math.imul(Math.floor(cx/5)^seed,13)+Math.imul(Math.floor(cz/5),7),5),kind=THEME_LANDMARKS[theme][variant],radius=LANDMARK_RADII[kind];let best=null;
 // World owners never overlap: every envelope stays inside its own 1536m cell.
 for(let a=0;a<12;a++)for(let b=0;b<12;b++){
  const x=cx*LANDMARK_CELL+180+a*105,z=cz*LANDMARK_CELL+180+b*105,w=biomes(x,z);
  if(w[theme]<.66||inHabitat(x,z,radius+50,seed))continue;
  const points=[];for(let ix=-1;ix<=1;ix++)for(let iz=-1;iz<=1;iz++)points.push([x+ix*radius,z+iz*radius]);
  if(points.some(([xx,zz])=>mountainAt(xx,zz)||roadAt(xx,zz,seed).clearance<20))continue;
  // Check the entire reserved footprint, including roads crossing between corners.
  let clear=true;for(let xx=x-radius;xx<=x+radius&&clear;xx+=20)for(let zz=z-radius;zz<=z+radius;zz+=20)if(roadAt(xx,zz,seed).clearance<16||mountainAt(xx,zz)){clear=false;break;}
  if(!clear)continue;
  const heights=points.map(([xx,zz])=>ground(xx,zz)),lo=Math.min(...heights),hi=Math.max(...heights),score=w[theme]-(hi-lo)/200;
  if(!best||score>best.score)best={id:`landmark:${cx},${cz}`,cx,cz,kind,theme,variant,name:LANDMARK_NAMES[kind],x,z,y:lo-8,radius,groundHigh:hi,score,seed};
 }
 if(cache.size>512)cache.delete(cache.keys().next().value);cache.set(key,best);return best;
}
export function reservedLandmark(x,z,radius=0,seed=23023){
 const cx=Math.floor(x/LANDMARK_CELL),cz=Math.floor(z/LANDMARK_CELL);
 const h=landmarkSite(cx,cz,seed);return !!h&&Math.abs(x-h.x)<h.radius+radius+8&&Math.abs(z-h.z)<h.radius+radius+8;
}
