// B987: pure math for the minimap and the big M map (map-view.js), so node tests can import it.
// Zoom runs from all of Estonia (.0025) to 11. Factor 0 resets it to the street view (4).
export const scaled=(zoom,f)=>f?Math.max(.0025,Math.min(11,zoom*f)):4
// A pointer offset in CSS pixels on a canvas shown client pixels wide, in canvas pixels from its centre.
export const fromCentre=(offset,size,client)=>offset*size/client-size/2
// World metres per CSS pixel of drag on the 960 px wide big map.
export const panStep=(client,zoom)=>960/client/zoom
// How far the view centre moves so the point u canvas pixels from the centre stays under the pointer.
export const wheelShift=(u,old,zoom)=>u/old-u/zoom
// The legend row (venue index) under canvas pixel x,y on the big map, or -1. Hidden below zoom .2.
export function legendRow(x,y,zoom,count){
  const i=Math.floor((y-58)/27)
  return zoom>=.2&&x>15&&x<285&&y>58&&i<count?i:-1
}
// The N badge on the minimap rim, in percent, pulled in at the bottom to leave room for the street name.
export function northBadge(angle){
  const radius=48-16*Math.max(0,-Math.cos(angle))**3
  return {left:50+radius*Math.sin(angle),top:50-radius*Math.cos(angle)}
}
