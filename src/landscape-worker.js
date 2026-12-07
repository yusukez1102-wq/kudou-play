import {plantHome,GROVE_CELL} from './giant-plants.js';
import {objects} from './continuum-field.js';
import {objectParts} from './biome-objects.js';
// The far worker authors the exact same deterministic placements as collision.
self.onmessage=({data:q})=>{const rows=[],tile=q.tile||256;if(!q.plantsOnly)for(let a=0;a<4;a++)for(let b=0;b<4;b++)for(const r of objects(q.tx*4+a,q.tz*4+b,q.seed))rows.push({...r,partsNormalized:true,parts:objectParts(r).filter(p=>(p.solid||Math.max(...p.s)>3)&&Math.max(...p.s)>=1.5)});if(q.plantsOnly)for(let a=Math.floor(q.tx*tile/GROVE_CELL)-1;a<=Math.floor((q.tx+1)*tile/GROVE_CELL);a++)for(let b=Math.floor(q.tz*tile/GROVE_CELL)-1;b<=Math.floor((q.tz+1)*tile/GROVE_CELL);b++){const r=plantHome(a,b,q.seed);if(r&&Math.floor(r.x/tile)===q.tx&&Math.floor(r.z/tile)===q.tz)rows.push({...r,partsNormalized:true,parts:objectParts(r).filter(p=>p.solid)});}self.postMessage({...q,rows});};
