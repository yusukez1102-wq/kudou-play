import {environmentEnabled,SUSPENSION_REASON} from './environment-policy.js';
import {hash,LIMITS,NAMES} from './experience-core.js';
export const EVENT_IDS=[13,14,15,16,17,18,19,20,21,22,23,24].filter(environmentEnabled);
export const SITE_IDS=[25,27,28,29,30,31,32,33,34,35,37,38,39,40,41,42,43,45].filter(environmentEnabled);
export const GOALS={13:'歩獣の胴体へ近づいて、10秒追いかける',14:'落下光を追い、着弾後15秒以内に核へ到達',15:'嵐の中で上昇気流に乗り、高度を20m上げる',16:'蛇行するドローンの3m以内へ追いつく',17:'走る列車へ着地し、5秒乗り続ける',18:'空中の5リングを順番に通過',19:'崩れる橋の入口から出口まで走破',20:'追跡者から距離を保ち20秒逃げる',21:'近づく3つの波を跳び越える',22:'低重力域の上空にある結晶へ到達',23:'浮遊島の下段から頂上の祠へ登る',24:'NPCに近づくと開始。500m先の旗へ先着',25:'高所の展望台へ登り、3秒景色を見る',27:'壁蹴りまたはグラップル後、隠し入口の奥へ',28:'毎回変わる足場迷宮の出口へ60秒以内に到達',29:'巨大な中空ホールの内部を通り、屋上へ',30:'稀な逆さの光柱の中心へ到達',31:'高速で光る欠片を回収（20m/s以上）',32:'空に続く踏み石を辿り、終端の庭へ',33:'遺跡の3つの刻印を読み取る',34:'移動する街へ乗り、車上の中庭へ',35:'珍しい岩のアーチをくぐり地形を記録',37:'25m/s以上で中央を通り、可動ブロックを吹き飛ばす',38:'25m/s以上で割れる壁を突き抜ける',39:'最初の柱に触れ、崩れる回廊の出口へ',40:'上下する3つの足場を乗り継ぐ',41:'接触スイッチで橋を開き、出口へ渡る',42:'風の柱へ入り、上の観測点へ',43:'25m/s以上で水面を30m走り抜ける',45:'巨木に近づき、伸びた枝の上へ',50:'この端末の区間記録に挑戦（オンライン未接続）',51:'突然現れる3地点を順番に通過',52:'現在地から400m先までタイムアタック',53:'追跡AIから30秒逃げ続ける',54:'移動対象へ接近して捕獲',60:'ランダムな2〜4km先の目的地へ到達'};
export const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const add=(e,type,pos,size,color=0x7a9b9a,extra={})=>{const n={id:e.uid+':'+e.nodes.length,type,pos:[...pos],home:[...pos],size,color,solid:type==='box',...extra};e.nodes.push(n);return n;};
const block=(e,pos,size,color,extra)=>add(e,'box',pos,size,color,extra);
const mark=(e,pos,extra={})=>add(e,'beacon',pos,[1,1,1],0x8ef5d7,{solid:false,marker:true,...extra});
export function encounterRecipe(id,at,seed=23023,serial=0,ground=()=>0){
 if(!environmentEnabled(id))return {id,suspended:true,goal:SUSPENSION_REASON,nodes:[]};
 const uid=`exp:${id}:${seed}:${serial}`,angle=hash(seed,serial)*Math.PI*2,dir=[Math.sin(angle),0,Math.cos(angle)],origin=[at[0]+dir[0]*120,0,at[2]+dir[2]*120];origin[1]=ground(origin[0],origin[2])+8;
 const e={id,uid,seed,serial,origin,dir,age:0,phase:'discovered',progress:0,goal:GOALS[id],nodes:[],deadline:id===60?900:id===29||id===34?240:90,entered:false,touched:[],reward:100+id*5,rarity:id===30?'極稀':id===27||id===32?'希少':'通常'};
 const P=(x,y,z)=>[origin[0]+x,origin[1]+y,origin[2]+z],B=(x,y,z,w,h,d,col,extra)=>block(e,P(x,y,z),[w,h,d],col,extra),M=(x,y,z,extra)=>mark(e,P(x,y,z),extra);
 e.entry=P(0,2,-40);e.target=P(0,3,50);
 if(id===13){e.target=null;e.deadline=90;}
 if(id===14){add(e,'meteor',P(0,110,0),[3,3,3],0xffaf69,{moving:true});M(0,2,0);e.target=P(0,2,0);}
 if(id===15){add(e,'storm',P(0,18,0),[24,38,24],0x70d9ee);e.target=P(0,42,0);M(0,42,0);}
 if([16,54].includes(id)){add(e,'drone',P(0,12,0),[3,1.4,3],0xffbd7c,{moving:true,solid:true,actor:true});e.target=P(0,12,0);}
 if(id===17){for(let i=0;i<3;i++){B(0,3,i*20,9,6,18,0x557c83,{moving:true,vehicle:true});B(0,6.2,i*20,9.3,.4,18.3,0xd8c394,{moving:true,vehicle:true,detail:true});for(const x of [-4.6,4.6])for(const z of [-6,6])add(e,'wheel',P(x,0,i*20+z),[1.2,1.2,1.2],0x263e49,{moving:true,detail:true});}e.target=null;}
 if(id===18){for(let i=0;i<5;i++)add(e,'ring',P(Math.sin(i)*8,15+i*7,i*32),[4,4,1],0x8ef5d7,{marker:true,index:i});e.target=e.nodes[0].pos;}
 if([19,39].includes(id)){for(let i=0;i<8;i++){B(0,0,i*13,12,2,14,0x859994,{collapse:true,index:i});B(-7,8,i*13,2,16,2,0x657f80,{collapse:true,index:i,detail:true});}M(0,3,-5,{start:true});M(0,3,98,{finish:true});e.entry=P(0,3,-5);e.target=P(0,3,98);}
 if([20,53].includes(id)){add(e,'pursuer',P(0,4,-55),[3,5.5,3],0xe4a17e,{moving:true,solid:true,actor:true});e.target=null;}
 if(id===21){B(0,-2,30,100,2,240,0x75918e);for(let i=0;i<3;i++)add(e,'wave',P(0,-.6,60+i*50),[100,.7,1],0xe9c792,{index:i,moving:true});e.entry=P(0,2,0);e.target=null;}
 if(id===22){add(e,'anomaly',P(0,15,0),[24,30,24],0xaf9cdf);B(0,0,0,30,2,30,0x576b87);M(0,28,0);e.target=P(0,28,0);}
 if(id===23){for(let i=0;i<5;i++)B(Math.sin(i*1.7)*13,i*6,i*13,22-i*2,5.5,18,0x7f9e90,{index:i});M(Math.sin(6.8)*13,31,52);e.target=P(Math.sin(6.8)*13,31,52);}
 if(id===24){add(e,'npc',P(0,2,-22),[.6,1.75,.6],0xf3d5a2,{moving:true,solid:true,actor:true});M(0,3,500);e.entry=P(0,2,-22);e.target=P(0,3,500);e.deadline=75;}
 if(id===25){for(let i=0;i<9;i++)B(-15+i*3,i*3,i*10,14,2,12,0x7e9b98);B(12,30,85,28,2,24,0xa9b7a0);M(12,33,85);e.target=P(12,33,85);}
 if(id===27){B(-8,8,0,2,16,35,0x496c78);B(8,8,0,2,16,35,0x496c78);B(0,16,0,18,2,35,0x688d93);B(0,-1,0,18,2,35,0x8a9d94);B(0,5,17,18,12,2,0x426374);M(0,2,8);e.entry=P(0,2,-23);e.target=P(0,2,8);}
 if(id===28){e.deadline=60;for(let i=0;i<8;i++){const x=(hash(i,serial,seed)-.5)*26,y=i%3*3;B(x,y,i*13,9,2,10,0x62888e,{index:i});if(i%3===1)B(x+6,y+5,i*13,2,10,10,0x9baf9e,{detail:true});}e.entry=P(0,4,-10);const last=e.nodes.filter(n=>n.index!==undefined).at(-1);e.target=[last.pos[0],last.pos[1]+last.size[1]/2+2,last.pos[2]];M(...e.target.map((v,i)=>v-origin[i]));}
 if(id===29){e.deadline=240;B(0,-2,20,100,4,160,0x6c8889);for(const x of [-50,50])B(x,42,20,3,84,160,0x60808a);B(0,84,20,103,3,160,0xa6b8af);for(let i=0;i<22;i++)B(i%2?28:-28,i*3.8,-40+i*6,35,2,12,0x9bab91);M(28,86,86);e.entry=P(0,1,-65);e.target=P(28,86,86);e.landmark=true;}
 if(id===30){add(e,'inversion',P(0,25,0),[8,50,8],0xc8acec);e.target=P(0,5,0);M(0,5,0);}
 if(id===31){for(let i=0;i<5;i++)mark(e,P((hash(i,seed)-.5)*50,3,i*18),{collect:true,index:i});e.target=e.nodes[0].pos;}
 if(id===32){for(let i=0;i<14;i++)B(Math.sin(i*.65)*18,15+i*4,i*16,11,2,12,0x829fa2,{index:i});const garden=e.nodes.find(n=>n.index===13);garden.size=[24,2,24];for(const x of [-8,8]){B(Math.sin(13*.65)*18+x,72,216,1.4,8,1.4,0x617d5e,{detail:true});B(Math.sin(13*.65)*18+x,77,216,6,4,6,0x7cb68c,{detail:true});}e.entry=P(0,18,-10);e.target=P(Math.sin(13*.65)*18,70,208);M(Math.sin(13*.65)*18,70,208);}
 if(id===33){B(0,-2,0,46,4,46,0x958c70);for(let i=0;i<3;i++){B(-16+i*16,7,i%2*13,5,14,5,0xad9b75);mark(e,P(-16+i*16,3,i%2*13-4),{inscription:i});}e.target=null;}
 if(id===34){e.landmark=true;e.deadline=240;B(0,0,0,90,6,130,0x647c87,{moving:true,vehicle:true});for(const x of [-32,32])for(const z of [-40,0,40]){B(x,18,z,18,30,26,0x9eae9c,{moving:true,vehicle:true});B(x,34,z,20,2,28,0x5e8d8c,{moving:true,vehicle:true,detail:true});}B(0,5,10,16,4,18,0x9bc4a3,{moving:true,vehicle:true});M(0,9,10,{moving:true});e.entry=P(0,5,-70);e.target=P(0,9,10);}
 if(id===35){B(-15,9,0,10,18,12,0xb09d7d);B(15,9,0,10,18,12,0xb09d7d);B(0,18,0,40,6,12,0xcebc99);e.entry=P(0,1,-20);e.target=P(0,1,20);M(0,1,20);}
 if(id===37){B(0,-1,0,50,2,50,0x77978f);for(let i=0;i<8;i++){const a=i*Math.PI/4;B(Math.sin(a)*10,3,Math.cos(a)*10,2,6,2,0xabc6b7,{reactive:true});}M(0,2,0);e.target=P(0,2,0);}
 if(id===38){B(0,-1,0,22,2,80,0x77978f);B(0,5,0,16,10,1.5,0xdcb185,{breakable:true});M(0,3,8);e.entry=P(0,3,-15);e.target=P(0,3,8);}
 if(id===40){for(let i=0;i<3;i++)B(i*18,3+i*5,i*15,12,5.5,12,0x8baeb1,{moving:true,platform:true,index:i});e.target=null;}
 if(id===41){B(-20,0,0,20,6,20,0x8ca49a);B(20,0,0,20,6,20,0x8ca49a);B(0,-15,0,22,6,12,0xc1a26e,{bridge:true});mark(e,P(-20,4,0),{switch:true});M(20,4,0);e.entry=P(-20,4,0);e.target=P(20,4,0);}
 if(id===42){add(e,'wind',P(0,16,0),[12,32,12],0xa2e9d2);B(17,30,0,20,2,20,0x9dbaad);M(17,33,0);e.target=P(17,33,0);}
 if(id===43){B(0,-4,0,48,3,88,0x497b82);for(const x of [-24,24])B(x,-1,0,2,4,88,0x709c99,{detail:true});add(e,'water',P(0,0,0),[45,.3,85],0x4295ae);e.entry=P(0,1,-38);e.target=P(0,1,38);M(0,1,38);}
 if(id===45){B(0,11,0,6,22,6,0x658b70);for(let i=0;i<3;i++)B((i%2?1:-1)*9,3+i*6,0,14,2,10,0x83b381,{growth:true,index:i,detail:true});e.target=P(-9,18,0);M(-9,18,0,{moving:true});}
 if([50,51,52,60].includes(id)){const length=id===60?2000+Math.floor(hash(seed,serial)*2000):id===51?120:400;e.deadline=id===60?900:90;const count=id===51?3:1;for(let i=0;i<count;i++){const side=id===51?(hash(i,serial,seed)-.5)*70:0,x=at[0]+dir[0]*length*(i+1)/count+dir[2]*side,z=at[2]+dir[2]*length*(i+1)/count-dir[0]*side,y=ground(x,z)+2;mark(e,[x,y,z],{checkpoint:i});}e.entry=[...at];e.target=e.nodes[0].pos;}
 if(id===50){const cx=Math.floor(at[0]/512),cz=Math.floor(at[2]/512),x=cx*512+56,z=cz*512+56;e.entry=[x,ground(x,z)+2,z];e.origin=[...e.entry];e.target=[x+400,ground(x+400,z)+2,z];e.nodes[0].pos=[...e.target];e.nodes[0].home=[...e.target];}
 // Scan the entire authored footprint (and vehicle travel corridor), rather than
 // trusting the origin sample. The grid is padded by 12m vertically and 8m laterally.
 // Only these transient encounter solids move; canonical terrain is untouched.
 if(![13,20,24,50,51,52,53,60].includes(id)&&e.nodes.length){
  const relative=e.nodes.map(n=>({minX:n.home[0]-n.size[0]/2-origin[0],maxX:n.home[0]+n.size[0]/2-origin[0],minZ:n.home[2]-n.size[2]/2-origin[2],maxZ:n.home[2]+n.size[2]/2-origin[2]}));
  const bounds={minX:Math.min(-45,...relative.map(n=>n.minX))-8,maxX:Math.max(45,...relative.map(n=>n.maxX))+8,minZ:Math.min(-65,...relative.map(n=>n.minZ))-8,maxZ:Math.max(65,...relative.map(n=>n.maxZ))+8};
  if([16,17,34,54].includes(id)){bounds.minX-=60;bounds.maxX+=60;bounds.maxZ+=(id===17?17:id===34?5:id===54?18:13)*e.deadline+30;}
  let high=-Infinity,low=Infinity;const step=[16,17,34,54].includes(id)?20:8;
  for(let x=bounds.minX;x<=bounds.maxX+step;x+=step)for(let z=bounds.minZ;z<=bounds.maxZ+step;z+=step){const y=Math.max(ground(origin[0]+x,origin[2]+z),ground(origin[0]+x,origin[2]+z,'top'));high=Math.max(high,y);low=Math.min(low,y);}
  const minRelative=Math.min(-3,...e.nodes.map(n=>n.home[1]-n.size[1]/2-origin[1]));const dy=Math.max(0,high+12-origin[1]-minRelative);e.clearance={bounds,grid:step,terrainHigh:high,terrainLow:low,padding:12,verticalShift:dy};const target=e.target?[...e.target]:null;origin[1]+=dy;
  for(const n of e.nodes){n.pos[1]+=dy;n.home[1]+=dy;}e.entry[1]+=dy;if(target)e.target=[target[0],target[1]+dy,target[2]];
  // A high structure has a broad safe entry deck. The flight form is an explicit
  // way to reach elevated discoveries, while routes inside remain walkable.
  if([19,23,25,27,28,29,32,33,35,38,39,41,45].includes(id))block(e,[e.entry[0],e.entry[1]-([29,35].includes(id)?2:3),e.entry[2]],[18,2,18],0x74968e,{detail:true,entryDeck:true});
 }
 if(id===23||id===19)e.landmark=true;if(id===53){e.entry=[...at];e.origin=[...at];e.entered=true;e.phase='active';e.startedAt=0;const n=e.nodes[0];n.home=[at[0],at[1]+2,at[2]-55];n.pos=[...n.home];}
 if(id===24){const npc=e.nodes.find(n=>n.type==='npc');npc.pos[1]=ground(npc.pos[0],npc.pos[2])+.9;npc.home=[...npc.pos];e.entry=[...npc.pos];e.target[1]=ground(e.target[0],e.target[2])+2;e.nodes.find(n=>n.type==='beacon').pos=[...e.target];}
 return e;
}
export class EncounterDirector{
 constructor(seed=23023){this.seed=seed;this.serial=0;this.active=null;this.time=0;this.next=12;this.results=[];this.cleared=0;this.released=0;}
 start(id,at,ground){if(this.active||!environmentEnabled(id))return null;this.active=encounterRecipe(id,at,this.seed,this.serial++,ground);return this.active;}
 end(success,reason){const e=this.active;if(!e)return;const r={id:e.id,uid:e.uid,success,reason,time:e.age,reward:success?e.reward:0};this.results.push(r);this.results=this.results.slice(-60);this.next=this.time+LIMITS.eventGap;this.active=null;this.released++;if(success)this.cleared++;return r;}
 tick(dt,at,{enabled=true,ground=()=>0,pinned=false}={}){this.time+=dt;const e=this.active;if(e){e.age+=dt;if(e.age>e.deadline||!pinned&&distance(at,e.origin)>LIMITS.eventDistance&&e.id!==60&&e.id!==13&&e.id!==53)return this.end(false,e.age>e.deadline?'時間切れ':'エリアを離れた');return null;}if(enabled&&this.time>=this.next){const id=EVENT_IDS[Math.floor(hash(this.serial,this.seed)*EVENT_IDS.length)];this.start(id,at,ground);}return null;}
 snapshot(){return {time:this.time,next:this.next,active:this.active?{id:this.active.id,uid:this.active.uid,phase:this.active.phase,age:this.active.age,progress:this.active.progress,goal:this.active.goal,target:this.active.target,nodes:this.active.nodes.map(n=>({id:n.id,type:n.type,pos:[...n.pos],solid:n.solid,disabled:!!n.disabled})),entry:this.active.entry,origin:this.active.origin}:null,results:this.results,cleared:this.cleared,released:this.released};}
}
