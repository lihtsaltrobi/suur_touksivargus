// B1924: an advert stands where it is seen: no crown of a tree in its picture, and at most one of its two faces with a
// tree close in front. Pure, for ads.js and ad-sites-rules.js; the trees are those grove.js has planted in the tile.

// Of a tree 6 m tall and of width 1 (tools/blender/trees.py): how wide its crown is and how high it begins, metres.
export const crowns={broadleaf:[2.36,2.7],birch:[2.02,1.45],spruce:[1.81,.5],pine:[2.41,3.9],linden:[1.93,2.2],maple:[2.38,2.4],
  oak:[3.05,1.95],rowan:[1.94,2.35],willow:[2.72,1.15]}
// The crowns of a tile: [x, z, radius, its foot over the ground]. trunks: [x, z, width, kind, y, height] (grove.js).
export const crownsOf=t=>(t.g?.userData?.trunks||[]).map(([x,z,width,kind,,height])=>{
  const [r,low]=crowns[kind]||crowns.broadleaf
  return [x,z,r*width,low*height/6]
})
const AHEAD=10 // metres in front of a face
// s: {x, z, a, w: its width, top: of the picture over the ground}. views: where people look at it from, [[x, z], …];
// without them only the crowns in the picture count.
export function hidden(list,{x,z,a,w,top},views=[]){
  const c=Math.cos(a),s=Math.sin(a),half=w/2
  const near=list.filter(q=>q[3]<top&&Math.abs(q[0]-x)<AHEAD+8&&Math.abs(q[1]-z)<AHEAD+8)
  if(!near.length)return false
  // From the crown's middle to the picture's nearest point.
  if(near.some(([u,v,r])=>{const dx=u-x,dz=v-z;return Math.hypot(Math.max(0,Math.abs(dx*c-dz*s)-half),dx*s+dz*c)<r+.3}))return true
  // A crown over the middle of the picture as seen from there.
  return views.length>0&&views.every(([u,v])=>{
    const l=Math.hypot(u-x,v-z)||1,dx=(u-x)/l,dz=(v-z)/l
    return near.some(([p,q,r])=>{const on=(p-x)*dx+(q-z)*dz;return on>0&&on<AHEAD&&Math.abs((q-z)*dx-(p-x)*dz)<r})
  })
}
// The middle of the street either way of the place cx, cz on it, where traffic first reads a board.
export const viewsAlong=(cx,cz,dx,dz,far=24)=>[[cx+dx*far,cz+dz*far],[cx-dx*far,cz-dz*far]]
