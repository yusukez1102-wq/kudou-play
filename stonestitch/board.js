(function(root){
 "use strict";
 // # is solid wall, . stable, ~ collapses after you leave, x missing,
 // + matching stone cache. S/G are safe even after repeated visits.
 const patterns=[
  {grid:["#########","#..~+####","S~x..~x.G","#.#x..###","#########"],stone:1},
  {grid:["#########","##.+.####","S.x~.xx.G","##~x..~.#","#########"],stone:2},
  {grid:["#########","#..~+~###","S~x..xx.G","###x..x.#","#########"],stone:2},
  {grid:["####.####","##.x.+###","S.xx~.x.G","#..~.#x.#","#########"],stone:2},
  {grid:["#########","#x.+.~###","S~x.~xx.G","##.x.x~.#","#########"],stone:2},
  {grid:["#########","##..x+###","S~x.xxx.G","#~x...~.#","#########"],stone:2},
  {grid:["#########","#..~x+###","S~xx.xx.G","###.~xx.#","#########"],stone:3},
  {grid:["#########","#x.+x.###","S~xx.~x.G","#.~x~xx.#","#########"],stone:2}
 ];
 const chapters=[["ひびの門","Fissure Gate"],["欠けた水路","Broken Aqueduct"],["石の階段","Stone Stair"],["崩れる桟橋","Falling Pier"],["落石の庭","Rubble Yard"],["干上がった窪地","Dry Basin"],["砂の淵","Sand Verge"],["深い継ぎ目","Deep Seam"],["逆さの回廊","Turned Gallery"],["砕けた岸","Shattered Bank"],["石留めの間","Brace Room"],["途切れた柱廊","Lost Colonnade"],["礫の波","Scree Wave"],["最後の決壊","Final Breach"],["朝の石壁","Morning Wall"],["橋守の門","Mason’s Gate"]];
 const W=9,H=5;
 const stages=chapters.map(([ja,en],i)=>{
  const p=patterns[i%8];
  let grid=i>=8?p.grid.map(a=>[...a].reverse().join("")):p.grid.slice();
  if(i%3===2)grid=grid.reverse();
  const map=Array.from(grid.join(""));
  return {ja,en,map,stone:p.stone,start:map.indexOf("S"),goal:map.indexOf("G")};
 });
 const adjacent=(a,b)=>Math.abs(a%W-b%W)+Math.abs((a/W|0)-(b/W|0))===1;
 const neighbors=a=>[a-W,a+W,a-1,a+1].filter(b=>b>=0&&b<W*H&&adjacent(a,b));
 const bit=i=>1n<<BigInt(i);
 const setup=s=>({at:s.start,stones:s.stone,broken:0n,fixed:0n,picked:0n});
 function kind(s,m,i){
  if(m.fixed&bit(i))return ".";
  if(m.broken&bit(i))return "x";
  if(m.picked&bit(i))return ".";
  return s.map[i];
 }
 // A repair stabilizes a gap (or proactively braces a crumbling tile), without moving.
 // Only departing a currently unbraced weak tile causes it to become a gap.
 function act(s,m,i,repair){
  if(!neighbors(m.at).includes(i))return null;
  const t=kind(s,m,i);
  if(repair)return m.stones>0&&(t==="x"||t==="~")?{...m,stones:m.stones-1,fixed:m.fixed|bit(i)}:null;
  if(t==="#"||t==="x")return null;
  return {...m,at:i,broken:kind(s,m,m.at)==="~"?m.broken|bit(m.at):m.broken,picked:t==="+"?m.picked|bit(i):m.picked,stones:m.stones+(t==="+"?1:0)};
 }
 function solve(s,initial=setup(s)){
  const hash=m=>[m.at,m.stones,m.broken,m.fixed,m.picked].join("/");
  const q=[[initial,[]]],seen=new Set([hash(initial)]);
  for(let n=0;n<q.length;n++){
   const [m,path]=q[n];if(m.at===s.goal)return {path,states:seen.size};
   for(const i of neighbors(m.at))for(const repair of [false,true]){
    const next=act(s,m,i,repair);if(!next)continue;
    const k=hash(next);if(seen.has(k))continue;
    seen.add(k);q.push([next,[...path,{i,repair}]]);
   }
  }
  return {path:null,states:seen.size};
 }
 const api={stages,W,H,adjacent,neighbors,setup,kind,act,solve};
 if(typeof module==="object"&&module.exports)module.exports=api;
 else root.Stonestitch=api;
})(globalThis);
