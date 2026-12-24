// B1982: the canvases that pictures for the graphics card are painted on (house walls, street names, posters).
// Each took its memory three times over: the browser painted it on the graphics card, copied it from there into the
// texture and kept both, about 130 MB of canvases in the city and as much again for the copying. paper() is painted by the
// processor instead, and brief() gives its memory back as soon as the texture has it. It is painted again only when
// it is needed anew: when the browser has taken the graphics away (main.js), all the pictures go there once more.
// Not for a canvas that is read, drawn from or painted on later (a health bar, the map).
const live=new Set()
let sweep=64
export function paper(width,height){
  const c=document.createElement('canvas')
  if(width)c.width=width
  if(height)c.height=height
  c.getContext('2d',{willReadFrequently:true}) // the first call decides who paints it
  return c
}
// maps: the textures of one painting; paint() paints all their canvases again, which have their old size and are blank.
export function brief(maps,paint){
  const q={paint,parts:maps.map(map=>({canvas:map.image,width:map.image.width,height:map.image.height}))}
  maps.forEach((map,i)=>{
    const {canvas}=q.parts[i]
    map.userData.painting=q // lives as long as its texture
    // three.js calls it when the texture has the picture, mipmaps and all.
    map.onUpdate=()=>{canvas.width=canvas.height=0}
  })
  live.add(new WeakRef(maps[0]))
  if(live.size>sweep){for(const r of live)if(!r.deref())live.delete(r);sweep=Math.max(64,2*live.size)}
  return maps[0]
}
export function refill(){
  for(const r of live){
    const q=r.deref()?.userData.painting
    if(!q){live.delete(r);continue}
    if(q.parts.every(p=>p.canvas.width===p.width))continue
    for(const p of q.parts){p.canvas.width=p.width;p.canvas.height=p.height}
    q.paint()
  }
}
