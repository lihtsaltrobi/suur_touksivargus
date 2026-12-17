// Pure geometry for the round minimap, so node tests can import it (hud.js touches the DOM).
// B1397: the compass heading a camera looks along, from its matrix: 0 is north (-z), as p.a counts it.
// Straight down or up has no heading of its own, so there the top of the picture counts.
export function viewHeading(m){
  const level=Math.hypot(m[8],m[10])>.05,up=m[9]>0?1:-1
  return level?Math.atan2(m[8],m[10]):Math.atan2(-up*m[4],-up*m[6])
}

// Match the canvas rotation for the terrain, leaving all lettering upright.
export function projection(x,z,scale,width,height,angle){
  const c=Math.cos(angle)*scale,s=Math.sin(angle)*scale
  return {
    X:(a,b)=>width/2+(a-x)*c-(b-z)*s,
    Y:(a,b)=>height/2+(a-x)*s+(b-z)*c
  }
}
export const short=(s,n=10)=>s.length>n?s.slice(0,n-1)+'…':s
export const metres=d=>d<995?Math.round(d/10)*10+' m':(d/1000).toFixed(1)+' km'
// Unit direction from the centre towards a world offset, written into out to avoid allocations.
export function bearing(dx,dz,out){const d=Math.hypot(dx,dz)||1;out.ux=dx/d;out.uz=dz/d;return out}
// Centre of a w×h label for a rim marker at radius r0 on the bearing: one row inside the marker and shifted
// sideways (and near the poles further down) only as far as needed for the whole box to fit in radius r.
export function beside(ux,uz,r0,r,w,h,out){
  const y=Math.sign(uz)*Math.min(Math.abs(uz)*(r0-h/2-16),Math.sqrt(Math.max(0,r*r-w*w/4))-h/2)
  const c=Math.sqrt(Math.max(0,r*r-(Math.abs(y)+h/2)**2))
  out.x=Math.max(w/2-c,Math.min(c-w/2,ux*r0));out.y=y;return out
}
// Boxes are [x,y,w,h] centres in a flat reusable array of n boxes. Returns the y nearest to y whose box
// overlaps none of them (one row up or down at a time), or y itself when nothing fits.
export function fit(boxes,n,x,y,w,h){
  for(let k=0;k<7;k++){
    const yy=y+(k&1?1:-1)*Math.ceil(k/2)*(h+2)
    let free=true
    for(let i=0;i<n*4&&free;i+=4)free=Math.abs(boxes[i]-x)*2>=boxes[i+2]+w||Math.abs(boxes[i+1]-yy)*2>=boxes[i+3]+h
    if(free)return yy
  }
  return y
}
// Offset (x,y) from the centre of a rectangle with half sizes a and b, pulled in onto its rim
// when it lies outside. inside reports whether it was already within.
export function rim(x,y,a,b,out){
  const f=Math.min(1,a/(Math.abs(x)||1e-9),b/(Math.abs(y)||1e-9))
  out.x=x*f;out.y=y*f;out.inside=f===1;return out
}
