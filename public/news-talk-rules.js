// B1834: what an edition of the news talks may be, how long it lives and when a pair tells one of them. An edition is
// public/news-talk/<date>.json: {date, talks: [{about, lines: [[0|1, words], …], days?, when?}]}, written by hand in our
// own words (tools/news-talk.mjs, docs/news-talk.md). 0 and 1 are the two who talk: a talk fits any pair, two men, two
// women or one of each, so every line may be read in more than one voice. Pure, for the server, the page, the tool and
// the tests.
import {voiceId} from './voice-rules.js'

export const life=3,longest=90 // days a talk lives, the day of the edition the first; letters in a line, as in chats-talk.js
const zone=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Tallinn',year:'numeric',month:'2-digit',day:'2-digit'})
export const dateAt=ms=>zone.format(ms)
const dayOf=date=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(date);if(!m)return NaN;const n=Date.UTC(+m[1],m[2]-1,+m[3]);return new Date(n).toISOString().slice(0,10)===date?n/864e5:NaN}
// Whole days since the edition's date by the calendar of Tallinn; below 0 before it.
export const age=(date,ms)=>dayOf(dateAt(ms))-dayOf(date)
export const alive=(date,ms,days=life)=>{const n=age(date,ms);return n>=0&&n<Math.min(life,days)}

const plain=o=>!!o&&typeof o==='object'&&!Array.isArray(o),seasons=['winter','spring','summer','autumn']
// What is wrong with an edition's form, as short sentences; none: it may be shown. The words themselves (names, brands,
// what was copied) are for the tool's check.
export function problems(e){
  if(!plain(e))return ['not an edition']
  const out=[]
  if(typeof e.date!=='string'||!Number.isFinite(dayOf(e.date)))out.push('date: '+String(e.date).slice(0,20))
  if(!Array.isArray(e.talks)||e.talks.length<3||e.talks.length>5)return [...out,'three to five talks']
  const abouts=new Set()
  e.talks.forEach((t,i)=>{
    const say=s=>out.push('talk '+(i+1)+': '+s)
    if(!plain(t)||typeof t.about!=='string'||!t.about||t.about.length>30)return say('no about')
    if(abouts.has(t.about))say('the same subject twice');abouts.add(t.about)
    if(t.days!==undefined&&!(Number.isInteger(t.days)&&t.days>=1&&t.days<=life))say('days 1 to '+life)
    if(t.when!==undefined&&!(plain(t.when)&&Object.keys(t.when).join()==='season'&&Array.isArray(t.when.season)&&t.when.season.length&&t.when.season.every(s=>seasons.includes(s))))say('when: only {season: […]}')
    if(!Array.isArray(t.lines)||t.lines.length<4||t.lines.length>6)return say('four to six lines')
    t.lines.forEach((l,k)=>{
      const no=s=>say('line '+(k+1)+' '+s)
      if(!Array.isArray(l)||l.length!==2||l[0]!==k%2)return no('is not the turn of '+k%2)
      if(typeof l[1]!=='string')return no('has no words')
      if(l[1].length>longest)no('is longer than '+longest)
      // Numbers as words, for the voices; no signs that a page or a voice would stumble over.
      if(!/^\p{Lu}[\p{L} ,.!?„“:–-]*[.!?]$/u.test(l[1])||/ {2}| [,.!?]/.test(l[1]))no('is not a plain sentence')
    })
  })
  return out
}

// The voices of the two in a pair, as in chats-talk.js, and the clip of a line in a voice (public/voice/<name>.ogg).
export const voices={mm:['m','m2'],mw:['m','w'],ww:['w','w2']}
export const clipName=(voice,text)=>'n'+voiceId(voice+': '+text)
export const idOf=t=>voiceId(t.lines.map(l=>l[1]).join('|')).slice(0,7)
// An edition's talk as the pair tells it, in the form of chats-talk.js.
export function told(t,pair){
  const lines=t.lines.map(([k,text])=>[voices[pair][k],text])
  return {news:true,id:idOf(t),about:t.about,when:t.when||null,lines,clips:lines.map(([g,text])=>clipName(g,text))}
}
// Every line in every voice it needs: the rows of voice/lines.json.
export function rows(e){
  const out=new Map()
  for(const t of e.talks)for(const pair in voices)for(const [voice,text] of told(t,pair).lines){
    const id=clipName(voice,text);out.set(id,{id,text,speaker:'news-talk:'+voice,voice,file:'public/news-talk/'+e.date+'.json'})
  }
  return [...out.values()]
}

// ---- When. since: how many usual talks the player has heard after the last news talk: at least `between`, then a half.
export const between=3
export const turn=(since,roll)=>since>=between&&roll<.5
// The news talk a pair begins, or null: alive, fit for the season, not heard before and not what a pair near by tells.
export function pickNews(e,pair,{ms,season,heard,near=[],roll=0}){
  if(!e||!voices[pair])return null
  const list=e.talks.filter(t=>alive(e.date,ms,t.days)&&(!t.when||t.when.season.includes(season))&&!heard.includes(idOf(t))&&!near.some(q=>q.id===idOf(t)||q.about===t.about))
  return list.length?told(list[Math.min(list.length-1,Math.floor(roll*list.length))],pair):null
}
// The ids the player has heard, kept as a short string: the last sixty are far more than ever live at once.
export const memoryKey='newsHeard'
export const recall=text=>String(text||'').split(',').filter((id,i,all)=>/^[0-9a-z]{4,7}$/.test(id)&&all.indexOf(id)===i).slice(-60)
