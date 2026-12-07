// Relative pointer movement stays inside the existing pointer lock.
// Selection and time are transient; skins remain a separate saved setting.
export class FormWheel {
 constructor(){this.cancel();}
 cancel(){this.held=false;this.x=0;this.y=0;this.selected=null;}
 press(){if(!this.held){this.cancel();this.held=true;}}
 move(dx,dy){if(!this.held||!Number.isFinite(dx)||!Number.isFinite(dy))return;this.x+=dx;this.y+=dy;const r=Math.hypot(this.x,this.y);if(r>120){this.x*=120/r;this.y*=120/r;}this.selected=Math.hypot(this.x,this.y)<28?null:this.x<0?'walk':'flight';}
 release(){const result=this.held?this.selected:null;this.cancel();return result;}
 get scale(){return this.held?.18:1;}
 snapshot(){return {held:this.held,selected:this.selected,x:this.x,y:this.y,scale:this.scale};}
}
