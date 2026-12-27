// B1982: a game controller outside the rooms: what every button and stick does on foot, at a wheel, in the air, on the
// water and in a seat, and the same table's marks for the hints. Pure; gamepad.js, rumble.js, hud.js and controls.js use it.
import {B} from './pad-buttons.js'

// s: {drone, craft ('plane'|'heli'|'jet'), boat, seat (a passenger), ride, ski, horse}
export const modeOf=s=>s.drone?'drone':s.craft||(s.boat?'boat':s.seat?'seat':!s.ride?'foot':s.ski?'ski':s.horse?'horse':'drive')

// □ (X) does what the yellow hint offers, whatever its key. △ (Y) never does the same: it has a thing of its own.
const hands={[B.cross]:'Space',[B.circle]:'KeyX',[B.options]:'Tab',[B.create]:'KeyO',[B.touchpad]:'KeyM'}
const gun={[B.up]:'Digit0',[B.down]:'KeyR'}
const table={
  foot:{...hands,...gun,[B.triangle]:'KeyF',[B.l3]:'ShiftLeft',[B.r1]:'Quote',[B.r3]:'Semicolon',[B.left]:'KeyQ',[B.right]:'KeyZ'},
  drive:{...hands,...gun,[B.triangle]:'Comma',[B.l1]:'KeyC'},
  horse:{...hands,...gun,[B.triangle]:'Comma',[B.l3]:'ShiftLeft'},
  ski:{...hands,[B.triangle]:'Comma',[B.l1]:'KeyQ',[B.r1]:'KeyF'},
  seat:{...hands,[B.triangle]:'KeyK',[B.l1]:'KeyT',[B.r1]:'KeyG',[B.right]:'KeyC'},
  boat:{...hands,[B.triangle]:'KeyB',[B.r1]:'KeyR'},
  plane:{...hands,[B.l3]:'ShiftLeft'},
  heli:{...hands,[B.l3]:'ShiftLeft'},
  jet:{...hands,[B.l3]:'ShiftLeft'},
  drone:{...hands,[B.square]:'KeyQ',[B.triangle]:'Digit6',[B.r1]:'KeyQ',[B.l3]:'ShiftLeft'}
}
const codeOf=k=>/^\d$/.test(k)?'Digit'+k:'Key'+k
// Hints that only say what to hold (S, Shift, Space) and F, which has △, leave □ its E.
const pressed=act=>/^[A-Z]$/.test(act||'')&&!'SWF'.includes(act)
// The key button i holds. act: the hint's key; cruise: the cruise control is on; tank: F is its cannon.
export function streetKey(i,mode='foot',{act='',cruise=false,tank=false}={}){
  if(i===B.square&&mode!=='drone')return pressed(act)?codeOf(act):'KeyE'
  if(i===B.triangle&&pressed(act)&&act!=='E'){
    if(mode==='drive')return 'KeyE' // the turbo's hint has U, getting out stays E
    if(mode==='seat'&&act==='K')return 'KeyC'
  }
  if(mode==='drive'){
    if(tank&&i===B.triangle)return 'KeyF'
    if(cruise&&i===B.up)return 'BracketRight'
    if(cruise&&i===B.down)return 'BracketLeft'
  }
  return (table[mode]||table.foot)[i]??null
}
// What a craft climbs by: the keys, and the pad's triggers or stick.
export const riseOf=(key,pad,still)=>Math.max(-1,Math.min(1,key('Space')-(key('ShiftLeft')||key('ShiftRight'))+(!still&&pad.on&&pad.rise||0)))

