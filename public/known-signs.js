// B2122: the signs under the stars: what the police know of the player (known.js); those that no longer fit stand pale.
import {traits} from './known-rules.js'
import {el,icon} from './phone-ui.js'
import {phoneApp,onSetup} from './game.js'
const row=el('button','');row.id='known';row.type='button';row.hidden=true;row.setAttribute('aria-label','Mida politsei sinust teab')
row.onclick=e=>{e.currentTarget.blur();if(!phoneApp.open)phoneApp.toggle?.();phoneApp.use('otsitav')}
// list: [[trait, whether it still fits], …]
export function signs(list){
  row.hidden=!list.length
  row.replaceChildren(...list.map(([q,fits])=>{const s=icon(q);s.classList.toggle('old',!fits);s.setAttribute('aria-label',traits[q].name);return s}))
}
// B2289: a part of the stars and not a thing of its own on the game screen: they are there only while one is wanted.
onSetup(()=>document.getElementById('wanted').append(row))
