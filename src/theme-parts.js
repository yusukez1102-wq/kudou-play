// Theme-specific pieces stay within the placement envelope; routes face the road.
export function themeParts(r,add){
 const B=(c,s,col,solid=true)=>add('box',c,s,col,solid),E=(c,s,col,solid=true)=>add('sphere',c,s,col,solid),C=(c,s,col)=>add('round',c,s,col),h=r.height;
 if(['arcade','cafe','workshop','rowhouse'].includes(r.kind)){
  const ht=r.kind==='arcade'?h*.75:r.kind==='cafe'?4.5:r.kind==='workshop'?6.5:h;
  B([0,ht/2,-1],[7,ht,5],0xaeb7a1);B([0,ht+.3,0],[8,.6,8],0x788c80);
  if(r.kind==='arcade'){for(const x of [-3,0,3])B([x,ht*.35,3],[.6,ht*.7,.6],0xc5c7af);B([0,ht*.72,3],[7,1,1],0x6e9695);}
  if(r.kind==='cafe'){B([0,3,3],[8,.3,2],0x9a795a);for(const x of [-2,2]){C([x,.6,3],[.65,1.2,.65],0x6c8581);B([x,1.3,3],[1.8,.2,1.1],0xb5b495);}}
  if(r.kind==='workshop'){for(let i=0;i<3;i++)B([-2.4+i*2.4,ht+1,-1],[2.2,1.2,6],i%2?0xb4bba1:0x607e83);B([0,1.5,1.6],[4,3,.2],0x3d5b65,false);C([2,ht+1,-1],[.5,2,.5],0x849996);}
  if(r.kind==='rowhouse'){for(let i=0;i<5;i++)B([0,ht+i*.35,-1],[7.8-i*1.2,.4,6],0x68756b);}if(r.kind==='rowhouse')for(const x of [-2.3,0,2.3]){B([x,1.1,1.55],[1.1,2.2,.15],0x425e66,false);B([x,ht*.5,2],[1.8,.3,1],0x9eaa98);}
  for(let y=4;y<ht;y+=3)for(const side of [-1,1]){B([side*3.55,y,-1],[.12,1.4,2.8],0x3d5e68,false);B([0,y,-3.56],[4.8,1.4,.12],0x3d5e68,false);}return true;
 }
 if(['pipeRack','substation','container'].includes(r.kind)){
  if(r.kind==='pipeRack'){for(const x of [-4,4])for(const z of [-3,3])B([x,3,z],[.45,6,.45],0x6e8889);for(const y of [2,5]){B([0,y,0],[9,.4,7],0x839997);for(const x of [-2,0,2])E([x,y+.5,0],[.4,.4,4],0xb0b8a5);}}
  if(r.kind==='substation'){B([0,.4,0],[9,.8,8],0x6e827c);for(const x of [-2,2]){B([x,2,0],[2.5,3,3.5],0x71928f);for(const z of [-1,1]){C([x,4,z],[.3,1,.3],0xc0c7ac);for(let i=0;i<4;i++)C([x,3.7+i*.22,z],[.5,.12,.5],0x657d77);}}}
  if(r.kind==='container'){for(let i=0;i<2;i++){B([0,1.3+i*2.6,i?1:0],[8,2.6,3.4],i?0xa39972:0x597f85);for(let x=-3.6;x<4;x+=.65)for(const z of [-1.72,1.72])B([x,1.3+i*2.6,z+(i?1:0)],[.1,2.4,.08],0xa9b2a0,false);}}return true;
 }
 if(['hoodoo','ruin','cairn'].includes(r.kind)){
  if(r.kind==='hoodoo'){for(let i=0;i<6;i++)C([Math.sin(i)*.4,h*(i+.5)/6,0],[2.8-i*.26,h/6+.1,2.8-i*.26],i%2?0xc5a16e:0x987754);E([0,h,0],[3.3,1,2.9],0xd4b784);}
  if(r.kind==='ruin'){for(const x of [-3,3]){B([x,3.5,0],[1.2,7,1.4],0xb1946e);B([x,7.3,0],[2,.6,2],0xd1b386);}B([0,7.8,0],[7,1,1.6],0xc3a173);}
  if(r.kind==='cairn')for(let i=0;i<5;i++)E([Math.sin(i)*.15,.4+i*.62,0],[2-i*.33,.45,1.5-i*.24],i%2?0xb18c64:0xccad7f);return true;
 }
 if(['deadwood','branchTree','cedar','rootTower'].includes(r.kind)){
  C([0,h/2,0],[.9,h,.9],0x647350);for(let i=0;i<4;i++){const y=h*(.3+i*.18),a=i*2.4;E([Math.cos(a)*1.3,y,Math.sin(a)*1.3],[1.8,r.kind==='cedar'?1:.5,1.8],r.kind==='deadwood'?0x78806a:0x527d49);}
  if(r.kind==='rootTower')for(let i=0;i<5;i++){const a=i*6.28/5;E([Math.cos(a)*1.5,1.3,Math.sin(a)*1.5],[1,1.5,1],0x697454);}return true;
 }
 if(['deadwood','branchTree','cedar','rootTower'].includes(r.kind)){
  C([0,h/2,0],[.9,h,.9],0x647350);for(let i=0;i<4;i++){const y=h*(.3+i*.18),a=i*2.4;E([Math.cos(a)*1.3,y,Math.sin(a)*1.3],[1.8,r.kind==='cedar'?1:.5,1.8],r.kind==='deadwood'?0x78806a:0x527d49);}
  if(r.kind==='rootTower')for(let i=0;i<5;i++){const a=i*6.28/5;E([Math.cos(a)*1.5,1.3,Math.sin(a)*1.5],[1,1.5,1],0x697454);}return true;
 }
 if(['mushroom','nurseLog','rootFan','sapling'].includes(r.kind)){
  if(r.kind==='mushroom')for(const [x,z,k]of [[0,0,1],[-1.5,.6,.6],[1.3,1,.45]]){E([x,h*k*.45,z],[.3,h*k*.5,.3],0xa4aa80);E([x,h*k,z],[1.5*k,.4*k,1.5*k],0x73966a);for(let i=-1;i<=1;i++)B([x+i*.4,h*k-.25,z],[.07,.15,1.5*k],0xc0c4a1,false);}
  if(r.kind==='nurseLog'){E([0,.6,0],[2.5,.65,1.1],0x697459);for(let x=-2;x<=2;x+=.7)E([x,1,0],[.35,.13,.8],0x80945d,false);}
  if(r.kind==='rootFan')for(let i=0;i<7;i++){const a=i*Math.PI*2/7;E([Math.cos(a)*1.3,.6,Math.sin(a)*1.3],[.5,.6,1.5],0x586d4a);}
  if(r.kind==='sapling'){C([0,h*.45,0],[.32,h*.9,.32],0x697b54);for(let i=0;i<5;i++){const a=i*2.4;E([Math.cos(a),h*(.5+i*.10),Math.sin(a)],[1.3,.25,1.3],0x729653);}}return true;
 }
 return false;
}
