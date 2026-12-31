// B2272: when each number of the game screen is worth showing (docs/ui/hud.md): when it changes or matters, then it goes. The
// elements are in index.html, hud.js writes them; here is only when they ask for their place.
import {show,shown} from './screen.js'
import {fresh,blow,LOW} from './screen-rules.js'
import {G,p,w,stats,copter,onSetup} from './game.js'
import {pad} from './rumble.js'
import {locked} from './pointer.js'

const $=id=>document.getElementById(id),stay={home:null}
const hp=fresh(5,blow),armour=fresh(5),rounds=fresh(4),gun=fresh(4),money=fresh(5),rolls=fresh(3),letters=fresh(10)
const touch=()=>document.body.classList.contains('touch')
let vest=-1,drawn=-1
// B2289: the weapons of weapons.js from the side, and the bomb of the drone, 44 × 18.
const guns=[
  'M9 3h27v2l3 1v3h-4l3 8h-8l-2-6h-4q-3 0-3-2H9z',
  'M2 6h6V4h17v1h11l6 1v7h-4l-2-3h-6l2 6h-5l-2-6h-4l1 8h-5l-1-8H8V9H2z',
  'M1 5h25l6 1 11 4v6h-4l-7-4h-4l-2 2h-3l-1-3h-3v2H8V9H1z',
  'M1 8h13V6h4V5h-3V1h14v4h-4v1h5l12 3v7l-9-3h-6l1 4h-4l-2-4h-6v-2H1z',
  'M30 4l3-3 2 2-3 3a7 7 0 1 1-2-2z']
onSetup(()=>{
  const at=()=>G.elapsed
  for(const id of ['knockout','busted','ko'])show($(id),'moment',stay)
  show($('wanted'),'wanted',stay)
  show($('vital'),'vital',{...stay,as:()=>stats.health<=LOW?'low':'vital',wants(){
    const v=Math.ceil(stats.armour||0);if(v!==vest){vest=v;$('vest').textContent='Vest '+v;$('vest').hidden=!v}
    return !!(hp(stats.health,at())|armour(v,at()))||stats.health<=LOW}})
  // B2289: the weapon in the hand and its rounds, as long as it is there; its name for a moment when it changes. Never with bare
  // hands, where nothing can be shot, in a wreck, with a crate in the arms or beside an open window. A phone has them on the
  // weapon's own button (touch-rules.js), and here only in the shooting games, which have no such button.
  let named=false,firing=false,held=false
  const riding=()=>!w.game&&!!(p.ride||p.seat||G.passenger)
  show($('shots'),'shots',{...stay,as:()=>G.aimHeld?'aim':riding()&&!firing?'kept':'shots',wants(){
    const k=copter.flying?4:w.gunIndex,n=gun(w.weapon,at()),none=!w.rounds
    firing=rounds(w.rounds,at())||n
    if(k!==drawn){drawn=k;$('gun').firstElementChild.setAttribute('d',guns[k])}
    if(n!==named){named=n;$('weapon').hidden=!n}
    if($('shots').classList.contains('none')!==none)$('shots').classList.toggle('none',none)
    return held=!document.body.classList.contains('no-ammo')&&!(touch()&&!w.game)&&!(p.ride&&p.wear===3&&!w.game)&&!p.carry&&!shown('window')}})
  show($('speed'),'speed',{...stay,wants:()=>!!p.ride&&p.wear!==3&&rolls(Math.abs(p.speed||0)>.6?at():0,at())})
  show($('purse'),'purse',{...stay,wants:()=>money(stats.money,at())||!!G.costs})
  show($('boost'),'breath',stay)
  // In a room on a phone the instrument of the game stands where this line would, and says the same.
  show($('goal'),'goal',{...stay,wants:()=>!(touch()&&document.body.classList.contains('has-panel')&&document.body.classList.contains('no-map'))})
  for(const id of ['objective','toast','area','chatLine','tip'])show($(id),'notice',stay)
  // Indoors and in a room there is nothing on it.
  show($('mapButton'),'map',{...stay,wants:()=>!w.game&&G.indoor?.where!=='room'&&!G.flight})
  show($('prompt'),'prompt',{...stay,as:()=>held&&!riding()?'hint':'prompt',wants:()=>!!G.hint&&!touch()})
  show($('update'),'update',stay)
  // ☰: a free mouse can press it; a new message shows it for a moment.
  show(document.querySelector('footer'),'menu',{...stay,wants:()=>!touch()&&(letters($('unread').hidden?'':$('unread').textContent||'1',at())&&!$('unread').hidden||!pad.on&&!locked())})
})
