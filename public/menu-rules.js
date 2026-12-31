// B1574: the one menu (☰, Tab) instead of the bottom bar and the phone's column of buttons.
// Each entry is a button in index.html's #menu with this id; its key stays a shortcut and is
// written on the entry. stay: the entry switches something and the menu stays open.
import {B,mark} from './pad-buttons.js'
export const entries=[
  {id:'openMap',key:'KeyM',cap:'M',icon:'🗺️',label:'Kaart'},
  {id:'looks',key:'KeyC',cap:'C',icon:'👕',label:'Riietus'},
  {id:'phoneButton',key:'KeyO',cap:'O',icon:'📱',label:'Telefon'},
  {id:'statsButton',key:'KeyI',cap:'I',icon:'📊',label:'Statistika'},
  {id:'actionsButton',key:'KeyE',cap:'E',icon:'✋',label:'Tegevused'},
  {id:'sound',key:'KeyV',cap:'V',icon:'',label:'Heli',stay:true},
  {id:'music',key:'KeyN',cap:'N',icon:'🎵',label:'Muusika',stay:true},
  {id:'bugButton',key:'F2',cap:'F2',icon:'🐞',label:'Viga'},
  {id:'chatOpen',key:'Enter',cap:'Enter',icon:'💬',label:'Vestlus'},
  {id:'keys',key:'KeyH',cap:'H',icon:'⚙️',label:'Seaded'}
]
// The entry a key press in the open menu means, or null. Tab and Esc close it.
export const entryFor=code=>entries.find(e=>e.key===code)||null

// A short hint line for a new player's first minutes, one step at a time, then never again.
export const TUTORIAL={seconds:120,step:15,shown:6}
const desk=[
  'Klõpsa mängu, et hiir püüda · WASD liigu · Shift jookse · Space hüppa',
  'Klõps lööb või tulistab · parem klõps sihib · 1–4 relv · 0 rusikad',
  'Kollane vihje näitab, mida saab teha · vajuta selle klahvi, nt E autosse',
  'Tab avab menüü: kaart, telefon, riietus, heli, juhtimine',
  'Oma auto ostad autosalongist Neli Ratast · teed näitab telefoni äpp Sõidukid'
]
// B1982: with a game controller, by gamepad-rules.js; the marks are an Xbox's or a PlayStation's.
const pads=(xbox,n=i=>mark(i,xbox))=>[
  `Vasak pulk liigub · parem pulk vaatab · ${n(B.cross)} hüppa · ${n(B.l3)} jookse`,
  `${n(B.r2)} lööb või tulistab · ${n(B.l2)} sihib · ${n(B.l1)} vahetab relva, hoides avab valikuratta`,
  `Kollane vihje näitab, mida saab teha · vajuta seda nuppu, nt ${n(B.square)} autosse`,
  `${n(B.options)} avab menüü: kaart, telefon, riietus, heli, juhtimine`,
  'Oma auto ostad autosalongist Neli Ratast · teed näitab telefoni äpp Sõidukid'
]
const thumbs=[
  'Vasak pöial liigub · paremal lohista, et ringi vaadata',
  'Paremal Löö ja Hüppa · relva nupp vahetab relva',
  'Kollane nupp ilmub, kui lähedal saab midagi teha',
  '☰ avab menüü · kaardi puudutus avab suure kaardi',
  'Oma auto ostad autosalongist Neli Ratast · teed näitab telefoni äpp Sõidukid'
]
// seconds: how long this browser has played with the hint on; null once it is done. B2272: each line goes after a moment,
// on a computer as on a phone (B1650).
export function tutorialLine(touch,seconds,pad=null){
  if(!(seconds>=0)||seconds>=TUTORIAL.seconds)return null
  if(seconds%TUTORIAL.step>=TUTORIAL.shown)return null
  const lines=pad?pads(pad==='xbox'):touch?thumbs:desk
  return lines[Math.floor(seconds/TUTORIAL.step)%lines.length]
}
