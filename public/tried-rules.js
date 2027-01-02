// B2457: what marks a thing of the almanac (almanac-list.js) as tried, and what is kept of it (progress key 'proovitud'). Pure.
// What is heard in the game is a short text, its kind first: 'press Istu lennukisse', 'sent zoo.o=ticket', 'room gym', 'deed linked',
// 'paid taxi', 'app vilks'. An entry's `tried` names those it is marked by; `is`, `near`, `went` and `did` are looked at instead.
export const MOST=240 // ids kept: some 5 kB at the most (progress-rules.js keyCap)
export const fresh=()=>({open:false,done:[]})
// open: the page has been opened, so the list is worth fetching in the next game too.
export function revive(s){
  if(!s||typeof s!=='object')return fresh()
  return {open:s.open===true,done:Array.isArray(s.done)?[...new Set(s.done.filter(k=>typeof k==='string'&&/^[a-z]{2,20}$/.test(k)))].slice(0,MOST):[]}
}
// The texts of a message to the server: its names, and the words that say which it is. What a player writes is not among them.
const word=/^[a-z-]{1,16}$/i
export function sentAs(m){
  const out=[]
  for(const k in m){
    out.push('sent '+k);const v=m[k]
    if(v&&typeof v==='object'&&!Array.isArray(v))for(const s in v){out.push('sent '+k+'.'+s);if(typeof v[s]==='string'&&word.test(v[s]))out.push('sent '+k+'.'+s+'='+v[s])}
  }
  return out
}
export function marks(t,heard){
  const at=heard.indexOf(' '),kind=heard.slice(0,at),what=heard.slice(at+1),l=t.tried?.[kind]
  return Array.isArray(l)?kind==='press'?l.some(s=>what.startsWith(s)):l.includes(what):!!l&&l===what
}
// state: {p, G, stats, copter}; at: the entry's places; city: whether the player is out in it.
export function stands(t,state,at,city){
  const c=t.tried||{}
  if(c.is?.(state))return true
  return !!c.near&&city&&at.some(q=>Math.hypot(q.x-state.p.x,q.z-state.p.z)<c.near)
}
// From the book of results (stats-rules.js): metres gone in some way, or a count.
export function before(t,book){
  const c=t.tried||{}
  return !!c.did&&book?.all?.[c.did]>0||Object.entries(c.went||{}).some(([way,m])=>book?.far?.[way]>=m)
}
// What to try next: the nearest ones not tried, each of another group, those that ask for nothing first. l: [{t, d}]
export function next(l,done,n=3){
  const out=[],groups=new Set(),cost=q=>q.d*(q.t.needs?3:1)+(q.t.needs?300:0)
  for(const q of l.filter(q=>Number.isFinite(q.d)&&!done.has(q.t.id)).sort((a,b)=>cost(a)-cost(b))){
    if(groups.has(q.t.group))continue
    groups.add(q.t.group);out.push(q);if(out.length===n)break
  }
  return out
}
