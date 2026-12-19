// B1618: a soft dark pad on the ground under everything that stands on the street, so nothing floats: the shade a
// post, a bench, a bin or a shelter casts right at its foot, which the sun's shadow map leaves out far off and in the
// shade. One pad a solid of a thing (thing-rules.js: posts and slabs, props-rules.js), and one for each pole that is
// not a thing (traffic lights, crossing signs). A pad is dark at its foot and fades out over `fade` metres; all of a
// tile's pads are one mesh (contact-pads.js), one draw call a tile. Pure, for contact-pads.js and the tests.

// How dark a pad is at its foot (alpha) by what stands there, and how far it fades out (metres).
export const PADS={dark:{lamp:.42,sign:.36,stop:.36,pole:.38,bench:.4,bin:.45,bollard:.4,shelter:.32,adBig:.36,adSmall:.36},fallback:.34,fade:.38,most:.7,segments:10}
// The pads of a list of things ({kind, solids:[{x,z,w,d,a}]}) and loose poles ([x,z,r]):
// [{x,z,w,d,a,round,dark}] w,d the footprint the pad is darkest over (a round one: w its diameter).
export function padsOf(things=[],poles=[]){
  const out=[]
  for(const q of things){
    const dark=PADS.dark[q.kind]
    if(dark==null)continue // loose things (cones, boxes) are moved about
    for(const b of q.solids||[]){
      const w=Math.min(b.w||0,8),d=Math.min(b.d||0,8)
      if(!(w>0&&d>0))continue
      const round=Math.abs(w-d)<.05&&w<.9
      out.push({x:b.x,z:b.z,w,d,a:b.a||0,round,dark})
    }
  }
  for(const [x,z,r=.12] of poles)out.push({x,z,w:2*r,d:2*r,a:0,round:true,dark:PADS.dark.pole})
  return out
}
// The triangles of one pad in its own frame: points [u,v,alpha] (u across, v along, turned by a) and faces.
// A round pad: a ring at its foot (the post's edge) at full dark round its middle, then a ring PADS.fade further out
// at none. A box: the footprint at full dark and a frame round it fading out.
export function padShape(p){
  const fade=PADS.fade,pts=[],faces=[]
  if(p.round){
    const n=PADS.segments,r=p.w/2
    pts.push([0,0,p.dark])
    for(let i=0;i<n;i++){const t=i/n*Math.PI*2;pts.push([Math.cos(t)*r,Math.sin(t)*r,p.dark])}
    for(let i=0;i<n;i++){const t=i/n*Math.PI*2;pts.push([Math.cos(t)*(r+fade),Math.sin(t)*(r+fade),0])}
    for(let i=0;i<n;i++){
      const j=(i+1)%n
      faces.push(0,1+i,1+j)
      faces.push(1+i,1+n+i,1+n+j,1+i,1+n+j,1+j)
    }
  }else{
    const w=p.w/2,d=p.d/2,W=w+fade,D=d+fade
    for(const [u,v] of [[-w,-d],[w,-d],[w,d],[-w,d]])pts.push([u,v,p.dark])
    for(const [u,v] of [[-W,-D],[W,-D],[W,D],[-W,D]])pts.push([u,v,0])
    faces.push(0,1,2,0,2,3)
    for(let i=0;i<4;i++){const j=(i+1)%4;faces.push(i,4+i,4+j,i,4+j,j)}
  }
  // Turned as a three.js group turned by a: local (u,v) to world (x+u cos a+v sin a, z-u sin a+v cos a).
  const c=Math.cos(p.a),s=Math.sin(p.a)
  return {points:pts.map(([u,v,k])=>[p.x+u*c+v*s,p.z-u*s+v*c,Math.min(PADS.most,k)]),faces}
}
