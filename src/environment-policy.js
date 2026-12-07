// Owner request 2026-10-27: pause floating environment generation. IDs remain
// stable so previous achievements/results do not get reassigned or erased.
export const SUSPENDED_ENVIRONMENT_IDS=Object.freeze([16,17,19,20,21,22,23,25,27,28,29,32,33,34,35,37,38,39,40,41,43,45,53,54]);
export const environmentEnabled=id=>!SUSPENDED_ENVIRONMENT_IDS.includes(Number(id));
export const SUSPENSION_REASON='休止中 · 浮遊する環境要素の生成を停止';
export const currentReplayEvents=events=>(events||[]).filter(e=>environmentEnabled(e.id));
