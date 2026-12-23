// B1293 (M237): what a feeling does to a face: brows, eyes and mouth, over the calm face each figure is made with.
// Pure numbers for face-art.js (which moves the pieces) and faces.js (which knows who feels what). In the figure's own
// metres, where a head is 27 cm wide: big enough to be read from where one talks.
export const near=28 // as the blink (eyes.js): further off every face is the calm one
// The numbers of a face, by place in the list:
// brow: the brows up · tilt: their inner ends up (radians) · wide, high: the eyes' size · even: how much of the face's own
// crooked mouth gives way to the mood's, whose corners are `half` from the middle and `corner` above it · open: how much
// thicker the mouth is than its line · down: the middle of the mouth, lower.
export const keys=['brow','tilt','wide','high','even','half','corner','open','down'],N=keys.length
const at=Object.fromEntries(keys.map((k,i)=>[k,i]))
export const OPEN=at.open,EVEN=at.even
const face=o=>keys.map(k=>o[k]??(k==='wide'||k==='high'?1:k==='half'?.044:0))
export const moods={
  calm:face({}),
  happy:face({brow:.007,tilt:.06,wide:1.08,high:.72,even:1,half:.054,corner:.017,open:1.1,down:.005}),
  fear:face({brow:.017,tilt:.30,wide:1.16,high:1.32,even:1,half:.027,corner:-.003,open:2.3,down:.001}),
  angry:face({brow:-.008,tilt:-.40,wide:1.05,high:.74,even:1,half:.036,corner:-.013,open:.5,down:-.003}),
  hurt:face({brow:.002,tilt:.42,wide:1,high:.5,even:1,half:.038,corner:-.012,open:.9,down:-.001}),
  stern:face({brow:-.008,tilt:-.17,high:.8,even:1,half:.034,corner:-.003,open:.15})
}
// Seconds until a mood is nearly all there and until it is nearly gone (95 %).
export const IN=.2,OUT=.5
export const MOST=2.7 // the mouth never opens further
const eps=[2e-4,2e-3,2e-3,2e-3,2e-3,2e-4,2e-4,.01,2e-4]
// Moves the face `now` (a list as moods') towards `to` for dt seconds. True once it is the calm one, exactly.
export function ease(now,to,dt){
  const calm=to===moods.calm,k=1-Math.exp(-3*Math.max(0,dt)/(calm?OUT:IN))
  let done=calm
  for(let i=0;i<N;i++){now[i]+=(to[i]-now[i])*k;if(done&&Math.abs(now[i]-to[i])>eps[i])done=false}
  if(done)for(let i=0;i<N;i++)now[i]=to[i]
  return done
}
// How far the mouth of one who speaks is open at t, 0 to 1: syllables, about five a second, none like the one before, and
// shut between words.
export function syllable(t,seed=0){
  const s=Math.sin(t*31+seed)*.55+Math.sin(t*19.3+seed*1.7)*.35+.22*Math.sin(t*7.1+seed*2.3)
  return Math.max(0,Math.min(1,.28+s))
}
export const LOUD=1.9 // what a syllable adds to `open`
// The mouth's opening now: the mood's own (a gaping one closes a little between the syllables) and the words'.
export const opening=(own,said)=>Math.max(0,Math.min(MOST,own*(1-.35*Math.min(1,said*3))+said*LOUD))
// How long somebody's mouth goes for a line shown in a bubble, seconds.
export const sayFor=text=>Math.max(.7,Math.min(6,.3+.068*String(text??'').length))
// Which mood a passer-by's own state asks for, null for none. o: {down, fright: {look, held}, feel: fear|anger|joy, wary,
// officer, chase}.
export function walkerMood({down,fright,feel,wary,officer,chase}){
  if(down)return 'hurt'
  if(fright&&(!fright.look||fright.held))return 'fear'
  if(feel)return feel==='fear'?'fear':feel==='anger'?'angry':'happy'
  if(officer&&chase||wary)return 'stern'
  return null
}
// The same for a player, from what everybody is sent about them.
export const weak=35
export function playerMood({down,health,act,aim}){
  if(down)return 'hurt'
  if(act)return act==='stagger'?'hurt':'angry'
  if(aim)return 'stern'
  return health>0&&health<=weak?'hurt':null
}
