import {basisAlong,IDENTITY} from './solid-shapes.js';
export const PLANT_SCALE=5;
export const PLANTS=[
 {kind:'canopy',name:'板根大葉樹'}, {kind:'sequoia',name:'階層セコイア'},
 {kind:'baobab',name:'貯水バオバブ'}, {kind:'mangrove',name:'高脚マングローブ'},
 {kind:'willow',name:'垂枝ヤナギ'}, {kind:'cypress',name:'尖塔イトスギ'},
 {kind:'palm',name:'扇葉パーム'}, {kind:'umbrella',name:'傘冠アカシア'},
 {kind:'fernTree',name:'巻葉ヘゴ'}, {kind:'spiral',name:'螺旋葉樹'}
];
export function plantParts(r){
 const p=[],h=r.height,wood=0x655844,leaf=0x527c4b;
 const E=(c,s,color=wood,basis=IDENTITY,solid=true)=>p.push({shape:'sphere',c,s,color,basis,solid});
 const beam=(a,b,rad,col=wood)=>E(a.map((v,i)=>(v+b[i])/2),[rad,Math.hypot(...a.map((v,i)=>v-b[i]))/2+rad*.3,rad],col,basisAlong(a,b));
 const polar=(a,rad,y)=>[Math.cos(a)*rad,y,Math.sin(a)*rad];
 const crown=(a,rad,y,s,col=leaf)=>E(polar(a,rad,y),s,col);
 const roots=(n,reach,top=4,rad=1.5)=>{for(let i=0;i<n;i++)beam(polar(i*6.28/n,1,top),polar(i*6.28/n,reach,-1),rad);};
 if(r.kind==='sequoia'){
  beam([0,0,0],[0,h*.98,0],3.6);roots(8,13,9,1.7);
  for(let j=0;j<7;j++){const y=h*(.3+j*.105),reach=16-j*1.6;for(let i=0;i<5;i++){const a=i*6.28/5+j*.6;beam([0,y-2,0],polar(a,reach,y),.7);crown(a,reach*.68,y,[reach*.6,2.6,reach*.6],j%2?0x3e694b:0x5f8550);}}
 }else if(r.kind==='baobab'){
  E([0,h*.29,0],[9,h*.3,7]);roots(5,15,6,2.4);
  for(let i=0;i<6;i++){const a=i*6.28/6;beam(polar(a,4,h*.4),polar(a,12,h*.78),2.4);beam(polar(a,12,h*.78),polar(a,16,h*.9),1.5);crown(a,13,h*.93,[8,4,7],0x6a8b52);}
 }else if(r.kind==='mangrove'){
  roots(9,19,h*.36,1.3);beam([0,h*.26,0],[0,h*.85,0],3);
  for(let i=0;i<5;i++){const a=i*6.28/5;beam([0,h*.63,0],polar(a,12,h*.83),1.2);crown(a,10,h*.87,[10,4,9],0x4f8165);}
 }else if(r.kind==='willow'){
  beam([0,0,0],[3,h*.78,0],3.2);roots(5,13,4,1.2);
  for(let i=0;i<9;i++){const a=i*6.28/9;beam([2,h*.65,0],polar(a,13,h*.87),1.2);crown(a,12,h*.86,[7,2.5,7],0x7a9957);for(let j=0;j<3;j++){const b=a+(j-1)*.12;beam(polar(b,14,h*.83),polar(b,17,h*(.36+j*.1)),.48,0x63844e);}}
 }else if(r.kind==='cypress'){
  beam([0,0,0],[0,h,0],2.6);roots(6,10,5,1.2);
  for(let i=0;i<7;i++)E([Math.sin(i)*1.5,h*(.26+i*.105),Math.cos(i)],[(10-i*.9),h*.15,(8-i*.65)],i%2?0x416b54:0x598363);
 }else if(r.kind==='palm'){
  for(let i=0;i<8;i++){beam([i*.5,h*i/8,0],[(i+1)*.5,h*(i+1)/8,0],2-i*.08);E([i*.5,h*i/8,0],[2.2,.4,2.2],0x9a8a60);}
  roots(7,10,2,1);for(let i=0;i<9;i++){const a=i*6.28/9;const start=[4,h,0],mid=polar(a,10,h+4),end=polar(a,21,h-6);beam(start,mid,.7);beam(mid,end,.6);E(mid,[4,1,12],0x648c4b,basisAlong([mid[0],mid[1]-1,mid[2]],mid)); // broad leaf fans
   E(polar(a,14,h),[3,1,10],0x6e9652,[Math.sin(a),0,-Math.cos(a),0,1,0,Math.cos(a),0,Math.sin(a)]);}
 }else if(r.kind==='umbrella'){
  beam([0,0,0],[-2,h*.55,0],3.4);roots(6,14,5,1.4);
  for(let i=0;i<7;i++){const a=i*6.28/7;beam([-2,h*.45,0],polar(a,14,h*.82),1.5);crown(a,11,h*.87,[12,2.8,10],0x7c9655);}
 }else if(r.kind==='fernTree'){
  beam([0,0,0],[0,h*.78,0],2.2);roots(7,9,2,1);
  for(let i=0;i<8;i++){const a=i*6.28/8;beam([0,h*.75,0],polar(a,18,h*.9),.8);for(let j=1;j<=5;j++){const reach=j*3,y=h*(.8+j*.02);for(const side of [-1,1]){const c=polar(a+side*.19,reach,y);E(c,[2,.6,4.5],0x729e57,[Math.sin(a),0,-Math.cos(a),0,1,0,Math.cos(a),0,Math.sin(a)]);}}beam(polar(a,18,h*.9),polar(a,16,h*.98),.7);}
 }else if(r.kind==='spiral'){
  roots(6,13,4,1.4);for(let j=0;j<12;j++){const a=j*.75,y=h*(j+1)/13;beam(polar(a-.75,2,y-h/13),polar(a,2,y),2.5);const end=polar(a,15,y+2);beam(polar(a,2,y),end,.9);E(end,[4,1,9],j%2?0x7b8f61:0x4e8065,[Math.sin(a),0,-Math.cos(a),0,1,0,Math.cos(a),0,Math.sin(a)]);}
 }
 return p.map(a=>({...a,c:a.c.map(v=>v*(r.scale??PLANT_SCALE)),s:a.s.map(v=>v*(r.scale??PLANT_SCALE))}));
}
