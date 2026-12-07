import {CAMERA} from './view.js';
export const SENSITIVITY=Object.freeze({min:.25,max:3,default:1,key:'kudou.sensitivity.v1'});
export function validSensitivity(value){return typeof value==='number'&&Number.isFinite(value)&&value>=SENSITIVITY.min&&value<=SENSITIVITY.max;}
export function loadSensitivity(storage){try{const value=JSON.parse(storage.getItem(SENSITIVITY.key));return validSensitivity(value)?value:1;}catch{return 1;}}
export function saveSensitivity(storage,value){if(!validSensitivity(value))return false;try{storage.setItem(SENSITIVITY.key,JSON.stringify(value));return true;}catch{return false;}}
export function lookDelta(pixels,multiplier){return Math.max(-12,Math.min(12,pixels))*CAMERA.sensitivity*multiplier;}
