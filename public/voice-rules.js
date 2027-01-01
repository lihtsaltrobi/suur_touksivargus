// B1517: the id of a spoken line's clip (public/voice/<id>.ogg), the same in tools/voice-lines.mjs and the game.
// cyrb53 of the tidied text, base 36: short, stable while the words stay, and new when they change.
// Quotes round a whole line are the bubble's, not the words'.
export function voiceText(t){
  const s=String(t).replace(/\s+/g,' ').trim(),m=s.match(/^["„“«]([^"„“”«»]+)["“”»]$/)
  return m?m[1].trim():s
}
export function voiceId(t){
  const s=voiceText(t);let h1=0xdeadbeef,h2=0x41c6ce57
  for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);h1=Math.imul(h1^c,2654435761);h2=Math.imul(h2^c,1597334677)}
  h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909)
  h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909)
  return (4294967296*(2097151&h2)+(h1>>>0)).toString(36)
}
// How loud a clip plays at distance d (m): full within 3 m, gone at 40 m; quiet overall.
export const voiceNear=3,voiceFar=40,voiceLevel=.55,voiceMost=3
export function voiceGain(d){
  if(!(d>=0))return voiceLevel
  if(d>=voiceFar)return 0
  return voiceLevel*Math.min(1,voiceNear/Math.max(voiceNear,d))**.8*(1-Math.max(0,d-voiceFar*.7)/(voiceFar*.3))
}
// The ids to try for a shown line: as it is, and without a "Name: " in front (toasts quote the speaker that way).
export function voiceIds(text){
  const t=voiceText(text),out=[voiceId(t)],m=t.match(/^[^:„"«]{1,30}:\s*(.+)$/)
  if(m)out.push(voiceId(m[1]))
  return out
}
// B2308: the words within „…“, one after another, a quote inside a quote left in its place: a told line („Aitäh!“ Vello naeratab. „Head teed!“)
// is heard without what the game tells between them.
export function quotes(text){
  const t=String(text),out=[];let deep=0,from=0
  for(let i=0;i<t.length;i++){
    if(t[i]==='„'){if(!deep++)from=i+1}
    else if(deep&&(t[i]==='"'||t[i]==='“'||t[i]==='”')&&!--deep)out.push(voiceText(t.slice(from,i)))
  }
  return out.filter(q=>/\p{L}/u.test(q))
}
// What of a shown text is said aloud: all of it, or the quotes in it.
export const spokenParts=text=>{const q=quotes(text);return q.length?q:[voiceText(text)]}
// Any module that shows words in someone's mouth calls speak(text, where); voice.js plays the clip if there is one.
// where: an Object3D (its world position), {x,y,z}, or nothing for a voice at the ears. No sink (node, tests): nothing.
let sink=null
export const voiceSink=f=>{sink=f}
// B1293: and faces.js moves the mouth of whoever says it, voiced or not.
let mouth=null
export const lineSink=f=>{mouth=f}
let failed=false
// who: B2352: whose turn it is, if that is not the one who stands there: the talk of a mission is one voice at a time, whoever speaks.
export function speak(text,where,who){
  if(typeof text!=='string')return
  if(sink)try{sink(text,where,who)}catch(e){if(!failed){failed=true;console.error('voice:',e)}} // told once: a silent failure here went unseen (B2308)
  if(mouth&&where)try{mouth(text,where)}catch{}
}
// B2352: the worker of one's waste firm may be a man or a woman: the same words are recorded twice, hers under the id with a w behind it.
export const staff={woman:false}
// The player, without the browser: ids is the Set of voiced lines (null: try any), load(id) → Promise of a decoded
// buffer or null, audio() → {ctx,master} or null while muted, play(buffer,gain,at,a,wait) → {stop(),done()}; wait: seconds until it begins.
// A missing or broken clip is remembered and never asked for again; at most `most` play at once, a speaker's new
// line cuts its old one, a line too far away to hear is not even loaded.
// B2308: a text without a clip of its own is heard by its quotes, one after another. A line that sounds already is not begun
// again (a bubble and a toast show the same words), and whoever has no place is one speaker: the voice at the ears.
export const between=.3 // seconds between two quotes
// B1982: a decoded line is a third of a megabyte or more and a drive hears a dozen a minute, all kept for good. The last
// `clipsKept` heard stay for a line said again soon; an older one comes from the browser's own cache of files.
export const clipsKept=12
export function voicePlayer({ids=null,load,audio,play,ears=()=>({x:0,y:0,z:0}),most=voiceMost}){
  const clips=new Map(),missing=new Set(),playing=[],turns=new Map()
  const stats={asked:0,played:0,missing:0,busy:0,muted:0}
  async function fetched(id){
    const clip=clips.get(id)||Promise.resolve().then(()=>load(id)).catch(()=>null)
    clips.delete(id);clips.set(id,clip);if(clips.size>clipsKept)clips.delete(clips.keys().next().value)
    const buffer=await clip
    if(!buffer){clips.delete(id);if(!missing.has(id)){missing.add(id);stats.missing++}}
    return buffer
  }
  const hush=who=>{for(let i=playing.length;i--;)if(playing[i].who===who){playing[i].stop();playing.splice(i,1)}}
  async function say(text,at,who=at,of=null){
    stats.asked++
    const there=i=>(!ids||ids.has(i))&&!missing.has(i),her=i=>staff.woman&&ids?.has(i+'w')?i+'w':i,whole=voiceIds(text).map(her).find(there)
    const list=whole?[whole]:quotes(text).map(t=>her(voiceId(t))).filter(there)
    if(!list.length)return false
    who??='ears'
    if(!audio()){stats.muted++;return false}
    const e=ears(),d=at?Math.hypot(at.x-e.x,(at.y??e.y)-e.y,at.z-e.z):0,gain=voiceGain(d)
    if(!(gain>0))return false
    for(let i=playing.length;i--;)if(playing[i].done())playing.splice(i,1)
    const key=list.join();if(playing.some(q=>q.key===key)||[...turns.values()].some(t=>t.key===key))return false
    hush(who)
    if(playing.length>=most){stats.busy++;return false}
    const turn={key};turns.set(who,turn)
    const buffers=(await Promise.all(list.map(fetched))).filter(Boolean)
    if(turns.get(who)!==turn)return false // they said something else meanwhile
    turns.delete(who)
    const a=audio()
    if(!buffers.length||!a||playing.length>=most)return false
    let wait=0
    const run=buffers.map(b=>{const p=play(b,gain,at,a,wait);wait+=(b.duration||0)+between;return p})
    playing.push({who,key,of,run,stop(){for(const p of run)p.stop()},done:()=>run.every(p=>p.done())});stats.played++
    return true
  }
  return {say,stats,missing,playing}
}
