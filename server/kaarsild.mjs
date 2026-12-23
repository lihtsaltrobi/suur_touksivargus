// B1782: Tartu's Kaarsild in the map's data: its deck by the numbers of public/kaarsild-rules.js in place of the hump that
// tools/bridge-decks.mjs lays over any water, as wide as the bridge is, and its banks as wide; its one mapped path parts in
// two round the arch (parted()). bridge-decks.json itself stays as the tool writes it.
import {E,N} from '../public/projection.js'
import {deck,deckLine,parted} from '../public/kaarsild-rules.js'

export {parted}
export const isKaarsild=fix=>/^tartu-kaarsild/.test(fix.id||'')
const bank=9 // metres wide, for the two walkways
export function kaarsildFix(fix){
  if(!isKaarsild(fix))return fix
  const [a,b]=[deckLine()[0],deckLine().at(-1)],near=([e,n])=>[a,b].some(p=>Math.hypot(e-E-p[0],N-n-p[1])<1)
  return {...fix,lines:fix.lines.map(g=>g.kind==='deck'?{...g,width:deck.half*2,arch:true,line:deckLine().map(([x,z,h])=>[x+E,N-z,h])}
    :near(g.line[0])?{...g,width:bank}:g)}
}
