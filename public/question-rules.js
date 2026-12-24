// B1967: a question somebody in the world asks (question.js), without the browser: whose question it is, how much room
// it takes, which key does what, and when walking off ends it. Pure, for the tests.
export const longest=230,most=5 // letters a bubble holds, answers that stand in one short list
export const reach=8 // m: who is looked for by the name in the title
// 'bubble': the words over the speaker's head. 'long': they stand above the answers, low on the screen, as a story told
// about somebody (tale) and a text too long for a bubble do.
export const formOf=(text,{tale=false}={})=>tale||String(text).length>longest?'long':'bubble'
// „Enn: „Tere!"" is said by Enn, whose name stands over the bubble: only the words are left.
export function words(text,name=''){
  const t=String(text).trim(),head=name&&t.startsWith(name+':')?t.slice(name.length+1).trim():t
  const m=/^[„"“]([^„"“”]*)[”"“]$/.exec(head)
  return m?m[1]:head
}
export const nameOf=title=>String(title).split(' · ')[0]
// The figure whose name stands in the title, the nearest within reach: list of {name,x,z}.
export function named(title,list,at){
  const t=String(title).toLowerCase();let best=null,bd=reach
  for(const e of list){
    const n=String(e.name||'').toLowerCase()
    // As a word of its own before the first dot: „Kaarel ja Andrus · …", „Kiigevanem Linda".
    const i=n.length<3?-1:t.split(' · ')[0].indexOf(n)
    if(i<0||/\p{L}/u.test(t[i-1]||'')||/\p{L}/u.test(t[i+n.length]||''))continue
    const d=Math.hypot(e.x-at.x,e.z-at.z);if(d<bd){bd=d;best=e}
  }
  return best
}
// An answer that takes money: a price in it that is not a pay (+€20, saad €20).
export const costs=label=>/€/.test(label)&&!/\+\s*€|saa[dn]?\s|teeni|tasu/i.test(label)
// The state: rows [{label,off}], on: the marked row or -1, at: ms it opened, sure: it came up by itself or takes money, so
// a key meant for something else must not answer it. quick: ms in which no key answers.
export const quick={asked:220,sudden:900}
export function begin(rows,now,{sudden=false}={}){
  const first=rows.findIndex(r=>!r.off),priced=first>=0&&costs(rows[first].label)
  return {rows,at:now,sudden,on:first>=0&&!priced&&!sudden?first:-1}
}
export function step(s,way){
  const free=s.rows.map((r,i)=>r.off?-1:i).filter(i=>i>=0);if(!free.length)return -1
  const i=free.indexOf(s.on);return free[i<0?(way>0?0:free.length-1):(i+way+free.length)%free.length]
}
// What a key does: {take:i}, {on:i}, {shut:true}, {walk:true} (it goes on to the legs), or {} (nothing, and it stops here).
export const walkKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','ArrowLeft','ArrowRight'])
export function press(s,code,now){
  if(walkKeys.has(code))return {walk:true}
  if(code==='KeyX'||code==='Escape')return {shut:true}
  if(code==='ArrowDown'||code==='ArrowUp')return {on:step(s,code==='ArrowDown'?1:-1)}
  const early=now-s.at<(s.sudden?quick.sudden:quick.asked)
  const n=/^(?:Digit|Numpad)([1-9])$/.exec(code)
  if(n){const i=n[1]-1;return !early&&s.rows[i]&&!s.rows[i].off?{take:i}:{}}
  if(code==='KeyE'||code==='Enter'){
    if(early)return {}
    // Nothing is marked yet (it costs, or came by itself): the first press only marks, the second takes.
    return s.on>=0&&!s.rows[s.on].off?{take:s.on}:{on:step(s,1)}
  }
  return {}
}
// How far one may go from the speaker before it counts as a no.
export const leash=d=>Math.max(6.5,d+4)
// Where the bubble's foot stands on the screen: over the head while that is in view, else at the edge it went out by.
export function place({x,y,front},box,view){
  const pad=8,w=box.w/2
  if(!front)return {x:view.w/2,y:view.top+box.h+pad,off:true}
  let px=Math.min(view.w-w-pad,Math.max(w+pad,x)),py=Math.min(view.bottom-pad,Math.max(view.top+box.h+pad,y))
  // B1972: beside or under what stands in the top corners (view.corners: {left,right,bottom}), not over it. Beside it only
  // as far as the tip still points at the head.
  for(const c of view.corners||[]){
    if(px+w<=c.left||px-w>=c.right||py-box.h>=c.bottom)continue
    const to=c.left+c.right<view.w?c.right+w+4:c.left-w-4
    if(Math.abs(to-x)<w*.8&&to-w>=pad&&to+w<=view.w-pad)px=to
    else if(c.bottom+box.h+pad<view.bottom)py=Math.max(py,c.bottom+box.h+pad)
  }
  return {x:px,y:py,off:Math.abs(px-x)>w*.8||Math.abs(py-y)>box.h}
}
