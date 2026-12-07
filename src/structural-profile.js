import {partEnvelope} from './object-envelope.js';
import {basisAlong,IDENTITY} from './solid-shapes.js';

// Exact horizontal scaling of a rotated ellipsoid. Eigenvectors of A A^T keep
// the collision basis orthonormal; merely scaling its radii leaves tilted roots
// sticking beyond their reserved footprint.
function fitPart(p,k){
 const c=[p.c[0]*k,p.c[1],p.c[2]*k];
 if(p.shape!=='sphere')return {...p,c,s:[p.s[0]*k,p.s[1],p.s[2]*k]};
 const b=p.basis||IDENTITY,f=[k,1,k],a=Array.from({length:3},(_,i)=>Array.from({length:3},(_,j)=>f[i]*f[j]*[0,1,2].reduce((v,t)=>v+b[t*3+i]*b[t*3+j]*p.s[t]**2,0))),v=[[1,0,0],[0,1,0],[0,0,1]];
 for(let n=0;n<24;n++){
  const [i,j]=[[0,1],[0,2],[1,2]].sort((x,y)=>Math.abs(a[y[0]][y[1]])-Math.abs(a[x[0]][x[1]]))[0];if(Math.abs(a[i][j])<1e-10)break;
  const angle=.5*Math.atan2(2*a[i][j],a[j][j]-a[i][i]),co=Math.cos(angle),si=Math.sin(angle),ai=a[i][i],aj=a[j][j],off=a[i][j];
  a[i][i]=co*co*ai-2*co*si*off+si*si*aj;a[j][j]=si*si*ai+2*co*si*off+co*co*aj;a[i][j]=a[j][i]=0;
  for(let t=0;t<3;t++){if(t!==i&&t!==j){const x=a[t][i],y=a[t][j];a[t][i]=a[i][t]=co*x-si*y;a[t][j]=a[j][t]=si*x+co*y;}const x=v[t][i],y=v[t][j];v[t][i]=co*x-si*y;v[t][j]=si*x+co*y;}
 }
 return {...p,c,s:[0,1,2].map(i=>Math.sqrt(Math.max(1e-12,a[i][i]))),basis:[0,1,2].flatMap(j=>v.map(row=>row[j]))};
}

// Preserve authored topology (courtyards, columns, branches and ornaments), but
// put every level on a shrinking plan. The tier descriptors are the mesh AND
// collision source: a narrowed upper storey never retains the old full box.
export function groundProfile(parts,{organic=false,radius=Infinity,tiers=24}={}){
 const bounds=partEnvelope(parts),height=bounds.max[1],step=height/tiers;
 const scale=y=>{const t=Math.max(0,Math.min(1,y/height));return 1-(organic?.84:.72)*t;};
 const point=c=>[c[0]*scale(c[1]),c[1],c[2]*scale(c[1])],out=[];
 for(const p of parts){
  const basis=p.basis||IDENTITY,vertical=Math.abs(basis[4])>.995;
  const stem=organic&&p.shape==='sphere'&&vertical&&p.s[1]>Math.max(p.s[0],p.s[2])*3;
  if(vertical&&(p.shape==='box'||p.shape==='round'||p.shape==='rock'||stem)){
   const half=p.s[1]*(stem?1:.5),bottom=p.c[1]-half,top=p.c[1]+half;
   for(let low=bottom;low<top-.0001;){
    const high=Math.min(top,(Math.floor((low+.00001)/step)+1)*step),y=(low+high)/2,k=scale(Math.floor(y/step)*step),t=(y-bottom)/(top-bottom);
    const wood=stem?1.15-.72*t:1;
    out.push({...p,shape:stem?'round':p.shape,c:[p.c[0]*k,y,p.c[2]*k],s:[p.s[0]*k*wood,high-low+height*1e-6,p.s[2]*k*wood],basis:IDENTITY});low=high;
   }
  }else if(p.shape==='sphere'&&p.s[1]>Math.max(p.s[0],p.s[2])*2){
   const a=point(p.c.map((v,i)=>v-basis[3+i]*p.s[1])),b=point(p.c.map((v,i)=>v+basis[3+i]*p.s[1])),k=scale(p.c[1]);
   out.push({...p,c:a.map((v,i)=>(v+b[i])/2),s:[p.s[0]*k,Math.hypot(...a.map((v,i)=>v-b[i]))/2,p.s[2]*k],basis:basisAlong(a,b)});
  }else{const k=scale(p.c[1]);out.push({...p,c:point(p.c),s:[p.s[0]*k,p.s[1],p.s[2]*k]});}
 }
 const e=partEnvelope(out),reach=Math.hypot(Math.max(Math.abs(e.min[0]),Math.abs(e.max[0])),Math.max(Math.abs(e.min[2]),Math.abs(e.max[2]))),fit=Math.min(1,radius/reach);
 return fit===1?out:out.map(p=>fitPart(p,fit));
}
