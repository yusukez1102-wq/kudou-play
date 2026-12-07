export const CAST=Object.freeze([
 Object.freeze({id:'kai',name:'KAI',label:'機構腕のランナー',accent:'#9eecdd'}),
 Object.freeze({id:'rift',name:'RIFT',label:'フードとスプリットコート',accent:'#b8d0ae'}),
 Object.freeze({id:'forge',name:'FORGE',label:'ヘルメットと作業装甲',accent:'#edbd83'})
]);
export const CAST_KEY='kudou.character.v1';
export const normalizeCast=id=>CAST.some(c=>c.id===id)?id:'kai';
export function loadCast(storage){try{return normalizeCast(storage.getItem(CAST_KEY));}catch{return 'kai';}}
export function saveCast(storage,id){if(normalizeCast(id)!==id)return false;try{storage.setItem(CAST_KEY,id);return true;}catch{return false;}}
// Real-time UI state. It never mutates player/skill state or owns simulation time.
export class CastWheel{
 constructor(){this.cancel();}
 cancel(){this.held=false;this.active=false;this.elapsed=0;this.x=0;this.y=0;this.selected=null;}
 press(){if(this.held)return;this.cancel();this.held=true;}
 update(realDt){if(this.held){this.elapsed+=Math.max(0,realDt);this.active=this.elapsed>=.15;}}
 move(dx,dy){if(!this.active||!Number.isFinite(dx)||!Number.isFinite(dy))return;this.x+=dx;this.y+=dy;const r=Math.hypot(this.x,this.y);if(r>145){this.x*=145/r;this.y*=145/r;}this.selected=r<30?null:Math.floor(((Math.atan2(this.y,this.x)+Math.PI/2+Math.PI/3+Math.PI*2)%(Math.PI*2))/(Math.PI*2/3));}
 release(){const id=this.active&&this.selected!==null?CAST[this.selected].id:null;this.cancel();return id;}
 get scale(){return this.active ? .18 : 1;}
 snapshot(){return {held:this.held,active:this.active,selected:this.selected,x:this.x,y:this.y,scale:this.scale};}
}
