// B1982: everything the keyboard does, within reach of a game controller. Pure tables and rules for gamepad.js,
// actions.js, rumble.js and hud.js; the buttons outside a room are in gamepad-rules.js.
import {B,mark} from './pad-buttons.js'
import {restMark,plainWords} from './pad-street-rules.js'

const digits={[B.left]:'Digit1',[B.down]:'Digit2',[B.up]:'Digit3',[B.right]:'Digit4'} // left to right as on a dance mat
const Y=B.triangle,L=B.l1,R=B.r1
// What the buttons hold in a room (a mini-game), over the ones of the street. Any other room has Y for F and L1 for Q.
export const rooms={
  band:{...digits,[B.l2]:'Digit5',[L]:'Digit6',[R]:'Digit7',[B.r2]:'Digit8',[Y]:'KeyF'},
  laulupidu:{...digits,[Y]:'KeyF'},
  varvitehas:digits,
  gym:{...digits,[Y]:'KeyF',[R]:'KeyT'},
  bar:{...digits,[R]:'KeyG'},
  kasiino:{[Y]:'KeyF',[L]:'KeyQ',[R]:'KeyT'},
  race:{...digits,[L]:'KeyR',[R]:'KeyT'},
  rahvamaja:{...digits,[L]:'Digit5',[Y]:'KeyF',[R]:'KeyJ'},
  skate:{[Y]:'KeyF',[L]:'KeyQ',[R]:'KeyR'},
  touksiliit:{[R]:'KeyG'},
  home:{[L]:'KeyQ',[R]:'KeyB',[Y]:'KeyF'}
}
const other={[Y]:'KeyF',[L]:'KeyQ'}
export const roomKey=(room,i)=>room?(rooms[room]||other)[i]??null:null
// B2140: what a button of the street would press there is not pressed when the room has the same key on a button of its own.
export const roomHas=(room,code)=>!!room&&Object.values(rooms[room]||other).includes(code)

// B2140: over the game but no window of the page (pad-extras.js layer): the key each button sends. '' is the pointer's own press.
export const layers={
  lockpick:{[B.cross]:'Space',[B.square]:'KeyE',[B.circle]:'Escape'},
  robe:{[B.circle]:'Escape',[B.options]:'Enter'},
  retro:{[B.r2]:'Space',[B.cross]:'Space',[L]:'Digit1',[R]:'Digit2',[B.circle]:'Escape'},
  design:{[B.cross]:'',[B.circle]:'Escape',[B.square]:'Delete',[Y]:'KeyR',[L]:'ShiftLeft',[R]:'KeyE',[B.right]:'KeyQ',[B.left]:'KeyZ',[B.up]:'KeyF',[B.down]:'KeyT',[B.options]:'KeyB'},
  // B2068: furnishing on foot: the sticks walk and look as always. LB held is the finer step.
  furnish:{[B.cross]:'KeyE',[B.circle]:'Escape',[B.square]:'Delete',[Y]:'KeyR',[L]:'ShiftLeft',[R]:'KeyF',[B.left]:'KeyZ',[B.down]:'KeyT',[B.options]:'KeyB'},
  // B2080: chips on the cloth of roulette: the D-pad or the left stick goes from place to place.
  rulett:{[B.cross]:'KeyE',[B.circle]:'KeyX',[Y]:'KeyF',[L]:'KeyQ',[R]:'KeyT',[B.l2]:'KeyC',[B.left]:'ArrowLeft',[B.right]:'ArrowRight',[B.up]:'ArrowUp',[B.down]:'ArrowDown',[B.options]:'Tab'},
  // B2082: at a machine: spin or choose, less, more, the table of pays, the D-pad in the bonus round; at the wheel of fortune: push, the odds.
  automaat:{[B.cross]:'KeyE',[B.circle]:'KeyX',[Y]:'KeyF',[L]:'KeyQ',[R]:'KeyT',[B.left]:'ArrowLeft',[B.right]:'ArrowRight',[B.up]:'ArrowUp',[B.down]:'ArrowDown',[B.options]:'Tab'},
  onneratas:{[B.cross]:'KeyE',[B.circle]:'KeyX',[Y]:'KeyF',[B.options]:'Tab'},
  // B2184: billiards: the left stick aims and sets the strength, the right one aims finely, the triggers strength, the D-pad where the ball is hit.
  piljard:{[B.cross]:'KeyE',[B.circle]:'KeyX',[Y]:'KeyC',[B.square]:'KeyF',[L]:'ShiftLeft',[R]:'KeyR',[B.left]:'ArrowLeft',[B.right]:'ArrowRight',[B.up]:'ArrowUp',[B.down]:'ArrowDown',[B.options]:'KeyQ'},
  // B2184: poker at home: raise or start, pay or neighbours, fold, the size or the length.
  kodupokker:{[B.cross]:'KeyE',[B.circle]:'KeyX',[Y]:'KeyF',[L]:'KeyQ',[R]:'KeyT'},
  // B2081: at the blackjack table: a chip or a card, enough, back or split, the chip's value or double.
  blackjack:{[B.cross]:'KeyE',[B.circle]:'KeyX',[Y]:'KeyF',[L]:'KeyQ',[R]:'KeyT',[B.options]:'Tab'},
  veil:{[B.cross]:'',[B.circle]:'Escape'}
}
export const layerMark=(name,key,xbox)=>{const code=codeOf(key),i=Object.keys(layers[name]).find(i=>layers[name][i]===(key&&code));return i==null?null:mark(+i,xbox)}
const codeOf=key=>/^\d$/.test(key)?'Digit'+key:/^[A-Z]$/.test(key)?'Key'+key:key==='Esc'?'Escape':key==='Del'?'Delete':key==='Shift'?'ShiftLeft':key

