// B1149 (M080): breakable glass and lamps, beside the flat tyres (B872, tyres.js). Four panes in the order of the dent
// sides of crush-rules.js (B1148): 0 the windscreen, 1 the rear window, 2 the left and 3 the right side windows. Each
// pane is whole (0), cracked (1) or gone (2), two bits a pane in glass (0..170). Four lamps numbered like the wheels:
// 0 front left, 1 front right (the headlights), 2 rear left, 3 rear right (the tail lamps), one bit a broken lamp in
// lamps (0..15). A shot breaks what it hits by where it hits the body: the glass above the belt line on the face it
// entered, a lamp at the corner below it. A crash cracks or smashes the pane on the side that met it (the side from
// crushSide) and a hard one at either end takes both lamps there. The wreck repair puts them all back. Pure, for
// blows.js, rides.js, vehicles-art.js, lamps.js, the server's checks and the tests.
import {crushSide} from './crush-rules.js'

export const panes=['tuuleklaas','tagaklaas','vasak küljeklaas','parem küljeklaas']
export const lampNames=['vasak esituli','parem esituli','vasak tagatuli','parem tagatuli']
export const pane=(glass,i)=>(glass||0)>>2*i&3
export const validGlass=g=>Number.isInteger(g)&&g>=0&&g<256&&[0,1,2,3].every(i=>pane(g,i)<3)
export const validLamps=m=>Number.isInteger(m)&&m>=0&&m<16
// A pane one or more steps nearer to gone.
export function crack(glass,i,steps=1){
  const was=pane(glass,i),now=Math.min(2,was+steps)
  return (glass||0)+((now-was)<<2*i)
}
// What a shot hits on a body w wide and l long (hulls in thing-rules.js), roof high: the point (lx, ly, lz) where the
// ray enters it, in the car's own frame (facing -z, +x to the right, y above the ground under it). A code 0..3 for a
// pane, 4..7 for lamp 0..3, or -1 for paint. The face entered is the one the point is nearest to, turned into a side
// by crushSide as a crash's normal is (the normal of the face, pointing back in at the car).
export const belt=roof=>roof*.6
export function hitAt(w,l,roof,lx,ly,lz){
  const across=Math.abs(lx)/(w/2),along=Math.abs(lz)/(l/2)
  const side=across>along?crushSide(-Math.sign(lx),0,0):crushSide(0,-Math.sign(lz)||-1,0)
  if(ly>=belt(roof)&&ly<=roof+.1)return side
  if(ly<.3||ly>=belt(roof))return -1
  if(side<2)return Math.abs(lx)>w*.18?4+(side===0?0:2)+(lx>0?1:0):-1
  return Math.abs(lz)>l/2-.5?4+(lz<0?0:2)+(side===3?1:0):-1
}
// The car {glass, lamps} after a shot with that code. Another bullet in a cracked pane takes it out.
export function struck({glass=0,lamps=0},code){
  if(code>=0&&code<4)return {glass:crack(glass,code),lamps}
  if(code>=4&&code<8)return {glass,lamps:lamps|1<<code-4}
  return {glass,lamps}
}
// Two reports of the same car put together: the worse of each pane and every broken lamp.
export const merge=(a={},b={})=>({glass:[0,1,2,3].reduce((g,i)=>g+(Math.max(pane(a.glass,i),pane(b.glass,i))<<2*i),0),lamps:(a.lamps||0)|(b.lamps||0)})
// After a crash that took the wear up by more, on side 0..3: a knock cracks the pane there, a hard one smashes it, and
// a hard one at the front or back breaks both lamps of that end.
export const knock=.12,hard=.5
export function crashed({glass=0,lamps=0},side,more){
  if(!(more>=knock)||!(side>=0&&side<4))return {glass,lamps}
  return {glass:crack(glass,side,more>=hard?2:1),lamps:more>=hard*.6&&side<2?lamps|(side===0?3:12):lamps}
}
// For the shader and the material cache: [pane states] and [broken lamps 0/1], and a key that is '' for a whole car.
export const looks=(glass=0,lamps=0)=>({panes:[0,1,2,3].map(i=>pane(glass,i)),lamps:[0,1,2,3].map(i=>lamps>>i&1)})
export const brokenKey=(glass=0,lamps=0)=>glass||lamps?glass+'.'+lamps:''
// How much of each end still lights: 1 both lamps, .5 one, 0 none (lamps.js: the halos and the pool on the road).
export const lit=(lamps=0,end=0)=>((lamps>>2*end&1?0:1)+(lamps>>2*end+1&1?0:1))/2
// What a player sees: '' or a list of the broken parts.
export function broken(glass=0,lamps=0){
  const out=[]
  for(let i=0;i<4;i++){const s=pane(glass,i);if(s)out.push(panes[i]+(s===1?' mõranenud':' puruks'))}
  for(let i=0;i<4;i++)if(lamps>>i&1)out.push(lampNames[i]+' katki')
  return out.join(', ')
}
// The panes that went in the change from before to after: their shards fly (glass-shards.js).
export const gone=(before=0,after=0)=>[0,1,2,3].filter(i=>pane(after,i)===2&&pane(before,i)<2)
// Where a pane's shards start in the car's frame and which way they fly out: [x, y, z, out x, out z].
export const paneSpot=(w,l,roof,side)=>[[0,roof*.82,-l*.16,0,-1],[0,roof*.82,l*.3,0,1],[-w/2,roof*.78,0,-1,0],[w/2,roof*.78,0,1,0]][side]
