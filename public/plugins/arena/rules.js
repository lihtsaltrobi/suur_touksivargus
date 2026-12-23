import {sees,walk,gun,trigger,chance} from '../../bot-rules.js'
// Depot 62 (B968): the yard's cover and the computer that plays alone against one player.
// The yard is the same seen from both ends. w,d,h: the size of each block.
export const cover=[-1,1].flatMap(s=>[
  {x:6*s,z:0,w:5,d:2.4,h:2.9,color:0x337481},
  {x:-4*s,z:6*s,w:3,d:2,h:1.35,color:0xd18d4f},
  {x:12*s,z:-6*s,w:3,d:4,h:4,color:0xa65740}])
// Where the computer stands, at the red end (z<0): hidden behind a block, and a step out beside it to shoot. Every
// way between them runs over the open lane, so it can be hit on the move.
export const lane=-3.3
export const spots=[
  {hide:{x:-6,z:-2.3},peek:{x:-2.4,z:-2.3}},
  {hide:{x:6,z:-2.3},peek:{x:2.4,z:-2.3}},
  {hide:{x:4,z:-8.2},peek:{x:1.5,z:-8.2}},
  {hide:{x:12,z:-9.2},peek:{x:9.3,z:-9.2}}]
const flip=(q,team)=>team?{x:-q.x,z:-q.z}:q
// How good it is, 0 to 5: a step up for each round the player wins, two down for a round lost.
export const top=5
export const better=level=>Math.min(top,level+1),easier=level=>Math.max(0,level-2)
export const skill=level=>({speed:2.8+.35*level,raise:.95-.09*level,rest:1.3-.12*level,chance:.55+.06*level,hit:16+2*level,shots:2+Math.floor(level/2),life:100+25*Math.floor(level/2)})
// team: the player's; the computer starts behind the crate at the other end.
export const foe=(team=0)=>({team,spot:2,mode:'hide',t:1.2,unseen:0,shots:0,path:[],gun:gun(),a:team?0:Math.PI,...flip(spots[2].hide,team)})
function to(f,spot){
  const at=k=>flip(spots[k].peek,f.team),line=x=>flip({x,z:lane},f.team)
  f.path=spot===f.spot?[at(spot)]:[...f.mode==='hide'?[at(f.spot)]:[],line(spots[f.spot].peek.x),line(spots[spot].peek.x),at(spot)]
  f.spot=spot;f.mode='walk'
}
const other=(f,random)=>(f.spot+1+Math.floor(random()*(spots.length-1)))%spots.length
// One frame. player: {x,z,moving}. Returns '' or 'raise', 'lower', 'fire', or 'hit' for a shot that lands.
export function step(f,dt,player,level,random=Math.random){
  const k=skill(level)
  if(f.mode==='hide'){
    f.t-=dt
    if(f.t<=0)to(f,random()<.25?f.spot:other(f,random))
    return ''
  }
  if(f.mode==='walk'){
    if(walk(f,f.path,k.speed,dt)){f.mode='peek';f.shots=k.shots;f.unseen=0;f.gun=gun()}
    return ''
  }
  if(f.mode==='back'){
    if(walk(f,f.path,k.speed*1.6,dt)){f.mode='hide';f.t=.3+random()*(1.1-.12*level)}
    return ''
  }
  const visible=sees(f,player,cover)
  f.a=Math.atan2(f.x-player.x,f.z-player.z)
  f.unseen=visible?0:f.unseen+dt
  if(f.unseen>1){to(f,other(f,random));return 'lower'}
  const did=trigger(f.gun,dt,visible,k)
  if(did!=='fire')return did
  if(--f.shots<=0){f.mode='back';f.path=[flip(spots[f.spot].hide,f.team)]}
  return random()<chance(k.chance,player.moving)?'hit':'fire'
}
// Hit while it stands out: it ducks back behind its block.
export function flinch(f){if(f.mode==='peek'){f.mode='back';f.path=[flip(spots[f.spot].hide,f.team)];return true}return false}
