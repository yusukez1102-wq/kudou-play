// Angle bands leave room for numerical noise near curved support boundaries.
export const WALK_ENTER=Math.cos(50*Math.PI/180);
export const WALK_STAY=Math.cos(53*Math.PI/180);
export const WALL_ENTER=Math.cos(57*Math.PI/180);
export const WALL_STAY=Math.cos(54*Math.PI/180);
export const walkable=(normal,supported=false)=>(normal?.[1]??1)>=(supported?WALK_STAY:WALK_ENTER);
export const wallable=(normal,continuing=false)=>Math.abs(normal?.[1]??0)<=(continuing?WALL_STAY:WALL_ENTER);
