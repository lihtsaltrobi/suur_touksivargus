// B987: pure math for the minimap and the big M map (map-view.js), so node tests can import it.
// Zoom runs from all of Estonia (.0007 on a phone) to 11. Factor 0 is the street view (4).
export const scaled=(zoom,f)=>f?Math.max(.0007,Math.min(11,zoom*f)):4
// A pointer offset on a canvas of this size, from its centre.
export const fromCentre=(offset,size)=>offset-size/2
// World metres per CSS pixel of drag on the big map.
export const panStep=zoom=>1/zoom
// How far the view centre moves so the point u canvas pixels from the centre stays under the pointer.
export const wheelShift=(u,old,zoom)=>u/old-u/zoom
// Where a mark at u,v stands: there, or, out of sight, on the edge of the w × h map (in px from it) towards it: {u,v,out,turn}.
export function edgeOf(u,v,w,h,room){
  const a=u-w/2,b=v-h/2,f=Math.min(1,(w/2-room)/(Math.abs(a)||1e-9),(h/2-room)/(Math.abs(b)||1e-9)),out=u<0||v<0||u>w||v>h
  return {u:out?w/2+a*f:u,v:out?h/2+b*f:v,out,turn:Math.atan2(b,a)}
}
// The N badge on the minimap rim, in percent, pulled in at the bottom to leave room for the street name.
export function northBadge(angle){
  const radius=48-16*Math.max(0,-Math.cos(angle))**3
  return {left:50+radius*Math.sin(angle),top:50-radius*Math.cos(angle)}
}
