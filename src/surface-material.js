import * as THREE from '../vendor/three.module.js';
// Shared world-space relief: mortar, weathered strata, bark and skin grain.
// No bitmap dependencies or transparent overlapping surfaces.
export function surfaceMaterial({organic=false,distanceDetail=false}={}){
 const logicalOrigin={value:new THREE.Vector2()};const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:organic?.88:.81});
 m.customProgramCacheKey=()=>`surface-4-${organic}-${distanceDetail}`;
 m.userData.logicalOrigin=logicalOrigin;m.onBeforeCompile=s=>{s.uniforms.logicalOrigin=logicalOrigin;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float ordinaryObject;varying float ordinaryWeight;varying float airDistance;varying vec3 reliefPoint;uniform vec2 logicalOrigin;attribute float surfaceStyle;varying float reliefStyle;').replace('#include <begin_vertex>',`#include <begin_vertex>
vec4 rp=vec4(position,1.0);
#ifdef USE_INSTANCING
rp=instanceMatrix*rp;
#endif
ordinaryWeight=ordinaryObject;airDistance=length((modelMatrix*rp).xz-cameraPosition.xz);reliefPoint=(modelMatrix*rp).xyz;reliefPoint.xz+=logicalOrigin;reliefStyle=surfaceStyle;`);
  if(distanceDetail){s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float detailLevel;varying float detailWeight;varying float detailDistance;').replace('#include <begin_vertex>','#include <begin_vertex>\ndetailWeight=detailLevel;vec4 dp=modelMatrix*instanceMatrix*vec4(position,1.0);detailDistance=length((viewMatrix*dp).xyz);');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float detailWeight;varying float detailDistance;').replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nfloat dc=1.0-smoothstep(160.0,230.0,detailDistance);float dn=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453);if(detailWeight>.5&&dn>dc)discard;');}
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float ordinaryWeight;varying float airDistance;varying vec3 reliefPoint;varying float reliefStyle;').replace('#include <color_fragment>',`#include <color_fragment>
vec3 q=reliefPoint;float g=sin(q.x*23.1+sin(q.z*8.3))*sin(q.y*19.7)*sin(q.z*21.3);
float seams=${organic?'sin(q.y*1.7+sin(q.x*.3)*1.4+sin(q.z*.6))':'min(abs(sin(q.y*3.14159)),abs(sin((q.x+q.z)*1.5708+floor(q.y)*1.5708)))'};
float masonry=.84+.10*smoothstep(.02,.13,abs(seams))+.06*g;
float bark=.91+.05*sin(q.x*2.3+sin(q.y*.09)*.5)*sin(q.z*2.1)+.04*g;
float rock=.93+.04*sin(q.y*.7+sin(q.x*.12+q.z*.09)*2.0)+.03*g;
float metal=.91+.05*smoothstep(.04,.12,abs(sin(q.y*.7854)))+.04*sin((q.x+q.z)*9.0);
diffuseColor.rgb*=${organic?'bark':'reliefStyle>2.5?metal:reliefStyle>1.5?rock:reliefStyle>.5?bark:masonry'};

`);
  if(distanceDetail)s.fragmentShader=s.fragmentShader.replace('#include <fog_fragment>','#include <fog_fragment>\nfloat air=smoothstep(180.0,410.0,airDistance)*ordinaryWeight;gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,air);');
 };
 return m;
}
