// Physical holds survive the form selector. Only pause/focus loss clears them.
// Tap edges are consumed once by the fixed-step simulation, even during slow time.
export class ControlInput {
  constructor(){this.clear();}
  clear(){this.keys={};this.edges={};}
  down(code,repeat=false){if(repeat||this.keys[code])return;this.keys[code]=true;this.edges[code]=true;}
  up(code){delete this.keys[code];}
  sample(){
    const k=this.keys,e=this.edges;this.edges={};
    return {forward:(k.KeyW?1:0)-(k.KeyS?1:0),right:(k.KeyD?1:0)-(k.KeyA?1:0),
      descend:!!(k.ControlLeft||k.ControlRight||k.KeyC),jump:!!(e.Space||k.Space),
      shift:!!(e.ShiftLeft||e.ShiftRight||k.ShiftLeft||k.ShiftRight),grapple:!!(e.KeyF||k.KeyF),grapplePressed:!!e.KeyF};
  }
}
