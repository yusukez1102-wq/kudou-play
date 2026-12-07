// Derived UI only: existing v2/v3 records remain the source of truth.
export function resumeCue(store) {
  if (store.readonly || store.original == null) return null;
  const rows = Object.values(store.data.discoveries);
  const timestamp = row => typeof row.date==='string' ? Date.parse(row.date)||0 : 0;
  const last = rows.reduce((latest, row) => !latest || timestamp(row) >= timestamp(latest) ? row : latest, null);
  return {count: rows.length, lastTitle: last?.title || null};
}
export function discoveryTarget(row, ground) {
  const [x,,z] = row.position;
  return [x, ground(x,z), z];
}
export function navigationCue(position, target, radius=12) {
  const dx=target[0]-position[0], dz=target[2]-position[2];
  const distance=Math.hypot(dx,target[1]-position[1],dz);
  const directions=['北 ↑','北東 ↗','東 →','南東 ↘','南 ↓','南西 ↙','西 ←','北西 ↖'];
  const index=(Math.round(Math.atan2(dx,-dz)/(Math.PI/4))+8)%8;
  return {distance, arrived:distance<=radius, direction:directions[index]};
}
export function withinDiscoveryRadius(player, boxes, radius=60) {
  return boxes.some(b => Math.hypot(Math.max(b.minX-player.x,0,player.x-b.maxX),Math.max(b.minY-player.y,0,player.y-b.maxY),Math.max(b.minZ-player.z,0,player.z-b.maxZ))<radius);
}
export function knownCreatureTitle(discoveries, creature, boxes, player) {
  return creature && discoveries['species:'+creature.kind] && withinDiscoveryRadius(player,boxes) ? creature.name : '';
}
