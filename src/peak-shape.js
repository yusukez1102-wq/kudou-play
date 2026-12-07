// The rendered faceted ridge and collision share these exact vertices/planes.
export const PEAK_RING=Array.from({length:8},(_,i)=>{const a=i*Math.PI/4,r=[1,.88,.96,.81,1,.91,.87,.94][i];return [Math.cos(a)*r,Math.sin(a)*r];});
export function peakTriangles(){const v=[];for(let i=0;i<8;i++){const a=PEAK_RING[i],b=PEAK_RING[(i+1)%8];v.push(a[0],-.5,a[1],0,.5,0,b[0],-.5,b[1]);v.push(0,-.5,0,a[0],-.5,a[1],b[0],-.5,b[1]);}return v;}
export function setPeak(b,center,s){
 b.peak=true;b.center=[...center];b.peakSize=[...s];b.points=PEAK_RING.map(p=>[center[0]+p[0]*s[0],center[2]+p[1]*s[2]]);
 Object.assign(b,{minX:Math.min(...b.points.map(p=>p[0])),maxX:Math.max(...b.points.map(p=>p[0])),minZ:Math.min(...b.points.map(p=>p[1])),maxZ:Math.max(...b.points.map(p=>p[1])),minY:center[1]-s[1]/2,maxY:center[1]+s[1]/2});
 b.peakPlanes=PEAK_RING.map((p,i)=>{const q=PEAK_RING[(i+1)%8],ax=p[0]*s[0],az=p[1]*s[2],dx=(q[0]-p[0])*s[0],dz=(q[1]-p[1])*s[2],nx=dz,nz=-dx,ny=(nx*ax+nz*az)/s[1],l=Math.hypot(nx,ny,nz);return [nx/l,ny/l,nz/l,ny*s[1]/2/l];});return b;
}
export function peakSurface(b,x,z){let high=Infinity,n;for(const p of b.peakPlanes){const h=b.center[1]+(p[3]-p[0]*(x-b.center[0])-p[2]*(z-b.center[2]))/p[1];if(h<high){high=h;n=p.slice(0,3);}}return high>b.minY?{low:b.minY,high,normal:n}:{low:0,high:0};}
export function peakNormal(b,p){return b.peakPlanes.reduce((a,n)=>{const distance=q=>q[0]*(p[0]-b.center[0])+q[1]*(p[1]-b.center[1])+q[2]*(p[2]-b.center[2])-q[3];return !a||distance(n)>distance(a)?n:a;},null).slice(0,3);}
export function peakRay(b,o,d,length,pad=0){let lo=0,hi=length,normal=[0,0,0];const local=o.map((v,i)=>v-b.center[i]);for(const p of [...b.peakPlanes,[0,-1,0,b.peakSize[1]/2]]){const n=p.slice(0,3),origin=n.reduce((s,v,i)=>s+v*local[i],0)-p[3]-pad,den=n.reduce((s,v,i)=>s+v*d[i],0);if(Math.abs(den)<1e-12){if(origin>0)return null;continue;}const t=-origin/den;if(den<0){if(t>lo){lo=t;normal=n;}}else hi=Math.min(hi,t);if(lo>hi)return null;}return hi>=0&&lo<=length?{distance:lo,normal,box:b}:null;}
