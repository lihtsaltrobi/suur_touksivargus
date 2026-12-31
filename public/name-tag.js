// B2109: the name over a person of a story, no larger on the screen near by than it is SAME metres away; right by the camera, and far
// off where a crowd's names would lie over each other, there is none.
const SAME=11,NEAR=3.2,FAR=26
export const tagScale=d=>d<NEAR||d>FAR?0:Math.min(1,d/SAME)
export function tagAt(tag,d){
  const k=tagScale(d),base=tag.userData.full??=tag.scale.clone()
  tag.visible=k>0;if(k)tag.scale.copy(base).multiplyScalar(k)
}
