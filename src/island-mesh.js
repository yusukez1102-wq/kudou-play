import * as THREE from '../vendor/three.module.js';

// One merged geometry per active chunk, vertex-coloured, without textures or per-feature objects.
export function prismGeometry(rows){
  const vertices=[],colors=[],c=new THREE.Color();
  function triangle(a,b,d,color){c.setHex(color);for(const p of [a,b,d]){vertices.push(...p);colors.push(c.r,c.g,c.b);}}
  for(const row of rows){if(!row.points)continue;const p=row.points,y=row.y,top=y+row.h;
    const shape=p.map(([x,z])=>new THREE.Vector2(x,z)),faces=THREE.ShapeUtils.triangulateShape(shape,[]);
    for(const [a,b,d]of faces){triangle([p[d][0],top,p[d][1]],[p[b][0],top,p[b][1]],[p[a][0],top,p[a][1]],row.color);triangle([p[a][0],y,p[a][1]],[p[b][0],y,p[b][1]],[p[d][0],y,p[d][1]],row.color);}
    c.setHex(row.color).multiplyScalar(.69);const side=c.getHex();
    for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];triangle([a[0],y,a[1]],[a[0],top,a[1]],[b[0],top,b[1]],side);triangle([a[0],y,a[1]],[b[0],top,b[1]],[b[0],y,b[1]],side);}
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();return geometry;
}
