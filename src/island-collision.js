import {peakRay} from './peak-shape.js';
import {ellipsoidFootprint,ellipsoidRay} from './solid-shapes.js';
// Exact horizontal footprints for rendered polygon prisms; rectangles keep their old path.
export function footprint(b,x,z,y){
  if(b.peak){const t=Math.max(0,Math.min(1,(b.maxY-(y??b.minY))/b.peakSize[1]));if(!t)return {distance:Infinity,nx:1,nz:0};return footprint({points:b.points.map(p=>[b.center[0]+(p[0]-b.center[0])*t,b.center[2]+(p[1]-b.center[2])*t])},x,z);}
  if(b.ellipsoid)return ellipsoidFootprint(b,x,z,y);
  if(b.circle){const dx=x-b.circle.x,dz=z-b.circle.z,l=Math.hypot(dx,dz);return {distance:l-b.circle.r,nx:l?dx/l:1,nz:l?dz/l:0};}
  if(!b.points){const cx=Math.max(b.minX,Math.min(b.maxX,x)),cz=Math.max(b.minZ,Math.min(b.maxZ,z)),dx=x-cx,dz=z-cz,l=Math.hypot(dx,dz);
    if(l>1e-10)return {distance:l,nx:dx/l,nz:dz/l};
    const f=[[x-b.minX,-1,0],[b.maxX-x,1,0],[z-b.minZ,0,-1],[b.maxZ-z,0,1]].sort((a,c)=>a[0]-c[0]);return {distance:-f[0][0],nx:f[0][1],nz:f[0][2]};}
  let inside=false,best=Infinity,nx=0,nz=0;
  const p=b.points;
  for(let i=0,j=p.length-1;i<p.length;j=i++){
    const a=p[j],c=p[i],ex=c[0]-a[0],ez=c[1]-a[1],length=ex*ex+ez*ez;
    if((a[1]>z)!==(c[1]>z)&&x<(c[0]-a[0])*(z-a[1])/(c[1]-a[1])+a[0])inside=!inside;
    const t=Math.max(0,Math.min(1,((x-a[0])*ex+(z-a[1])*ez)/(length||1))),dx=x-a[0]-t*ex,dz=z-a[1]-t*ez,d=Math.hypot(dx,dz);
    if(d<best){best=d;nx=d>1e-10?dx/d:ez/Math.sqrt(length);nz=d>1e-10?dz/d:-ex/Math.sqrt(length);}
  }
  return {distance:inside?-best:best,nx:inside?-nx:nx,nz:inside?-nz:nz};
}

