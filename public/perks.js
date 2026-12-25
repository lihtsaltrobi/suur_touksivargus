// B2011: the lasting perks this player has and carries (perk-rules.js; the server keeps them, server/mission-book.mjs).
// w.perk(what) is the factor for the place in the code where the thing is worked out: 1 without one, and for a while after
// a fight between players.
import {factor,perks} from './perk-rules.js'
import {toast} from './hud.js'
import {w,net,onSetup,testApi} from './game.js'

export const mine={book:{done:{},kept:{},perks:[],things:[],worn:[]},quiet:0,changed:[]}
export const wear=list=>net.online?net.send({perk:{wear:list}}):toast('Pole ühendust')
// Of what is owned, the one toggled.
export const toggle=id=>wear(mine.book.worn.includes(id)?mine.book.worn.filter(q=>q!==id):[...mine.book.worn,id])
export const nameOf=id=>perks[id]?.name||id
function got(m){
  if(m.book)mine.book=m.book
  if('quiet' in m)mine.quiet=m.quiet
  if(m.error)toast(m.error)
  for(const fn of mine.changed)fn()
}
onSetup(()=>{
  w.perk=what=>w.game?1:factor(mine.book.worn,what,net.now(),mine.quiet)
  net.onPerk=got;for(const m of net.perkEarly||[])got(m);net.perkEarly=null
})
testApi({perks:{get book(){return mine.book},get quiet(){return mine.quiet},wear,factor:what=>w.perk(what)}})