const names={
  xbox:{0:'A',1:'B',2:'X',3:'Y',4:'LB',5:'RB',8:'View',9:'☰',10:'LS',11:'RS',12:'▲',13:'▼',14:'◀',15:'▶',r2:'RT',l2:'LT'},
  ps:{0:'✕',1:'○',2:'□',3:'△',4:'L1',5:'R1',8:'Create',9:'Options',10:'L3',11:'R3',12:'▲',13:'▼',14:'◀',15:'▶',17:'Touchpad',r2:'R2',l2:'L2'}
}
const wheel={W:'r2',S:'l2'},lift={Space:'r2',Shift:'l2'}
const held={drive:wheel,ski:wheel,boat:wheel,plane:{...wheel,Space:'pulk taha',Shift:'pulk ette'},heli:lift,jet:lift,drone:lift}
// Keys whose work the stick does by how far it is pushed: a line says so in words.
const pushed={horse:{W:'pulk ette',Z:'pulk veidi ette'}}
// The mark of what does a key's work here ('E' is X, 'S' in a plane LT), or null.
export function streetMark(mode,key,{xbox=false,act='',cruise=false}={}){
  const n=names[xbox?'xbox':'ps'],h=held[mode]?.[key]||pushed[mode]?.[key]
  if(h)return n[h]||h
  const code=key==='Space'?'Space':key==='Shift'?'ShiftLeft':/^[A-Z\d]$/.test(key)?codeOf(key):null
  if(!code)return null
  for(const i of [2,3,0,1,4,5,8,10,11,12,13,14,15])if(streetKey(i,mode,{act,cruise})===code)return n[i]
  return null
}
// A line written for the keyboard ("W/S gaas · A/D rool · B kiikar") with the controller's marks. A letter counts as a
// key only where such lines put one: first, after a dot, a bracket, a comma or a word like "vajuta", before a small letter.
export function forStreet(text,mode,o={}){
  if(text.startsWith('🎮')||!/[A-Z]|hiir/.test(text))return text // 🎮: names the buttons already (firstLine)
  const m=k=>streetMark(mode,k,o),left='vasak pulk'
  return text.replace(/\bWASD\b/g,left).replace(/\bW\/S · A\/D\b/g,held[mode]?.W?m('W')+'/'+m('S')+' · '+left:left)
    .replace(/\bA(?:\/| ja )D\b/g,left).replace(/\bW(?:\/| ja )S\b/g,held[mode]?.W?m('W')+'/'+m('S'):left)
    .replace(/\bSpace\/Shift\b/g,()=>mode==='plane'?left+' taha ja ette':m('Space')+'/'+m('Shift'))
    .replace(/(?<![\p{L}\d])(Space|Shift)(?![\p{L}\d])/gu,s=>m(s)||s)
    .replace(/(^|[·(,] ?|(?<!\p{L})(?:ja|või|vajuta|hoia|siis) )([A-Z])(?=\)| \p{Ll}|$)/gu,(s,a,k)=>{const x=m(k);return x?a+x:s})
    .replace(/(?<!\p{L})klõps või /gu,'')
    .replace(/(?<!\p{L})hiir vaatab/gu,'parem pulk vaatab')
}
// Said the first time in a session at a wheel or in a seat (the craft say theirs when one gets in).
export function firstLine(mode,xbox){
  const n=names[xbox?'xbox':'ps']
  return mode==='drive'?`🎮 ${n.r2} gaas · ${n.l2} pidur · ${n[2]} väljub · ${n[3]} vaade · ${n[5]} tulistab · ${n[4]} püsikiirus`:
    mode==='seat'?`🎮 ${n[2]} valikud · ${n[3]} kiirkerib · ${n[4]} sihtpeatus · ${n[5]} püsti`:''
}
// The controls window's list, both makers' marks: [where, [[button, what it does]…]].
const b=i=>names.xbox[i]===names.ps[i]?names.xbox[i]:names.xbox[i]+' / '+names.ps[i]
export const guide=[
  ['Jalgsi',[['Vasak pulk','Kõnni, ääreni lükates jookse. '+b(10)+' vajutus jookseb ka.'],['Parem pulk','Vaata ringi. '+b(11)+' vajutus lukustab sihtmärgile.'],[b(0),'Hüppa, seina ees hoia ja roni.'],
    [b(2),'Tee, mida kollane vihje pakub: autosse, uksest sisse, räägi. Vihjeta avab tegevused.'],[b(3),'Haara või pane maha, toit käes võta amps.'],[b(1),'Lahku mängust või katkesta töö.'],
    [b('r2'),'Tulista või löö.'],[b('l2'),'Sihi, rusikatega jalahoop.'],[b(4),'Järgmine relv.'],[b(5),'Varju katte taha.'],['▲ ▼ ◀ ▶','Rusikad või relv, padrunid, granaat, kaitse.'],[b(8),'Telefon, hoia all ja avaneb kaart.'],[b(9),'Menüü.']]],
  ['Autos, tõuksil ja rattal',[[b('r2')+', '+b('l2'),'Gaas ja pidur, seistes tagurpidi.'],['Vasak pulk','Rool.'],[b(0),'Käsipidur.'],[b(2),'Välju.'],[b(3),'Vaheta vaadet.'],[b(5),'Tulista autost.'],[b(4),'Püsikiirus, siis ▲ ja ▼ muudavad seda.'],['▶','Järgmine relv.']]],
  ['Lennukis',[[b('r2')+', '+b('l2'),'Gaas juurde ja maha, maas pidur.'],['Vasak pulk','Küljele kallutab, taha tõmmates tõuseb nina, ette lükates laskub.'],[b(2),'Välju, kui lennuk seisab.']]],
  ['Kopteris, jetpackiga ja drooniga',[[b('r2')+', '+b('l2'),'Üles ja alla.'],['Vasak pulk','Edasi, tagasi ja pööre.'],[b(2),'Kopterist ja jetpackist välju, droonilt viska pomm.'],[b(3),'Kutsu droon tagasi.']]],
  ['Paadis',[[b('r2')+', '+b('l2'),'Gaas ja tagurpidi.'],['Vasak pulk','Tüür.'],[b(2),'Astu maale.'],[b(3),'Kiikar.'],[b(5),'Purjed üles või alla.']]],
  ['Bussis, rongis ja taksos',[[b(2),'Sõiduvalikud ja väljumine.'],[b(3),'Kiirkeri.'],[b(4),'Vali sihtpeatus.'],[b(5),'Tõuse püsti või istu.'],['▶','Vaheta vaadet.']]],
  ['Hobusel ja suuskadel',[['Vasak pulk','Suuna, hobusel ka kiirus.'],[b(0),'Hüppa.'],[b(4)+', '+b(5),'Suuskadel õhus haarded.'],[b(2),'Maha, suusad võtab ära '+b(1)+'.']]]
]
