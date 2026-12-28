// B2162: the big map's ground, drawn off the page's thread so that opening and dragging the map cost no long picture.
// In: {want:[tile…],ratio}: what is in sight now, the nearest first; it takes the place of the list before.
// Out: {key,ratio,picture} (an ImageBitmap, handed over) or {key,ratio,failed:true}; {names,list} the street names of a square.
import {grounds} from './map-ground.js'
import {SIZE} from './map-ground-rules.js'

const canvas=new OffscreenCanvas(SIZE,SIZE)
const get=path=>fetch(path).then(r=>r.ok?r.json():null)
const ground=grounds({get,canvas,names:(names,list)=>self.postMessage({names,list})})
let want=[],ratio=1,busy=false
async function work(){
  if(busy)return;busy=true
  while(want.length){
    const tile=want.shift(),at=ratio;let picture=null
    try{if(await ground.draw(tile,at))picture=canvas.transferToImageBitmap()}catch(e){console.warn('Map:',e.message)}
    self.postMessage(picture?{key:tile.key,ratio:at,picture}:{key:tile.key,ratio:at,failed:true},picture?[picture]:[])
    await new Promise(go=>setTimeout(go)) // a newer list may have come
  }
  busy=false
}
self.onmessage=({data:m})=>{want=m.want;ratio=m.ratio;work()}
