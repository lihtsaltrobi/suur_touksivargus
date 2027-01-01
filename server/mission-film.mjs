// B2013: the shared scenes and the talk of a mission by the server's clock (rules: public/scene-rules.js), for
// server/mission.mjs. run.film = {i, at, end, cast: who stands in it, who: who still counts, skip, seen: m -> {t, words}}.
// The scene ends by the clock whatever the pages say; they are only asked who watches and who wants to skip.
import {readFileSync} from 'node:fs'
import {F,lasts,need,queue,times} from '../public/scene-rules.js'

// B2352: how long the longer clips take (tools/voice-times.mjs).
try{for(const [id,ms] of Object.entries(JSON.parse(readFileSync(new URL('../public/voice/times.json',import.meta.url),'utf8'))))times.set(id,ms)}catch{}

// Step i is about to begin: true when its scene comes first. Once a step: not when it is begun again, nor after a restart.
export function open(run,def,list,now){
  if(run.filmed===run.i)return false
  run.filmed=run.i
  const secs=lasts(def,run.i)
  if(!secs||!list.length)return false
  const who=[...list].sort((a,b)=>a-b),at=now+F.lead
  run.film={i:run.i,at,end:at+Math.ceil(secs*1000),cast:who,who:[...who],skip:new Set(),seen:new Map(),told:-1}
  run.spoken=[]
  return true
}
const heard=(f,m,now)=>now-(f.seen.get(m)?.t??-1e15)<F.silent
// Those whose word counts. A page that has not said a word yet counts at first, so that the quickest one does not decide alone.
const watching=(f,now)=>f.who.filter(m=>now<f.at+F.grace&&!f.seen.has(m)||heard(f,m,now)&&!f.seen.get(m).words)
export function count(f,now){const w=watching(f,now);return {of:w.length,need:need(w.length),votes:w.filter(m=>f.skip.has(m)).length}}
// A page's word: {on: true, words?: it cannot show the scene, only the words} every two seconds, {skip: true} once. True when the others should know.
export function word(run,m,o,now){
  const f=run.film
  if(!f||o.run!==run.run||o.step!==f.i||!f.who.includes(m))return false
  if(o.on===true)f.seen.set(m,{t:now,words:o.words===true})
  if(o.skip===true&&!f.skip.has(m)){f.skip.add(m);f.seen.set(m,{t:now,words:false})}
  return tell(run,now)
}
function tell(run,now){
  const f=run.film,c=count(f,now),key=c.votes*100+c.need
  if(f.told===key)return false
  f.told=key;run.rev++;return true
}
export function drop(run,m){const f=run.film;if(f?.who.includes(m)){f.who=f.who.filter(q=>q!==m);run.rev++}}
// True when it is over: played, skipped, or nobody there any more to see it.
export function done(run,now){
  const f=run.film,c=count(f,now)
  tell(run,now)
  if(now>=f.end||!f.who.length||c.need&&c.votes>=c.need||now>f.at+F.grace&&!f.who.some(m=>heard(f,m,now))){run.film=null;return true}
  return false
}
export const filmView=(f,now)=>{const {votes,need}=count(f,now);return {i:f.i,at:f.at,end:f.end,cast:f.cast,who:f.who,votes,need,skip:[...f.skip]}}

// ---- The talk of the part that begins, once a run.
export function speak(run,def,now){
  const key=run.i+'/'+run.k,said=run.spoke??=new Set(),rows=run.spoken||[]
  run.spoken=said.has(key)?rows.filter(q=>q.at<=now&&q.to>now):queue(rows,def,run.i,run.k,run.chose,now)
  said.add(key)
}
export const talkView=(run,now)=>(run.spoken||[]).filter(q=>q.to>now).map(({i,k,n,at,to})=>({i,k,n,at,to}))