export function raySolid(b,o,d,length,pad=0){
  if(b.peak)return peakRay(b,o,d,length,pad);
  if(b.ellipsoid)return ellipsoidRay(b,o,d,length,pad);
  if(b.circle){const c=b.circle,x=o[0]-c.x,z=o[2]-c.z,r=c.r+pad,a=d[0]**2+d[2]**2,bb=2*(x*d[0]+z*d[2]),cc=x*x+z*z-r*r,disc=bb*bb-4*a*cc;let lo=0,hi=length,n=[0,0,0];if(a<1e-12){if(cc>0)return null;}else{if(disc<0)return null;const p=(-bb-Math.sqrt(disc))/(2*a),q=(-bb+Math.sqrt(disc))/(2*a);if(p>lo){lo=p;const l=Math.hypot(x+d[0]*lo,z+d[2]*lo);n=[(x+d[0]*lo)/l,0,(z+d[2]*lo)/l];}hi=Math.min(hi,q);}if(Math.abs(d[1])<1e-12){if(o[1]<b.minY-pad||o[1]>b.maxY+pad)return null;}else{let p=(b.minY-pad-o[1])/d[1],q=(b.maxY+pad-o[1])/d[1];if(p>q)[p,q]=[q,p];if(p>lo){lo=p;n=[0,-Math.sign(d[1]),0];}hi=Math.min(hi,q);}return lo<=hi&&hi>=0&&lo<=length?{distance:lo,normal:n,box:b}:null;}
  if(!b.points){let lo=0,hi=length,normal=[0,0,0];
    for(let i=0;i<3;i++){const min=[b.minX,b.minY,b.minZ][i]-pad,max=[b.maxX,b.maxY,b.maxZ][i]+pad;
      if(Math.abs(d[i])<1e-10){if(o[i]<min||o[i]>max)return null;}
      else{let a=(min-o[i])/d[i],c=(max-o[i])/d[i],sign=-Math.sign(d[i]);if(a>c)[a,c]=[c,a];if(a>lo){lo=a;normal=[0,0,0];normal[i]=sign;}hi=Math.min(hi,c);if(lo>hi)return null;}}
    return hi>=0&&lo>=0?{distance:lo,normal,box:b}:null;
  }
  const minY=b.minY-pad,maxY=b.maxY+pad,at=t=>footprint(b,o[0]+d[0]*t,o[2]+d[2]*t),hits=[];
  if(o[1]>=minY&&o[1]<=maxY&&at(0).distance<=pad)return {distance:0,normal:[0,0,0],box:b};
  function add(t,n){if(t>=0&&t<=length){const y=o[1]+d[1]*t;if(y>=minY-1e-7&&y<=maxY+1e-7&&at(t).distance<=pad+1e-6)hits.push({distance:t,normal:n,box:b});}}
  if(Math.abs(d[1])>1e-10)for(const [y,n]of [[minY,-1],[maxY,1]])add((y-o[1])/d[1],[0,n,0]);
  const p=b.points;
  for(let i=0;i<p.length;i++){
    const a=p[i],c=p[(i+1)%p.length],ex=c[0]-a[0],ez=c[1]-a[1],l=Math.hypot(ex,ez);if(l<1e-8)continue;
    const nx=ez/l,nz=-ex/l,den=d[0]*nx+d[2]*nz;
    if(Math.abs(den)>1e-10)for(const side of pad?[pad,-pad]:[0]){
      const t=(side-(o[0]-a[0])*nx-(o[2]-a[1])*nz)/den,qx=o[0]+d[0]*t-a[0],qz=o[2]+d[2]*t-a[1],along=(qx*ex+qz*ez)/(l*l);
      if(along>=0&&along<=1)add(t,[nx*Math.sign(-den),0,nz*Math.sign(-den)]);
    }
    if(pad){const x=o[0]-a[0],z=o[2]-a[1],aa=d[0]**2+d[2]**2,bb=2*(x*d[0]+z*d[2]),cc=x*x+z*z-pad*pad,disc=bb*bb-4*aa*cc;
      if(aa>1e-10&&disc>=0)for(const t of [(-bb-Math.sqrt(disc))/(2*aa),(-bb+Math.sqrt(disc))/(2*aa)]){const v=at(t);add(t,[v.nx,0,v.nz]);}}
  }
  return hits.sort((a,c)=>a.distance-c.distance)[0]||null;
}

// Raw clipped contour, which may be weak/disconnected for a concave source.
// Gameplay/rendering use clipPolygons below, not this intermediate contour.
export function clipPolygon(points,minX,minZ,maxX,maxZ){
  let p=points;
  for(const [axis,edge,sign]of [[0,minX,1],[0,maxX,-1],[1,minZ,1],[1,maxZ,-1]]){
    const out=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],ia=sign*(a[axis]-edge)>=-1e-8,ib=sign*(b[axis]-edge)>=-1e-8;
      if(ia)out.push(a);if(ia!==ib){const t=(edge-a[axis])/(b[axis]-a[axis]);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}}
    p=out;if(p.length<3)return [];
  }
  return p.filter((v,i)=>Math.hypot(v[0]-p[(i+1)%p.length][0],v[1]-p[(i+1)%p.length][1])>1e-7);
}
export const polygonArea=p=>Math.abs(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-a[1]*b[0];},0))/2;

