// B2272: when each number of the game screen is worth showing (docs/ui/hud.md): when it changes or matters, then it goes. The
// elements are in index.html, hud.js writes them; here is only when they ask for their place.
import {show} from './screen.js'
import {fresh,blow,LOW} from './screen-rules.js'
import {G,p,w,stats,onSetup} from './game.js'
import {pad} from './rumble.js'
import {locked} from './pointer.js'

const $=id=>document.getElementById(id),stay={home:null}
const hp=fresh(5,blow),armour=fresh(5),rounds=fresh(4),gun=fresh(4),money=fresh(5),rolls=fresh(3),letters=fresh(10)
const touch=()=>document.body.classList.contains('touch')
let vest=-1
onSetup(()=>{
  const at=()=>G.elapsed
  for(const id of ['knockout','busted','ko'])show($(id),'moment',stay)
  show($('wanted'),'wanted',stay)
  show($('vital'),'vital',{...stay,as:()=>stats.health<=LOW?'low':'vital',wants(){
    const v=Math.ceil(stats.armour||0);if(v!==vest){vest=v;$('vest').textContent='Vest '+v;$('vest').hidden=!v}
    return !!(hp(stats.health,at())|armour(v,at()))||stats.health<=LOW}})
  // The rounds: while one aims, and when they or the weapon change; with bare hands and where nothing can be shot, never.
  show($('shots'),'shots',{...stay,as:()=>G.aimHeld?'aim':'shots',wants(){
    const on=!document.body.classList.contains('no-ammo')
    return !!(rounds(w.rounds,at())|gun(w.weapon,at()))&&on||on&&!!G.aimHeld}})
  show($('speed'),'speed',{...stay,wants:()=>!!p.ride&&p.wear!==3&&rolls(Math.abs(p.speed||0)>.6?at():0,at())})
  show($('purse'),'purse',{...stay,wants:()=>money(stats.money,at())||!!G.costs})
  show($('boost'),'breath',stay)
  // In a room on a phone the instrument of the game stands where this line would, and says the same.
  show($('goal'),'goal',{...stay,wants:()=>!(touch()&&document.body.classList.contains('has-panel')&&document.body.classList.contains('no-map'))})
  for(const id of ['objective','toast','area','chatLine','tip'])show($(id),'notice',stay)
  // Indoors and in a room there is nothing on it.
  show($('mapButton'),'map',{...stay,wants:()=>!w.game&&G.indoor?.where!=='room'&&!G.flight})
  show($('prompt'),'prompt',{...stay,wants:()=>!!G.hint&&!touch()})
  show($('update'),'update',stay)
  // ☰: a free mouse can press it; a new message shows it for a moment.
  show(document.querySelector('footer'),'menu',{...stay,wants:()=>!touch()&&(letters($('unread').hidden?'':$('unread').textContent||'1',at())&&!$('unread').hidden||!pad.on&&!locked())})
})
