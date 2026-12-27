// B1982: the canvases that pictures for the graphics card are painted on (house walls, street names, posters).
// Each took its memory three times over: the browser painted it on the graphics card, copied it from there into the
// texture and kept both, about 130 MB of canvases in the city and as much again for the copying. paper() is painted by the
// processor instead, and brief() gives its memory back as soon as the texture has it. It is painted again only when
// it is needed anew: when the browser has taken the graphics away (main.js), all the pictures go there once more.
// Not for a canvas that is read, drawn from or painted on later (a health bar, the map).
const live=new Set()
// B1982: what a canvas is told to draw is drawn when it is read. Between two steps of a painting: done now, not all at once at the end.
export const dry=g=>{g.getImageData(0,0,1,1)}
// A picture with letters painted before the game's font has come is painted again then. The font is here before the game starts
// (main.js), and painting it twice for nothing took as long as the first time.
export function lettered(paint){
  const f=globalThis.document?.fonts
  if(f&&!f.check?.('900 18px DM'))f.ready.then(paint)
}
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
