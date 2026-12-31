// B1982: a game controller outside the rooms: what every button and stick does on foot, at a wheel, in the air, on the
// water and in a seat, and the same table's marks for the hints. Pure; gamepad.js, rumble.js, hud.js and controls.js use it.
import {B,mark,both} from './pad-buttons.js'

// s: {drone, craft ('plane'|'heli'|'jet'), boat, seat (a passenger), ride, ski, horse}
export const modeOf=s=>s.drone?'drone':s.craft||(s.sub?'sub':s.boat?'boat':s.seat?'seat':!s.ride?'foot':s.ski?'ski':s.horse?'horse':'drive')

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
  sub:{...hands,[B.triangle]:'KeyB',[B.r1]:'KeyR',[B.l3]:'ShiftLeft'}, // B2092, B2212
  plane:{...hands,[B.l3]:'ShiftLeft'},
  heli:{...hands,[B.l3]:'ShiftLeft'},
  jet:{...hands,[B.l3]:'ShiftLeft'},
  drone:{...hands,[B.square]:'KeyQ',[B.triangle]:'Digit6',[B.l3]:'ShiftLeft'}
}
const codeOf=k=>/^\d$/.test(k)?'Digit'+k:'Key'+k
// Hints that only say what to hold (S, Shift, Space) and F, which has △, leave □ its E.
const pressed=act=>/^[A-Z]$/.test(act||'')&&!'SWF'.includes(act)
// The key button i holds. act: the hint's key; cruise: the cruise control is on; tank: F is its cannon; tool (B2106): the machine has a plough or a brush in front;
// lorry (B2114): at a lorry's wheel, whose indicators are the two sticks pressed; gears: which one changes by hand.
export function streetKey(i,mode='foot',{act='',cruise=false,tank=false,tool=false,lorry=false,gears=false}={}){
  if(i===B.square&&mode!=='drone')return pressed(act)?codeOf(act):'KeyE'
  if(i===B.triangle&&pressed(act)&&act!=='E'){
    if(mode==='drive')return 'KeyE' // the turbo's hint has U, getting out stays E
    if(mode==='seat'&&act==='K')return 'KeyC'
  }
  if(mode==='drive'){
    if(tank&&i===B.triangle)return 'KeyF'
    if(tool&&i===B.left)return 'KeyG'
    if(cruise&&i===B.up)return 'BracketRight'
    if(cruise&&i===B.down)return 'BracketLeft'
    if(gears&&i===B.up)return 'ShiftLeft'
    if(gears&&i===B.down)return 'KeyZ'
    if(lorry&&i===B.l3)return 'KeyQ'
    if(lorry&&i===B.r3)return 'KeyT'
  }
  return (table[mode]||table.foot)[i]??null
}
// What a craft climbs by: the keys, and the pad's triggers or stick.
export const riseOf=(key,pad,still)=>Math.max(-1,Math.min(1,key('Space')-(key('ShiftLeft')||key('ShiftRight'))+(!still&&pad.on&&pad.rise||0)))

// B2140: held this long LB opens the wheel of what has no button (pad-wheel.js); let go sooner it does its own thing. Not on
// skis, where it is a grab, and not in a mini-game: there ☰ → Tegevused has the same list.
export const WHEEL_HOLD=.28
export const wheelIn=(mode,room)=>!room&&mode!=='ski'
const wheel={W:B.r2,S:B.l2},lift={Space:B.r2,Shift:B.l2}
const held={drive:wheel,ski:wheel,boat:wheel,plane:{...wheel,Space:'pulk taha',Shift:'pulk ette'},sub:{...lift,W:'pulk ette',S:'pulk taha'},heli:lift,jet:lift,drone:lift}
// Keys whose work the stick does by how far it is pushed: a line says so in words.
const pushed={horse:{W:'pulk ette',Z:'pulk veidi ette'},foot:{W:'pulk ette',S:'pulk taha'}}
// What the wheel or the menu has, in a line: "Rahulik režiim · P" is on LB's wheel, "(M)" is View held.
const rare={foot:'JPULY5679',drive:'KLGP',horse:'P',ski:'P',seat:'P',boat:'',sub:'',plane:'',heli:'',jet:'',drone:''}
export const restMark=(key,xbox,mode='foot',room='')=>key==='M'?xbox?mark(B.create,true)+' hoides':mark(B.touchpad,false):key==='O'?mark(B.create,xbox):
  'CVNHI'.includes(key)?mark(B.options,xbox):!room&&rare[mode]?.includes(key)?wheelIn(mode)?mark(B.l1,xbox)+'-ratas':mark(B.options,xbox)+' Tegevused':null
