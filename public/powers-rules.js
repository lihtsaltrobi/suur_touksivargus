// B1042: Treener Välk, a made-up coach in Otepää and on Elva street in Tartu, sells a made-up sci-fi power drink,
// Tähetolm. It gives one superpower of the player's choice for a minute, then it wears off. Pure, for powers.js
// and the tests.
import {lift} from './jump-rules.js'
import {GRAVITY,SAFE} from './fall-rules.js'
export const coach={name:'Treener Välk',drink:'Tähetolm',price:15,seconds:60,reach:2.4,near:150}
export const spots=[
  {id:'otepaa',name:'Otepää, Lipuväljak',x:105652.5,z:151312.5,a:-1.46},
  {id:'elva',name:'Tartu, Elva tänav',x:117050,z:116225,a:2.4}
]
// jump: the jump's lift times jump, as high as a fall stays harmless; speed: the pace on foot times pace;
// shield: the harm taken times take.
export const kinds={
  jump:{name:'Superhüpe',text:'hüppad üle kahe korra kõrgemale',jump:1.6},
  speed:{name:'Välkjooks',text:'jooksed 1,6 korda kiiremini',pace:1.6},
  shield:{name:'Kilbinahk',text:'iga löök ja lask teeb 60% vähem kahju',take:.4}
}
// The height of a jump at lift times k (m), for the check that the landing does no harm.
export const height=k=>(lift*k)**2/(2*GRAVITY)
export const safe=k=>height(k)<=SAFE
// A power bought now, and whether a kind is on at a moment.
export const power=(kind,now)=>kinds[kind]?{kind,until:now+coach.seconds*1000}:null
export const on=(p,kind,now)=>!!p&&p.kind===kind&&now<p.until
export const left=(p,now)=>p?Math.max(0,Math.ceil((p.until-now)/1000)):0
