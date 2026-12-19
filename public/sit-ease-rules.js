// B1162 (M094): sitting down on a bench or a train seat and getting up again go over about a third of a second
// instead of snapping: the legs fold and unfold, the hips go down and up, the torso leans forward half way, as one
// does. sync.js poses a sitter at once (legs 1.53, shins -1.52, arms .5, hips -.73); sit-ease.js mixes that with
// the standing or walking pose by the weight here. Pure rules for sit-ease.js.
export const takes=.42,lean=.38
export const seated={leg:1.53,shin:-1.52,arm:.5,hips:-.73}
// The weight of the seated pose, eased towards 1 while sitting and 0 while not, takes seconds the whole way.
export const toward=(s,sitting,dt)=>Math.max(0,Math.min(1,s+(sitting?1:-1)*dt/takes))
// Smooth in and out.
export const shape=s=>s*s*(3-2*s)
// The hips' height over the figure's place at weight s: sitting the place is the seat, drop metres over where it
// stood, so standing there is -drop; getting up the place is already the ground, so the seat is drop over it.
export function hips(s,sitting,drop){
  const k=shape(s)
  return sitting?-drop*(1-k)+seated.hips*k:(drop+seated.hips)*k
}
// Lays the mix on joints j posed for this frame: sitting (sync.js has posed it seated) or not (standing, walking).
export function mix(j,body,s,sitting,drop=0){
  if(!j?.legs||s<=0||s>=1)return
  const k=shape(s)
  for(let i=0;i<2;i++){
    const from=sitting?0:j.legs[i].rotation.x,fs=sitting?0:j.shins[i].rotation.x,fa=sitting?0:j.arms[i].rotation.x
    j.legs[i].rotation.x=from+(seated.leg-from)*k
    j.shins[i].rotation.x=fs+(seated.shin-fs)*k
    j.arms[i].rotation.x=fa+(seated.arm-fa)*k
  }
  if(body)body.position.y=hips(s,sitting,drop)
  if(j.body)j.body.rotation.x-=lean*Math.sin(Math.PI*k)
}
