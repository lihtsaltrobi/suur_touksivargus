// B1780: the chosen view distance, on foot and in a vehicle, kept in the browser; two fingers on the screen pinch it.
import {clampZoom,wheelZoom,pinchZoom,easeZoom,readZoom} from './camera-zoom-rules.js'
const storeKey='viewZoom'
let want={foot:1,ride:1}
try{want=readZoom(localStorage.getItem(storeKey))}catch{}
const now={foot:want.foot,ride:want.ride}
const save=()=>{try{localStorage.setItem(storeKey,JSON.stringify(want))}catch{}}
export const zoomState=()=>({want:{...want},now:{...now}})
export function setZoom(where,k){want[where]=clampZoom(k);save()}
export function wheelView(where,deltaY,mode){setZoom(where,wheelZoom(want[where],deltaY,mode))}
export function pinchView(where,before,after){want[where]=pinchZoom(want[where],before,after)}
export const pinchDone=save
// view.js asks once a frame: the factor on the camera's distance for where the player is now.
export function viewZoom(where,dt){now[where]=easeZoom(now[where],want[where],dt);return now[where]}
