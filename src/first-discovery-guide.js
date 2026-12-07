const ASCENT = 'E長押しで右の飛行を選び、Eを離す。Spaceで上昇。';
export const START_GUIDE = '初めての発見：歩獣の胴体は上空。' + ASCENT;
const NEAR_GUIDE = '歩獣の足元に到着。胴体は上空。' + ASCENT;
const NEAR_IN_FLIGHT = '歩獣の胴体へ。Spaceで上昇。';

export function updateFirstDiscoveryGuide(element, {active, discovered, position, bodyCenter, ground, flight}) {
  let text = '';
  if (active && !discovered) {
    let nearBelow = false;
    if (bodyCenter) {
      // Both the world-space body and the player include the same origin offset.
      const [x, y, z] = bodyCenter;
      const horizontal = Math.hypot(x - position[0], z - position[2]);
      const heightAboveGround = y - ground(x, z);
      nearBelow = y - position[1] > 5 && horizontal <= heightAboveGround;
    }
    text = nearBelow ? (flight ? NEAR_IN_FLIGHT : NEAR_GUIDE) : (flight ? '' : START_GUIDE);
  }
  if (element.textContent !== text) element.textContent = text;
  element.hidden = !text;
}
