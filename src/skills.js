// One catalogue drives equipment, descriptions and physics resource policy.
const skill=(id,name,mode,cooldown,airUses,description)=>Object.freeze({id,name,mode,cooldown,airUses,description});
export const SKILLS=Object.freeze([
 skill('double','二段跳躍','press',.25,1,'空中で押す：上向き9.2m/s。空中1回、着地で回復。'),
 skill('evadeLeft','左回避','press',.9,0,'押す：左へ強く踏み込む。左右で待ち時間0.9秒を共有。'),
 skill('evadeRight','右回避','press',.9,0,'押す：右へ強く踏み込む。前進を保ち、上限付近では横へ速度配分。'),
 skill('charge','溜め跳躍','hold',1.1,0,'接地で長押し→離す：0.18〜0.8秒溜めて高く跳ぶ。離す前の他技能で取消。'),
 skill('grapple','グラップル','toggle',0,0,'押す：慣性を保ち照準の壁へ牽引。WASDで振り、再押下で解除。130m・最長1.4秒・再使用待ちなし。'),
 skill('burst','前方バースト','press',1.4,1,'押す：水平前方へ12m/s加速、0.22秒保持。空中1回、着地で回復。'),
 skill('backstep','後方ステップ','press',1.2,1,'押す：後方へ20m/s切り返す。0.18秒。空中1回、着地で回復。'),
 skill('wallClimb','壁昇り','hold',2,1,'空中の壁際で長押し：6m/sで上昇（建物は最大0.9秒、歩獣は接触中継続）。離す・壁切れ・天井で終了。'),
 skill('glide','滑空','hold',2.2,1,'空中で長押し：最大1.8秒、落下を3m/sまでに抑え旋回。離すと終了。'),
 skill('brake','エアブレーキ','hold',1.1,1,'空中で長押し：最大0.8秒、水平だけ急減速し狭い着地点を狙う。'),
 skill('redirect','方向転換','press',1.5,1,'空中で押す：WASD方向（無入力は視点前方）へ水平速度を向け直す。'),
 skill('wallKick','ウォールブースト','press',1.2,1,'空中の壁際で押す：壁から斜め上へ強く離脱。空中1回、壁蹴りと別枠。'),
 skill('longJump','ロングジャンプ','press',1.5,0,'接地・走行4m/s以上で押す：前方30m/s以上＋低い跳躍で距離を伸ばす。'),
 skill('sprint','オーバーラン','hold',2.5,0,'接地で長押し：最大1.5秒、地上で34m/sへ加速。離す・跳ぶと終了。'),
 skill('hover','滞空','hold',2.5,1,'空中で長押し：最大0.65秒、鉛直速度を止め水平の勢いを保つ。離すと落下。')
]);
export const BY_ID=Object.freeze(Object.fromEntries(SKILLS.map(s=>[s.id,s])));
export const DEFAULT_LOADOUT=Object.freeze({q:'evadeLeft',e:'grapple'});
export const LOADOUT_KEY='kudou.loadout.v2';
const aliases={double_jump:'double',doubleJump:'double',sidestepLeft:'evadeLeft',sidestepRight:'evadeRight',leftEvade:'evadeLeft',rightEvade:'evadeRight',chargeJump:'charge',grappling:'grapple'};
export function normalizeLoadout(value){
 const source=value?.slots||value||{};
 const pick=(key)=>{const raw=source[key]??source[key.toUpperCase()]??source['Key'+key.toUpperCase()],id=typeof raw==='string'?(Object.hasOwn(aliases,raw)?aliases[raw]:raw):null;return Object.hasOwn(BY_ID,id)?id:DEFAULT_LOADOUT[key];};
 return {q:pick('q'),e:pick('e')}; // removed dive/unknown IDs migrate independently
}
export function loadLoadout(storage){try{const raw=storage.getItem(LOADOUT_KEY)??storage.getItem('kudou.loadout.v1')??storage.getItem('kudou.skills.v1');return normalizeLoadout(JSON.parse(raw));}catch{return {...DEFAULT_LOADOUT};}}
export function saveLoadout(storage,value){try{storage.setItem(LOADOUT_KEY,JSON.stringify({version:2,slots:normalizeLoadout(value)}));return true;}catch{return false;}}
export const resourceKey=id=>id==='evadeLeft'||id==='evadeRight'?'evade':id;