// A concave polygon clipped by a rectangle can have several disconnected pieces.
// Sutherland's boundary includes opposite, overlapping "bridges" between those
// pieces. Split at every boundary vertex, cancel those opposite edges, then walk
// the remaining real outlines. Neither rendering nor collision receives a weak
// self-touching contour or a phantom wall across the bay.
export function clipPolygons(points,minX,minZ,maxX,maxZ){
  const p=clipPolygon(points,minX,minZ,maxX,maxZ);if(p.length<3)return [];
  let sign=0,convex=true;
  for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],c=p[(i+2)%p.length],dx=b[0]-a[0],dz=b[1]-a[1],ex=c[0]-b[0],ez=c[1]-b[1],cross=dx*ez-dz*ex;if(Math.abs(cross)<1e-8){if(dx*ex+dz*ez< -1e-8){convex=false;break;}continue;}const s=Math.sign(cross);if(sign&&sign!==s){convex=false;break;}sign=s;}
  if(convex)return [p];
  const key=v=>`${Math.round((v[0]-minX)*1e7)},${Math.round((v[1]-minZ)*1e7)}`,nodes=new Map(),edges=new Map(),counts=new Map();
  const node=v=>{const k=key(v);if(!nodes.has(k))nodes.set(k,v);return k;};
  for(let i=0;i<p.length;i++){
    const a=p[i],b=p[(i+1)%p.length],dx=b[0]-a[0],dz=b[1]-a[1],len2=dx*dx+dz*dz;if(len2<1e-14)continue;
    const cuts=[{t:0,p:a},{t:1,p:b}];for(const v of p){const t=((v[0]-a[0])*dx+(v[1]-a[1])*dz)/len2,cross=(v[0]-a[0])*dz-(v[1]-a[1])*dx;if(t>0&&t<1&&Math.abs(cross)<1e-7*Math.sqrt(len2))cuts.push({t,p:v});}
    cuts.sort((x,y)=>x.t-y.t);
    for(let j=0;j<cuts.length-1;j++){
      const u=node(cuts[j].p),v=node(cuts[j+1].p);if(u===v)continue;
      const a=u<v?u:v,b=u<v?v:u,id=a+'>'+b,entry=counts.get(id)||{a,b,count:0};entry.count+=u===a?1:-1;counts.set(id,entry);
    }
  }
  // Preserve winding multiplicity until cancellation is complete. De-duplicating
  // equal directed edges too early can unbalance a boundary at a clipped vertex.
  for(const {a,b,count}of counts.values()){const u=count>0?a:b,v=count>0?b:a;for(let i=0;i<Math.abs(count);i++){const id=u+'>'+v+'#'+i;edges.set(id,{u,v,id});}}
  const outgoing=new Map();for(const e of edges.values()){if(!outgoing.has(e.u))outgoing.set(e.u,[]);outgoing.get(e.u).push(e);}
  const unused=new Set(edges.keys()),parts=[];
  while(unused.size){const first=edges.get(unused.values().next().value),outline=[];let e=first;
    for(let step=0;step<=edges.size;step++){
      if(!unused.delete(e.id))throw Error('Repeated clipped boundary');outline.push(nodes.get(e.u));if(e.v===first.u)break;
      const choices=(outgoing.get(e.v)||[]).filter(x=>unused.has(x.id));if(!choices.length)throw Error('Open clipped boundary');
      const a=nodes.get(e.u),b=nodes.get(e.v),dx=b[0]-a[0],dz=b[1]-a[1];
      choices.sort((x,y)=>{const turn=q=>{const c=nodes.get(q.v),ex=c[0]-b[0],ez=c[1]-b[1];return Math.atan2(dx*ez-dz*ex,dx*ex+dz*ez);};return turn(y)-turn(x);});e=choices[0];
      if(step===edges.size)throw Error('Unclosed clipped boundary');
    }
    if(outline.length>=3&&polygonArea(outline)>1e-7)parts.push(outline);
  }
  return parts;
}

// The player occupies a vertical capsule, not a single torso cross-section.
// Ellipsoids may widen above the torso or below it; sample the full capsule
// axis plus the shape centre and retain the closest side contact.
export function capsuleFootprint(b,x,z,y,height=1.75){if(!b.ellipsoid&&!b.peak)return footprint(b,x,z);const low=y+Math.min(.3,height/2),high=y+height-Math.min(.3,height/2),levels=[low,(low+high)/2,high,Math.max(low,Math.min(high,b.center[1]))];let best={distance:Infinity,nx:1,nz:0,contactY:low};for(const at of levels){const f=footprint(b,x,z,at);if(f.distance<best.distance)best={...f,contactY:at};}return best;}