// The mark of the button that holds a key in this room, or null: 'F' is Y, '3' is the D-pad's ▲.
export function roomMark(room,key,xbox){
  if(!room)return null
  const code=codeOf(key),i=Object.entries(rooms[room]||other).find(([,c])=>c===code)?.[0]
  return i==null?null:mark(+i,xbox)
}
// A room's own line ("F taktis · E lahku") with the controller's marks. A letter counts as a key only as one
// stands in these lines: alone, before a small letter, a comma, a slash, "ja" or the end.
export function forPad(text,room,xbox){
  if(text.startsWith('🎮'))return text
  const fixed={E:mark(B.square,xbox),X:mark(B.circle,xbox)},own=k=>roomMark(room,k,xbox)||fixed[k]||(/[MCO]/.test(k)?restMark(k,xbox):null)
  return plainWords(text.replace(/\bA vasak, D parem käsi\b/g,'pulk vasakule vasak, paremale parem käsi').replace(/\bA (?:ja|\/) D\b/g,'\u0001').replace(/\bWASD\b|\bW(?= )/g,'\u0001')
    .replace(/(?<![\p{L}\d–])([1-9])–([1-9])(?![\p{L}\d])/gu,(s,a,b)=>{const m=[];for(let n=+a;n<=+b;n++)m.push(roomMark(room,String(n),xbox));return m.every(Boolean)?m.join(' '):s})
    .replace(/(?<![\p{L}\d])([A-Z])(?=(?:\s+(?:[\p{Ll}·/]|$)|\s{2,}|,|\)|$))/gu,(s,k)=>own(k)||s)
    .replace(/\u0001 (\p{L}+)vad(?!\p{L})/gu,'vasak pulk $1b').replace(/\u0001/g,'vasak pulk'),xbox)
}
// The drawing board's and the wardrobe's own line, by their layer.
// The mark in front keeps the room's own rules (forPad) off it.
export const forLayer=(text,name,xbox)=>'🎮 '+text.replace('klõpsa eset ja lohista',layerMark(name,'',xbox)+' hoides liigub ese').replace('klõpsa kohale',layerMark(name,'',xbox)+' paneb paika').replace(/(?<![\p{L}\d])(Enter|Esc|Del|Space|Shift|Q\/E|[A-Z])(?= \p{Ll}|,| 10)/gu,(s,k)=>k==='Q/E'?layerMark(name,'Q',xbox)+'/'+layerMark(name,'E',xbox):layerMark(name,k,xbox)||s)

// What has no button of its own: the wheel (LB held, pad-wheel.js) and ☰ → Tegevused. s: {mode, foot, ride, room (in a
// mini-game), fists, drone, umbrella ('open', 'shut' or null), courier (what J does now), cruise, talking, listed (codes
// already in the list), more: rows of other modules (pad-extras.js)}.
export function padRows(s){
  const rows=[...s.more||[]].filter(r=>!s.listed?.includes(r.code)),add=(code,label,o)=>s.listed?.includes(code)||rows.some(r=>r.code===code&&!o)||rows.push({code,label,...o})
  const mode=s.mode||(s.ride?'drive':s.foot?'foot':'seat'),street=!s.room&&['foot','drive','horse','ski','seat'].includes(mode)
  if(s.foot&&!s.room){
    if(s.fists)add('Digit9','Tuulerattalöök')
    if(s.courier)add('KeyJ',s.courier)
    add('Digit5','Mullibazooka')
    if(s.drone)add('Digit6','Lennuta drooni')
  }
  if(s.umbrella&&street){
    add('Slash',s.umbrella==='open'?'Sule vihmavari':'Ava vihmavari')
    add('Slash','Vali vihmavari',{long:true})
  }
  if(s.foot&&!s.room){
    add('Digit8','Vaata kiikriga')
    add('KeyG','Kuku pikali')
    add('Period','Kaamera teise õla taha')
  }
  if(mode==='drive'&&s.cruise&&!s.room){add('Digit0','Vaheta rusikad ja relv');add('KeyR','Osta padruneid')}
  if(street||s.room)add('Comma','Vaheta vaadet')
  if(mode!=='heli'||s.room)add('Enter','Kirjuta vestlusse')
  add('Backquote',s.talking?'Lõpeta rääkimine':'Räägi lähedastega',{talk:true})
  if(street){
    add('KeyP','Vaheta rahurežiimi')
    add('Equal','Lähenda väikest kaarti');add('Minus','Kaugenda väikest kaarti')
  }
  if(s.ride)add('KeyM','Ava kaart')
  return rows
}
// The View (Create) button: let go at once is the phone, held this long the map. A DualSense has its touchpad for the map too.
export const MAP_HOLD=.35
