// Horizontal contact geometry, in metres. Height and parent bounds cannot make
// a narrow column runnable. Each solid of a composite is assessed independently.
export const WALL_RUN={minRadius:12,minLoop:2*Math.PI*12,minFace:6,minPolygonLoop:12};
const tau=2*Math.PI;
export function wallRunGeometry(b,x,y,z){
  if(b.circle)return {kind:'curve',radius:b.circle.r,loop:tau*b.circle.r};
  if(b.ellipsoid){
    // Slice the rotated ellipsoid by the actual contact height, completing the
    // square to obtain an ellipse. Using min radii/AABB would miss taper/rotation.
    const s=b.radii,r=b.basis,m=(i,j)=>[0,1,2].reduce((v,k)=>v+r[k*3+i]*r[k*3+j]/s[k]**2,0);
    const a=m(0,0),c=m(2,2),d=m(0,2),e=m(0,1),f=m(2,1),dy=y-b.center[1],det=a*c-d*d;
    const cx=-(c*e-d*f)*dy/det,cz=-(a*f-d*e)*dy/det,k=1-m(1,1)*dy*dy-e*dy*cx-f*dy*cz;
    if(!(k>0&&det>0))return {kind:'curve',radius:0,loop:0};
    const dx=x-b.center[0]-cx,dz=z-b.center[2]-cz,scale=Math.sqrt(k/(a*dx*dx+2*d*dx*dz+c*dz*dz));
    const px=dx*scale,pz=dz*scale,gx=2*(a*px+d*pz),gz=2*(d*px+c*pz);
    const radius=Math.hypot(gx,gz)**3/(2*a*gz*gz-4*d*gx*gz+2*c*gx*gx);
    const gap=Math.hypot(a-c,2*d),u=Math.sqrt(k/((a+c-gap)/2)),v=Math.sqrt(k/((a+c+gap)/2)),h=((u-v)/(u+v))**2;
    return {kind:'curve',radius,loop:Math.PI*(u+v)*(1+3*h/(10+Math.sqrt(4-3*h)))};
  }
  let points=b.points;
  if(b.peak){const t=Math.max(0,Math.min(1,(b.maxY-y)/b.peakSize[1]));points=b.points.map(p=>[b.center[0]+(p[0]-b.center[0])*t,b.center[2]+(p[1]-b.center[2])*t]);}
  if(!points)points=[[b.minX,b.minZ],[b.maxX,b.minZ],[b.maxX,b.maxZ],[b.minX,b.maxZ]];
  let nearest=Infinity,face=0,loop=0;
  for(let i=0;i<points.length;i++){
    const p=points[i],q=points[(i+1)%points.length],dx=q[0]-p[0],dz=q[1]-p[1],len=Math.hypot(dx,dz);loop+=len;if(!len)continue;
    const t=Math.max(0,Math.min(1,((x-p[0])*dx+(z-p[1])*dz)/len**2)),distance=Math.hypot(x-p[0]-t*dx,z-p[1]-t*dz);
    if(distance<nearest){nearest=distance;face=len;}
  }
  return {kind:'plane',face,loop};
}
export function wallRunAllowed(b,x,y,z){const g=wallRunGeometry(b,x,y,z);return g.kind==='curve'?g.radius>=WALL_RUN.minRadius-1e-8&&g.loop>=WALL_RUN.minLoop-1e-8:g.face>=WALL_RUN.minFace-1e-8&&g.loop>=WALL_RUN.minPolygonLoop-1e-8;}
