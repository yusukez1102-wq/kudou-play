import {objectParts} from './biome-objects.js';
import {objects,vertexValues} from './continuum-field.js';
import {terrainGeometry,roadGeometry} from './continuum-mesh.js';
function pack(g){const a={};for(const name of ['position','normal','color'])a[name]=g.attributes[name].array;if(g.index)a.index=g.index.array;g.dispose();return a;}
self.onmessage=e=>{const {cx,cz,seed,key}=e.data,t=performance.now(),terrain=pack(terrainGeometry(cx,cz)),road=pack(roadGeometry(cx,cz,seed)),field=new Float64Array(65*65*3);for(let z=0;z<=64;z++)for(let x=0;x<=64;x++)field.set(vertexValues(cx*64+x,cz*64+z),(z*65+x)*3);const transfer=[...Object.values(terrain),...Object.values(road),field].map(a=>a.buffer);const rows=objects(cx,cz,seed).map(r=>({...r,partsNormalized:true,parts:objectParts(r)}));self.postMessage({key,cx,cz,terrain,road,field,rows,buildMs:performance.now()-t},transfer);};