// The mark of what does a key's work here ('E' is X, 'S' in a plane LT), or null.
export function streetMark(mode,key,{xbox=false,act='',cruise=false,tool=false,lorry=false,gears=false}={}){
  const h=held[mode]?.[key]??pushed[mode]?.[key]
  if(h!==undefined)return typeof h==='number'?mark(h,xbox):h
  if(mode==='foot'&&key==='K'&&act!=='K')return mark(B.l2,xbox) // the fists' kick
  const code=key==='Space'?'Space':key==='Shift'?'ShiftLeft':/^[A-Z\d]$/.test(key)?codeOf(key):null
  if(!code)return null
  if(key!=='M'&&key!=='O')for(const i of [2,3,0,1,4,5,8,10,11,12,13,14,15])if(streetKey(i,mode,{act,cruise,tool,lorry,gears})===code)return mark(i,xbox)
  return restMark(key,xbox,mode)
}
// Words for the mouse and the keys that are the same everywhere.
export function plainWords(text,xbox){
  const m=i=>mark(i,xbox)
  return text.replace(/(?<!\p{L})(?:(?:p|P)arem (?:hiireklahv|klõps)|right click)(?!\p{L})/gu,m(B.l2)).replace(/(?<!\p{L})klõps või /gu,'').replace(/(?<=^|[·(,] ?)(?:klõps|click)(?= \p{Ll})/gu,m(B.r2))
    .replace(/klõpsa kohe/g,m(B.r2)+' kohe').replace(/A, D või hiir/g,'vasak pulk').replace(/(?<!\p{L})hiir vaatab/gu,'parem pulk vaatab')
    .replace(/(?<![\p{L}\d])Esc(?: või tühikut)?(?!\p{L})/gu,s=>s==='Esc'?m(B.circle):m(B.cross)).replace(/(?<![\p{L}\d])Enter(?!\p{L})/gu,m(B.cross)).replace(/(?<=[:,] ?)tühik(?=[ .,]|$)/g,m(B.cross))
    .replace(/(?<![\p{L}\d])Space(?!\p{L})/gu,m(B.cross)).replace(/(?<=· )1–4 relv/g,m(B.l1)+' relv').replace(/(?<=· )6(?= droon)/g,m(B.l1)+'-ratas')
}
// A line written for the keyboard ("W/S gaas · A/D rool · B kiikar") with the controller's marks. A letter counts as a
// key only where such lines put one: first, after a dot, a bracket, a comma or a word like "vajuta", before a small letter.
export function forStreet(text,mode,o={}){
  if(text.startsWith('🎮')||!/[A-Z]|hiir|klõps|click|tühik/.test(text))return text // 🎮: names the buttons already (firstLine)
  text=text.replace(/^J · (?=\p{Lu})/u,'') // the courier's line begins with its key, which here is a row of the wheel
  const m=k=>streetMark(mode,k,o),left='vasak pulk',gas=()=>held[mode]?.W!==undefined
  return plainWords(text.replace(/(?<=^|· |\()K(?= (?:kiirkeri|fast-forward))/g,()=>mode==='drive'?mark(B.l1,o.xbox)+'-ratas':streetMark('seat','K',o))
    .replace(/(?<=^|· )C(?= vaade)/g,()=>streetMark('seat','C',o)).replace(/(?<=· )T(?= sihtjaam)/g,()=>streetMark('seat','T',o))
    .replace(/\bWASD\b/g,left).replace(/\bW\/S · A\/D\b/g,gas()?m('W')+'/'+m('S')+' · '+left:left)
    .replace(/\bA(?:\/| ja )D(?= (\p{L}+)vad(?!\p{L}))/gu,'\u0001').replace(/\u0001 (\p{L}+)vad(?!\p{L})/gu,left+' $1b')
    .replace(/\bA(?:\/| ja )D\b/g,left).replace(/\bW(?:\/| ja )S\b/g,gas()?m('W')+'/'+m('S'):left)
    .replace(/\bSpace\/Shift\b/g,()=>mode==='plane'?left+' taha ja ette':m('Space')+'/'+m('Shift'))
    .replace(/(?<![\p{L}\d])(Space|Shift)(?![\p{L}\d])/gu,s=>m(s)||s)
    .replace(/(?<![\p{L}\d])([A-Z])-ga(?!\p{L})/gu,(s,k)=>{const x=m(k);return x?x+' nupuga':s})
    .replace(/(^|[·(,] ?|(?<!\p{L})(?:ja|või|or|vajuta|Vajuta|hoia|Hoia|hold|siis) )([A-Z])(?=\)| →|,| (?:\p{Ll}|\()|$)/gu,(s,a,k)=>{
      if(k==='I'||k==='A')return s // words of their own in English lines
      const x=m(k);return x?a+x:s}),o.xbox)
}
// Said the first time in a session at a wheel or in a seat (the craft say theirs when one gets in).
export function firstLine(mode,xbox){
  const n=[...Array(18)].map((_,i)=>mark(i,xbox))
  return mode==='drive'?`🎮 ${n[7]} gaas · ${n[6]} pidur · ${n[2]} väljub · ${n[3]} vaade · ${n[5]} tulistab · ${n[4]} püsikiirus, hoides ratas`:
    mode==='seat'?`🎮 ${n[2]} valikud · ${n[3]} kiirkerib · ${n[4]} sihtpeatus · ${n[5]} püsti`:''
}
// The controls window's list, both makers' marks: [where, [[button, what it does]…]].
const b=both
export const guide=()=>[
  ['Jalgsi',[['Vasak pulk','Kõnni, ääreni lükates jookse. '+b(10)+' vajutus jookseb ka.'],['Parem pulk','Vaata ringi. '+b(11)+' vajutus lukustab sihtmärgile.'],[b(0),'Hüppa, seina ees hoia ja roni.'],
    [b(2),'Tee, mida kollane vihje pakub: autosse, uksest sisse, räägi. Vihjeta ei tee see midagi.'],[b(3),'Haara või pane maha, toit käes võta amps.'],[b(1),'Lahku mängust. Pooleli töö või teene kohta küsib enne.'],
    [b(B.r2),'Tulista või löö.'],[b(B.l2),'Sihi, rusikatega jalahoop.'],[b(4),'Järgmine relv. Hoia all: valikuratas, parem pulk valib, lahti lastes tehakse.'],[b(5),'Varju katte taha.'],['▲ ▼ ◀ ▶','Rusikad või relv, padrunid, granaat, kaitse.'],[b(8),'Telefon, hoia all ja avaneb kaart. Telefon käes saab vasaku pulgaga edasi kõndida, ▲ ▼ ◀ ▶ valib.'],[b(9),'Menüü.']]],
  ['Autos, tõuksil ja rattal',[[b(B.r2)+', '+b(B.l2),'Gaas ja pidur, seistes tagurpidi.'],['Vasak pulk','Rool.'],[b(0),'Käsipidur.'],[b(2),'Välju.'],[b(3),'Vaheta vaadet.'],[b(5),'Tulista autost.'],[b(4),'Püsikiirus, siis ▲ ja ▼ muudavad seda. Hoia all: valikuratas.'],['▶','Järgmine relv.']]],
  ['Lennukis',[[b(B.r2)+', '+b(B.l2),'Gaas juurde ja maha, maas pidur.'],['Vasak pulk','Küljele kallutab, taha tõmmates tõuseb nina, ette lükates laskub.'],[b(2),'Välju, kui lennuk seisab.']]],
  ['Kopteris, jetpackiga ja drooniga',[[b(B.r2)+', '+b(B.l2),'Üles ja alla.'],['Vasak pulk','Edasi, tagasi ja pööre.'],[b(2),'Kopterist ja jetpackist välju, droonilt viska pomm.'],[b(3),'Kutsu droon tagasi.']]],
  ['Paadis',[[b(B.r2)+', '+b(B.l2),'Gaas ja tagurpidi.'],['Vasak pulk','Tüür.'],[b(2),'Astu maale.'],[b(3),'Kiikar.'],[b(5),'Purjed üles või alla.']]],
  ['Allveelaevas',[[b(B.r2)+', '+b(B.l2),'Tõuse ja sukeldu.'],['Vasak pulk','Edasi, tagasi ja tüür.'],[b(3),'Periskoop, sügaval ninaaken: parem pulk suunab lampi.'],[b(5),'Sonar, siis haarats, siis tagasi rooli.'],['Sonar','Vasak pulk keerab kiirt, ette ja taha muudab kaugust. '+b(0)+' ütleb kaja kaptenile.'],['Haarats','Vasak pulk nihutab, '+b(0)+' laseb alla.'],[b(2),'Tõuse pinnale, kalda ääres astu maale.']]],
  ['Bussis, rongis ja taksos',[[b(2),'Sõiduvalikud ja väljumine.'],[b(3),'Kiirkeri.'],[b(4),'Vali sihtpeatus.'],[b(5),'Tõuse püsti või istu.'],['▶','Vaheta vaadet.']]],
  ['Hobusel ja suuskadel',[['Vasak pulk','Suuna, hobusel ka kiirus.'],[b(0),'Hüppa.'],[b(4)+', '+b(5),'Suuskadel õhus haarded.'],[b(2),'Maha, suusad võtab ära '+b(1)+'.']]]
]
