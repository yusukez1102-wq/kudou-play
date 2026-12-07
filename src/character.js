import {suitMotion} from './suit-motion.js';
import * as THREE from '../vendor/three.module.js';
import {CAST_MESHES} from './cast-meshes.js';
import {normalizeCast} from './cast.js';
// New code-native articulated character. No owner model, texture or clip upload/import.
export function buildCharacter(scene){
  const root=new THREE.Group(),body=new THREE.Group();root.add(body);scene.add(root);
  const mat={jacket:new THREE.MeshStandardMaterial({color:0x252b2e,roughness:.91,flatShading:true}),cloth:new THREE.MeshStandardMaterial({color:0x333a3c,roughness:1,flatShading:true}),dark:new THREE.MeshStandardMaterial({color:0x171d20,roughness:.9,flatShading:true}),skin:new THREE.MeshStandardMaterial({color:0xbaa99c,roughness:.92,flatShading:true}),metal:new THREE.MeshStandardMaterial({color:0x64716f,metalness:.65,roughness:.42,flatShading:true}),edge:new THREE.MeshStandardMaterial({color:0x8a9997,metalness:.6,roughness:.4,flatShading:true}),glow:new THREE.MeshStandardMaterial({color:0x76e5de,emissive:0x4dbdb8,emissiveIntensity:.6})};
  function mesh(parent,g,m,x,y,z,rx=0,ry=0,rz=0){let o=new THREE.Mesh(g,mat[m]);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
  const box=(p,m,x,y,z,w,h,d,...r)=>mesh(p,new THREE.BoxGeometry(w,h,d),m,x,y,z,...r);
  const cyl=(p,m,x,y,z,r1,r2,h,rz=0)=>mesh(p,new THREE.CylinderGeometry(r1,r2,h,7),m,x,y,z,0,0,rz);
  const joint=(p,x,y,z)=>{let o=new THREE.Group();o.position.set(x,y,z);p.add(o);return o;};
  const hips=joint(body,0,.91,0);
  box(hips,'cloth',0,0,0,.35,.22,.22);box(hips,'dark',0,.065,0,.37,.06,.245);box(hips,'metal',0,.065,.132,.065,.046,.025);
  const chest=joint(hips,0,.12,0);
  cyl(chest,'jacket',0,.19,0,.23,.18,.42);box(chest,'cloth',0,.19,.149,.13,.36,.02);box(chest,'metal',0,.2,.163,.012,.36,.015);
  box(chest,'dark',-.15,.27,.13,.07,.32,.035,0,0,-.1);box(chest,'dark',.15,.27,.13,.07,.32,.035,0,0,.1);
  box(chest,'cloth',-.13,.06,.15,.13,.09,.05);box(chest,'cloth',.13,.06,.15,.13,.09,.05);
  box(chest,'dark',0,.19,-.142,.3,.3,.08);box(chest,'metal',0,.21,-.19,.16,.13,.018);box(chest,'glow',0,.23,-.204,.055,.017,.012);
  cyl(chest,'skin',0,.45,0,.067,.07,.12);cyl(chest,'jacket',0,.407,0,.13,.16,.09);
  const head=joint(chest,0,.57,0);
  mesh(head,new THREE.IcosahedronGeometry(.148,1),'skin',0,0,.016).scale.set(.87,1.17,.87);
  box(head,'dark',-.055,.009,.136,.042,.012,.012);box(head,'dark',.055,.009,.136,.042,.012,.012);
  mesh(head,new THREE.IcosahedronGeometry(.155,1),'dark',0,.06,-.018).scale.set(1, .91,1.02);
  for(let i=0;i<9;i++){const h=mesh(head,new THREE.ConeGeometry(.053,.13,4),'dark',-.105+i*.026,.078+Math.sin(i)*.022,.086,0,0,.35+i*.15);h.rotation.x=.6;}
  const arms=[],legs=[];
  for(let s of [-1,1]){
    const a=joint(chest,s*.253,.34,0);arms.push(a);
    cyl(a,'jacket',0,-.145,0,.088,.067,.29,s*-.06);
    const elbow=joint(a,s*.016,-.29,0);a.userData.elbow=elbow;
    if(s===-1){cyl(elbow,'metal',0,-.135,0,.076,.063,.27);box(elbow,'edge',-.049,-.13,.025,.075,.2,.082);box(elbow,'dark',.03,-.14,.048,.045,.21,.025);box(elbow,'glow',-.082,-.13,.071,.019,.12,.012);cyl(elbow,'dark',0,-.01,0,.085,.085,.045);}
    else cyl(elbow,'jacket',0,-.135,0,.066,.048,.27);
    box(elbow,'dark',0,-.295,.02,.095,.105,.075);
    const leg=joint(hips,s*.108,-.06,0);legs.push(leg);cyl(leg,'cloth',0,-.21,0,.106,.077,.42);box(leg,'jacket',s*.074,-.19,.02,.065,.16,.12);box(leg,'dark',0,-.38,.072,.115,.10,.035);
    const knee=joint(leg,0,-.4,0);leg.userData.knee=knee;cyl(knee,'cloth',0,-.18,0,.076,.051,.36);box(knee,'dark',0,-.36,.045,.13,.19,.26);box(knee,'metal',0,-.443,.045,.14,.025,.27);
  }
  const sockets={};for(const [name,parent,x,y,z]of [['backL',chest,-.15,.24,-.23],['backR',chest,.15,.24,-.23],['heelL',legs[0].userData.knee,0,-.29,-.11],['heelR',legs[1].userData.knee,0,-.29,-.11]]){sockets[name]=joint(parent,x,y,z);box(sockets[name],'metal',0,0,0,.11,.14,.09);box(sockets[name],'glow',0,0,-.052,.065,.08,.024);}
  const fins=[];for(const sign of [-1,1]){const hinge=joint(chest,sign*.17,.22,-.19);fins.push(hinge);box(hinge,'metal',sign*.15,0,0,.32,.075,.13);box(hinge,'edge',sign*.28,.02,.03,.14,.035,.4);box(hinge,'glow',sign*.28,.045,.03,.09,.012,.32);}
  const original=Object.fromEntries(Object.entries(mat).map(([key,m])=>[key,m.color.getHex()]));
  const hair=head.children.slice(3),attachments={};
  const joints={head,chest,hips,armL:arms[0],armR:arms[1]};
  for(const [id,parts]of Object.entries(CAST_MESHES)){
    attachments[id]=parts.map(part=>{
      const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(part.positions,3));geometry.setIndex(part.indices);geometry.computeVertexNormals();
      const mesh=new THREE.Mesh(geometry,mat[part.material]);mesh.name=part.name;mesh.castShadow=true;mesh.receiveShadow=true;mesh.visible=false;joints[part.joint].add(mesh);return mesh;
    });
  }
  let characterId='kai';
  function setVariant(id){characterId=normalizeCast(id);const palette=characterId==='rift'?{jacket:0x647366,cloth:0x414c47,edge:0xc6bd8b}:characterId==='forge'?{jacket:0x4b5051,cloth:0x333a3c,edge:0xb98c52,metal:0x7c8584,glow:0xf1c384}:{};
    for(const [key,color]of Object.entries(original))mat[key].color.setHex(palette[key]??color);
    for(const h of hair)h.visible=characterId==='kai';for(const [key,list]of Object.entries(attachments))for(const mesh of list)mesh.visible=key===characterId;
  }
  const contact=document.createElement('canvas');contact.width=64;contact.height=64;const ctx=contact.getContext('2d'),gradient=ctx.createRadialGradient(32,32,3,32,32,32);gradient.addColorStop(0,'rgba(20,32,37,.45)');gradient.addColorStop(1,'rgba(20,32,37,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(1.35,1.35),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(contact),transparent:true,opacity:.45,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.016;scene.add(shadow);
  let facing=0,phase=0;const lerp=(a,b,k)=>a+(b-a)*k;
  function update(p,dt){const motion=suitMotion(p),moving=motion.speed>.6,run=motion.run,flight=motion.flight,wall=!!p.wall,slide=p.crouched,dash=p.dash>0;phase+=dt*motion.hz*Math.PI*2;if(moving){const target=Math.atan2(p.vx,p.vz);facing+=Math.atan2(Math.sin(target-facing),Math.cos(target-facing))*Math.min(1,dt*14);}else facing+=Math.atan2(Math.sin(p.yaw-facing),Math.cos(p.yaw-facing))*Math.min(1,dt*4);
    root.position.set(p.x,p.y,p.z);root.rotation.y=facing;body.position.y=slide?-.43:(run?Math.abs(Math.sin(phase))*.055:Math.sin(phase*.5)*.008);body.rotation.x=lerp(body.rotation.x,flight?.15+Math.min(.38,motion.speed/100):slide?-.35:dash?.95:run?.18:0,Math.min(1,dt*12));body.rotation.z=lerp(body.rotation.z,wall?.25:0,Math.min(1,dt*12));
    for(let i=0;i<2;i++){fins[i].rotation.y=lerp(fins[i].rotation.y,flight?(i?-.4:.4):(i?-1.4:1.4),Math.min(1,dt*9));fins[i].scale.x=lerp(fins[i].scale.x,flight?1:.25,Math.min(1,dt*9));}
    hips.rotation.x=slide?-.65:0;chest.rotation.x=slide?.45:0;head.rotation.x=dash?-.5:0;
    for(let i=0;i<2;i++){const wave=Math.sin(phase+i*Math.PI);legs[i].rotation.x=flight?-.18:p.mantle?(i===0?-1.1:-.4):slide?(i===0?-1.35:-.3):run?wave*.95:!p.grounded?(-.4+i*.5):0;legs[i].userData.knee.rotation.x=flight?.45:slide?(i===0?.25:1.7):run?Math.max(0,-wave)*1.35:!p.grounded?.55:0;arms[i].rotation.x=flight?.35:p.mantle?2.5:slide?-.8:dash?2.6:wall?wave*.9:run?-wave*.85:-.07;arms[i].rotation.z=flight?(i===0?-.28:.28):wall?(i===0?-1: .45):!p.grounded&&!dash?(i===0?-.55:.55):(i===0?-.08:.08);arms[i].userData.elbow.rotation.x=run?-.85:dash?-.2:-.25;}
    shadow.position.set(p.x,Math.max(.016,p.grounded?p.y+.015:.016),p.z);shadow.scale.setScalar(Math.max(.3,1-p.y*.025));shadow.material.opacity=Math.max(.03,.2-p.y*.01);
  }
  let triangles=0;root.traverse(o=>{if(o.isMesh&&!o.name.startsWith('rift_')&&!o.name.startsWith('forge_'))triangles+=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3;});
  return {root,update,setVariant,socket(name,target=new THREE.Vector3()){root.updateMatrixWorld(true);return sockets[name].getWorldPosition(target);},get phase(){return phase;},get gait(){return {phase,left:legs[0].rotation.x,right:legs[1].rotation.x,fin:fins[0].scale.x};},get facing(){return facing;},get characterId(){return characterId;},get triangles(){return triangles+ (CAST_MESHES[characterId]||[]).reduce((n,p)=>n+p.indices.length/3,0);}};
}
