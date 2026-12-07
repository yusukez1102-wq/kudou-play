// The game treats a browser-initiated unlock differently from an explicit stop.
export const keyboardLookKeys=new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown']);
export function pointerTransition(mode,event,{visible=true,replay=false}={}){
  if(event==='stop'||!visible||replay)return 'paused';
  if(event==='start')return 'pending';
  if(event==='locked')return mode==='paused'?'paused':'mouse';
  if((event==='rejected'&&mode==='pending')||(event==='unlocked'&&mode==='mouse'))return 'keyboard';
  return mode;
}
export function keyboardLookDelta(held,dt){
  const safeDt=Math.max(0,Math.min(Number.isFinite(dt)?dt:0,.05));
  return [
    (Number(held.has('ArrowLeft'))-Number(held.has('ArrowRight')))*1.9*safeDt,
    (Number(held.has('ArrowUp'))-Number(held.has('ArrowDown')))*1.35*safeDt
  ];
}
