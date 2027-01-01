// B2346: how long one has played. What counts, whose time who may see, and the words. Pure: the server (server/playtime.mjs, server/msg/playtime.mjs),
// the statistics (stats.js) and the tests read it. Time gives no money and no advantage: nothing but these pages may read it.
import {isAway,away} from './away-rules.js'

// Whose time others see, the one place where it is decided: 'nobody', 'everybody' or 'choice' (each says in the statistics whether theirs
// is seen, and until then it is not). While it is 'nobody' the server sends nobody's time but one's own.
export const others='nobody'
export const shownTo=(mode,own,open)=>!!own||mode==='everybody'||mode==='choice'&&!!open

// The same as the costs of one's things (costs-rules.js): a player is there until three minutes after the last thing they did themselves
// (away-rules.js: a key, a click, a touch, the mouse, in the game or in any of its windows, a walk or a drive that got somewhere).
// For the time alone also: a button or stick of a controller and talking (press), and somebody carried along or watching a mission's
// scene, or talking, is there for ten minutes after the last thing they did.
export const along=10*60e3
// p: the server's copy of a player. since: when this connection was made, which is no sign of anybody.
export const last=p=>Math.max(p.active||0,p.press||0)
export const playing=(p,now,watching=false,after=away.after)=>{
  const t=last(p)
  return !(t<=p.since)&&!isAway(t,now,watching||p.seat||p.bus||p.talk?Math.max(after,along):after)
}

// ---- The days of Tallinn, as whole numbers, so that a week is counted by subtraction.
const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Tallinn',year:'numeric',month:'2-digit',day:'2-digit'})
export const dayOf=ms=>{const [y,m,d]=parts.format(ms).split('-').map(Number);return Date.UTC(y,m-1,d)/864e5}
export const mondayOf=day=>day-(day+3)%7 // day 0 was a Thursday
export const dateOf=day=>{const t=new Date(day*864e5);return t.getUTCDate()+'.'+(t.getUTCMonth()+1)+'.'+t.getUTCFullYear()}

// '1 h 20 min', whole minutes.
export function words(ms){
  const min=Math.floor(Math.max(0,ms||0)/60e3),h=Math.floor(min/60)
  return h?h+' h'+(min%60?' '+min%60+' min':''):min?min+' min':'alla minuti'
}
// What the server sends, checked: {today, week, all: ms, from: day, mode, open}.
export const validTime=o=>!!o&&['today','week','all','from'].every(k=>Number.isFinite(o[k])&&o[k]>=0)
