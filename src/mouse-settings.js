// Independent axis preferences. Loading is read-only; the first successful edit
// writes v2 and leaves the legacy key available for recovery/older builds.
export const MOUSE_SENSITIVITY=Object.freeze({min:.25,max:3,default:1,key:'kudou.sensitivity.v2',legacyKey:'kudou.sensitivity.v1'});
export const defaultMouseSensitivity=()=>({x:1,y:1});
export function validAxisSensitivity(value){return typeof value==='number'&&Number.isFinite(value)&&value>=MOUSE_SENSITIVITY.min&&value<=MOUSE_SENSITIVITY.max;}
function readStoredMouseSensitivity(storage){
  const raw=storage.getItem(MOUSE_SENSITIVITY.key);
  if(raw!==null){
    const value=JSON.parse(raw);
    return value?.version===2?{x:value.x,y:value.y}:null;
  }
  const rawLegacy=storage.getItem(MOUSE_SENSITIVITY.legacyKey);
  if(rawLegacy===null)return defaultMouseSensitivity();
  const legacy=JSON.parse(rawLegacy);
  return validAxisSensitivity(legacy)?{x:legacy,y:legacy}:null;
}
export function loadMouseSensitivity(storage){
  try{
    const value=readStoredMouseSensitivity(storage);
    return {x:validAxisSensitivity(value?.x)?value.x:1,y:validAxisSensitivity(value?.y)?value.y:1};
  }catch{return defaultMouseSensitivity();}
}
export function saveMouseSensitivity(storage,value){
  if(!value||!validAxisSensitivity(value.x)||!validAxisSensitivity(value.y))return false;
  try{storage.setItem(MOUSE_SENSITIVITY.key,JSON.stringify({version:2,x:value.x,y:value.y}));return true;}catch{return false;}
}
export function saveMouseSensitivityAxis(storage,axis,value){
  if((axis!=='x'&&axis!=='y')||!validAxisSensitivity(value))return null;
  try{
    // Display defaults are provisional. A partial edit needs a stored opposite axis.
    const current=readStoredMouseSensitivity(storage);
    if(!current)return null;
    const next={...current,[axis]:value};
    return saveMouseSensitivity(storage,next)?next:null;
  }catch{return null;}
}
