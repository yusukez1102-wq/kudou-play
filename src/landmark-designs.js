// Each design has a distinct load path, footprint and circulation void.
export function expandedLandmark(h,add){
 const B=(c,s,col,solid=true)=>add('box',c,s,col,solid),E=(c,s,col,solid=true)=>add('sphere',c,s,col,solid),C=(c,s,col)=>add('round',c,s,col);
 const stone=0xc6ab7a,steel=0x7d9899,leaf=0x6d9257;
 switch(h.kind){
 case 5: // Civic rotunda: open ring of columns and elevated assembly crown.
  for(let i=0;i<16;i++){const a=i*Math.PI/8,x=Math.cos(a)*52,z=Math.sin(a)*52;C([x,110,z],[7,220,7],0xb3bfae);B([x,225,z],[20,10,20],steel);}
  C([0,272,0],[48,85,48],0x73958d);E([0,318,0],[55,19,55],steel);for(let i=0;i<24;i++){const a=i*Math.PI/12;B([Math.cos(a)*49,270,Math.sin(a)*49],[2,60,2],0xc0c5ad);}C([0,27,0],[32,54,32],steel);break;
 case 6: // Railway station: crossed raised concourses and an open undercroft.
  for(const x of [-48,48])for(const z of [-48,48])B([x,140,z],[13,280,13],steel);
  B([0,195,0],[145,15,36],steel);B([0,283,0],[36,15,145],0xadb6a6);
  for(let i=-5;i<=5;i++){B([i*13,211,0],[8,14,35],0x466571);B([0,299,i*13],[35,14,8],0x42636a);}B([0,350,0],[24,120,24],steel);break;
 case 7: // Observatory with spiral observation landings and optical dome.
  C([0,175,0],[24,350,24],steel);E([0,370,0],[55,44,55],0x718f92);C([0,368,0],[57,8,57],0xc1c4ad);
  for(let i=0;i<24;i++){const a=i*.34;B([Math.cos(a)*32,35+i*13,Math.sin(a)*32],[18,3,18],steel);}B([40,140,0],[18,230,25],0x4e7175);break;
 case 8: // Terraced housing with alternating roof gardens.
  for(let i=0;i<8;i++){const x=i%2?16:-16,w=120-i*10;B([x,22+i*43,0],[w,42,95-i*7],0xa5b5a0);B([x,44+i*43,0],[w+3,3,98-i*7],leaf);}B([0,375,0],[18,62,30],0xd0cfb4);break;
 case 9: // Cooling towers: a hyperboloid shell with open support legs.
  for(const x of [-38,38]){for(let i=0;i<18;i++){const y=42+i*18,r=24+18*((i-8)/10)**2;C([x,y,0],[r,19,r],i%3?0x93a7a4:0x657f80);}for(let j=0;j<8;j++){const a=j*Math.PI/4;B([x+Math.cos(a)*32,20,Math.sin(a)*32],[5,40,5],steel);}}break;
 case 10: // Mine headframe: a clear shaft within a braced open gantry.
  for(const x of [-42,42])for(const z of [-32,32])B([x,205,z],[10,410,10],steel);
  for(let y=60;y<400;y+=65){B([0,y,0],[94,7,75],0xb2ac80);for(const z of [-32,32]){B([-22,y+15,z],[5,35,5],steel);B([22,y+45,z],[5,35,5],steel);}}
  for(const x of [-23,23])C([x,443,0],[27,16,27],0x9c987c);B([0,375,0],[110,18,90],steel);break;
 case 11: // Drydock: slipway between long halls, two portal cranes.
  for(const x of [-58,58]){B([x,70,0],[30,140,150],0x617b83);for(let z=-60;z<=60;z+=24)B([x,145,z],[34,10,14],steel);}
  for(const z of [-58,58]){for(const x of [-58,58])B([x,170,z],[8,340,8],steel);B([0,335,z],[125,14,12],0xb9ab75);}B([0,7,0],[60,14,150],0x4c646c);break;
 case 12: // Fractionating columns, linked by pipe and service galleries.
  for(let i=0;i<5;i++){const x=-56+i*28,ht=270+(i%3)*85;C([x,ht/2,0],[11,ht,11],steel);E([x,ht,0],[11,9,11],0xc2b993);for(let y=40;y<ht;y+=40){C([x,y,0],[15,3,15],0x506b73);B([x,y,18],[20,3,12],0xa1aa91);}}
  for(const z of [-38,38]){B([0,80,z],[138,7,10],0xb7ab7d);for(const x of [-60,60])B([x,40,z],[5,80,5],steel);}break;
 case 13: // Hypostyle temple leaves a processional passage through its centre.
  for(const side of [-1,1])for(let i=0;i<6;i++){const z=-60+i*24;C([side*48,130,z],[9,260,9],stone);B([side*48,265,z],[26,10,27],0xe1c28b);}
  for(const x of [-48,48])B([x,285,0],[28,30,155],0xa78051);for(const z of [-62,62])B([0,323,z],[118,25,18],stone);break;
 case 14: // Caravan fortress: corner keeps, courtyard, an open entrance gate.
  for(const x of [-53,53])for(const z of [-53,53]){B([x,140,z],[38,280,38],0xb49365);for(const dx of [-12,0,12])B([x+dx,286,z],[6,12,38],stone);}
  for(const x of [-58,58])B([x,60,0],[18,120,105],stone);B([0,60,-58],[105,120,18],stone);
  for(const x of [-38,38])B([x,65,58],[30,130,18],stone);B([0,145,58],[110,30,20],0xdac394);B([0,322,-53],[24,75,24],0x92714b);break;
 case 15: // Astronomy gate: tapering obelisks frame a suspended solar lens.
  for(const x of [-48,48])for(let i=0;i<12;i++)B([x,17+i*30,0],[38-i*1.9,30,44-i*2.2],i%3?stone:0xa58053);
  B([0,285,0],[100,12,16],0xd6b882);E([0,345,0],[25,25,7],0xddc69a);B([0,20,0],[135,8,70],stone);break;
 case 16: // Fungal cathedral: gilled vaulted caps on clustered stems.
  for(const [x,z,ht]of [[-36,-20,370],[36,-12,310],[0,40,430]]){E([x,ht/2,z],[14,ht/2,14],0x78836d);E([x,ht,z],[60,24,60],0x849a68);for(let j=0;j<12;j++){const a=j*Math.PI/6;E([x+Math.cos(a)*28,ht-14,z+Math.sin(a)*28],[2,2,29],0xb8b68a,false);}}break;
 case 17: // Woven root gateway: interlaced arches supporting a heavy canopy.
  for(const side of [-1,1])for(let i=0;i<12;i++){const t=i/11,x=side*(62-42*Math.sin(t*Math.PI/2)),y=t*355;E([x,y,Math.sin(t*7)*12],[13,25,16],i%2?0x5c7050:0x788458);}
  E([0,365,0],[65,30,45],0x5c8653);for(let i=0;i<6;i++)E([-50+i*20,400,0],[25,22,35],leaf);break;
 case 18: // Tree fern: broad helically staggered, rideable fronds.
  E([0,215,0],[22,235,22],0x647857);for(let i=0;i<18;i++){const a=i*.73;add('sphere',[Math.cos(a)*32,55+i*22,Math.sin(a)*32],[10,3,44],i%2?leaf:0x527d49,true,[Math.cos(a),0,-Math.sin(a),0,1,0,Math.sin(a),0,Math.cos(a)]);}break;
 case 19: // Lotus lake: radial bridge stems carry overlapping leaf basins.
  for(let i=0;i<7;i++){const a=i*Math.PI*2/7,x=Math.cos(a)*44,z=Math.sin(a)*44;E([x/2,185,z/2],[9,195,9],0x5d7b56);E([x,370+(i%2)*22,z],[47,8,47],i%2?leaf:0x91aa6e);}E([0,445,0],[19,32,19],0xc5bf82);break;
 }
}
export function landmarkDetail(h,parts,add){
 const B=(c,s,col,solid=true)=>add('box',c,s,col,solid);
 if(h.kind===6){for(let i=-5;i<=5;i++){B([i*13,183,0],[2,14,36],0x4e6971);B([0,271,i*13],[36,14,2],0x4e6971);}for(const x of [-48,48])for(const z of [-48,48])B([x,187,z],[21,8,21],0xb1bba5);}
 if(h.kind===8)for(let i=0;i<8;i++){const x=i%2?16:-16,w=120-i*10,d=95-i*7,y=22+i*43;for(const side of [-1,1]){B([x,y+5,side*(d/2+.15)],[w*.86,9,.3],0x365b67,false);B([x,y-6,side*(d/2+1.2)],[w*.91,2,3],0x829984);for(let k=-2;k<=2;k++)B([x+k*w/6,y+5,side*(d/2+.4)],[.8,12,.8],0xbbc4ab);}}
 if(h.kind===9)for(const x of [-38,38]){for(let j=0;j<12;j++){const a=j*Math.PI/6;for(let i=1;i<17;i++){const r=24+18*((i-8)/10)**2;B([x+Math.cos(a)*r,42+i*18,Math.sin(a)*r],[1.8,19,1.8],0xb0b9a5);}}for(const z of [-30,30])B([x,48,z],[8,12,12],0x4d737c);}
 if(h.kind===13)for(const x of [-48,48])for(const z of [-62,62])B([x,305,z],[14,40,14],0xc9aa7c);

 if(h.kind===0||h.kind===1||h.kind>=5&&h.kind<=15){
  const main=parts.filter(a=>a.shape==='box'&&a.s[1]>35&&a.s[0]>20&&a.s[2]>20);
  for(const a of main){const [x,y,z]=a.c,[w,ht,d]=a.s;for(let yy=y-ht/2+12;yy<y+ht/2-4;yy+=18)for(const side of [-1,1]){B([x,yy,z+side*(d/2+.5)],[w*.88,.7,1],0x526b70);B([x+side*(w/2+.5),yy,z],[1,.7,d*.88],0x526b70);}
  for(const side of [-1,1])for(const t of [-.30,0,.30]){B([x+w*t,y,z+side*(d/2+.25)],[.8,ht,1],0xc1c5ae);B([x+side*(w/2+.25),y,z+d*t],[1,ht,.8],0xc1c5ae);}}
 }else if(h.kind===2){for(let i=1;i<25;i++){const w=216-i*7.6;for(const side of [-1,1])for(let k=-2;k<=2;k++){B([k*w/6,i*10+5,side*(w/2+.1)],[.45,8,.35],0x977449,false);B([side*(w/2+.1),i*10+5,k*w/6],[.35,8,.45],0x977449,false);}}}
 else if(h.theme===3||h.kind===3){for(let i=0;i<12;i++){const a=i*Math.PI/6;add('sphere',[Math.cos(a)*22,220,Math.sin(a)*22],[2,190,2],0x88906a,false);}}
}
