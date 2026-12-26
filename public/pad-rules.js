// B1982: everything the keyboard does, within reach of a game controller. Pure tables and rules for gamepad.js,
// actions.js, rumble.js and hud.js; the buttons outside a room are in gamepad-rules.js.
import {B} from './gamepad-rules.js'

const digits={[B.left]:'Digit1',[B.down]:'Digit2',[B.up]:'Digit3',[B.right]:'Digit4'} // left to right as on a dance mat
const Y=B.triangle,L=B.l1,R=B.r1
// What the buttons hold in a room (a mini-game), over the ones of the street. Any other room has Y for F and L1 for Q.
export const rooms={
  band:{...digits,[B.l2]:'Digit5',[L]:'Digit6',[R]:'Digit7',[B.r2]:'Digit8',[Y]:'KeyF'},
  laulupidu:{...digits,[Y]:'KeyF'},
  varvitehas:digits,
  gym:{...digits,[Y]:'KeyF',[R]:'KeyT'},
  bar:{...digits,[R]:'KeyG'},
  poker:{[Y]:'KeyF',[L]:'KeyQ',[R]:'KeyT'},
  race:{...digits,[L]:'KeyR',[R]:'KeyT'},
  rahvamaja:{...digits,[L]:'Digit5',[Y]:'KeyF',[R]:'KeyJ'},
  skate:{[Y]:'KeyF',[L]:'KeyQ',[R]:'KeyR'},
  touksiliit:{[R]:'KeyG'},
  home:{[L]:'KeyQ',[R]:'KeyB',[Y]:'KeyF'}
}
const other={[Y]:'KeyF',[L]:'KeyQ'}
export const roomKey=(room,i)=>room?(rooms[room]||other)[i]??null:null

const names={
  xbox:{0:'A',1:'B',2:'X',3:'Y',4:'LB',5:'RB',6:'LT',7:'RT',12:'▲',13:'▼',14:'◀',15:'▶'},
  ps:{0:'✕',1:'○',2:'□',3:'△',4:'L1',5:'R1',6:'L2',7:'R2',12:'▲',13:'▼',14:'◀',15:'▶'}
}
// The mark of the button that holds a key in this room, or null: 'F' is Y, '3' is the D-pad's ▲.
export function roomMark(room,key,xbox){
  if(!room)return null
  const code=/^\d$/.test(key)?'Digit'+key:'Key'+key,i=Object.entries(rooms[room]||other).find(([,c])=>c===code)?.[0]
  return i==null?null:names[xbox?'xbox':'ps'][i]
}
// A room's own line ("F taktis · E lahku") with the controller's marks. A letter counts as a key only as one
// stands in these lines: alone, before a small letter, a comma, a slash, "ja" or the end.
export function forPad(text,room,xbox){
  const fixed={E:xbox?'X':'□',X:xbox?'B':'○'}
  return text.replace(/\bA (?:ja|\/) D\b/g,'\u0001').replace(/\bWASD\b|\bW(?= )/g,'\u0001')
    .replace(/(?<![\p{L}\d–])([1-9])–([1-9])(?![\p{L}\d])/gu,(s,a,b)=>{const m=[];for(let n=+a;n<=+b;n++)m.push(roomMark(room,String(n),xbox));return m.every(Boolean)?m.join(' '):s})
    .replace(/(?<![\p{L}\d])([A-Z])(?=(?:\s+(?:[\p{Ll}·/]|$)|\s{2,}|,|$))/gu,(s,k)=>roomMark(room,k,xbox)||fixed[k]||s)
    .replace(/\bSpace\b/g,xbox?'A':'✕').replace(/\u0001 (\p{L}+)vad(?!\p{L})/gu,'vasak pulk $1b').replace(/\u0001/g,'vasak pulk')
}

// ☰ → Tegevused with a controller: what has no button of its own on the street. s: {foot, ride, fists, drone, umbrella
// ('open', 'shut' or null), wall, listed (codes already in the list)}.
export function padRows(s){
  const rows=[],add=(code,label)=>s.listed?.includes(code)||rows.push({code,label})
  if(s.foot){
    if(s.fists)add('Digit9','Tuulerattalöök')
    add('Digit5','Mullibazooka')
    if(s.drone)add('Digit6','Lennuta drooni')
    if(s.umbrella)add('Slash',s.umbrella==='open'?'Sule vihmavari':'Ava vihmavari')
    add('KeyG','Kuku pikali')
    add('Period','Kaamera teise õla taha')
  }
  add('Comma','Vaheta vaadet')
  add('Enter','Kirjuta vestlusse')
  add('KeyP','Vaheta rahurežiimi')
  if(s.ride)add('KeyM','Ava kaart')
  return rows
}
// The View (Create) button: let go at once is the phone, held this long the map. A DualSense has its touchpad for the map too.
export const MAP_HOLD=.35
