/* Original contours: each room is a simple path with no touching non-neighbors. */
(function (root) {
  "use strict";
  const dirs = [[0,-1],[0,1],[-1,0],[1,0]];
  const inGrid = (x,y,n) => x>=0 && y>=0 && x<n && y<n;
  const adjacent = (i,j,n) => Math.abs(i%n-j%n)+Math.abs((i/n|0)-(j/n|0))===1;
  const names=[["塩の門","Salt Gate"],["雨の回廊","Rain Gallery"],["耳鳴りの穴","Hollow Well"],["静かな祭壇","Silent Altar"],["凍った根","Frozen Roots"],["眠りの橋","Sleeping Bridge"],["風の層","Wind Seam"],["鐘の間","Bell Room"],["欠け月の跡","Crescent Scar"],["地底の浅瀬","Sunken Ford"],["黒い梢","Black Canopy"],["水晶の溜まり","Crystal Tarn"],["継ぎ目の森","Seamwood"],["古い境界","Old Border"],["星のない岸","Starless Shore"],["夜明けの裂け目","Dawn Rift"]];
  function make(n,len,seed) {
    let s=seed>>>0;
    function rand(){s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;}
    const a=[n*(n-1)+(seed % n)];
    function walk(){
      if(a.length===len)return true;
      const at=a.at(-1),x=at%n,y=at/n|0;
      const moves=dirs.map(([dx,dy])=>[x+dx,y+dy,rand()]).sort((p,q)=>p[2]-q[2]);
      for(const [nx,ny] of moves){
        const j=ny*n+nx;
        if(!inGrid(nx,ny,n)||a.includes(j)||a.slice(0,-1).some(i=>adjacent(i,j,n)))continue;
        a.push(j);if(walk())return true;a.pop();
      }
      return false;
    }
    if(!walk())throw new Error("Unsolvable route: "+seed);
    return Object.freeze(a);
  }
  const stages=Object.freeze(names.map(([ja,en],i)=>{
    const n=i<4?5:i<10?6:7, len=[7,8,8,9,9,10,10,11,11,12,12,13,13,14,14,15][i];
    return Object.freeze({n,ja,en,map:make(n,len,1234+397*i),preview:i<4?6500:i<10?7000:7500});
  }));
  const result={stages,adjacent,inGrid};
  if(typeof module==="object"&&module.exports)module.exports=result;
  else root.Emberway=Object.freeze(result);
})(globalThis);
