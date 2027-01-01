// B2013: the scenes a whole party sees together and what is said during play: the rules, pure, for the server
// (server/mission-film.mjs), the page (mission-scenes.js, mission-talk.js), the voice tool and the tests. How one is
// written: docs/missions.md. A step's `scene` is played before the step begins:
//   {at: {x,z,a}, told: two sentences for who missed it, cast: [{who, at: [side, ahead], face?}], party?: six places [side, ahead],
//    look?: [side, ahead] where the party looks, shots, lines: [{who, text}], fixed?}
// in the frame of cutscene-rules.js. A part's `talk` is said while it is played: [{who, text, wait?, keep?, when?}].
// who: a character of the mission's own `folk` {id: {name, voice, look, profile}}.
import {validate,length,sample} from './cutscene-rules.js'
import {people,personOf} from './mission-people.js'
import {codes} from './waste-story-people.js'
import {voiceId} from './voice-rules.js'

export const F={
  lead:1200,           // ms from the server's word to the first picture, so that every page has it in time
  grace:3000,          // so long a page may take to say that it is watching; until then it counts as if it were
  beat:2000,silent:6000, // a watching page says so this often, and is not waited for after so long without a word
  most:60,total:90,    // seconds: one scene, all of a mission's together
  words:110,           // letters of a line: two rows on a phone
  told:240,
  near:150             // metres from the step's checkpoint or the last goal to the scene
}
export const T={first:1200,gap:350,late:15e3,most:8}
export const voices=['m','w','m2','w2',...codes]
// The six places when a scene names none: a shallow arc, filled from the middle.
export const places=[[-.55,-1.6],[.55,-1.6],[-1.65,-1.35],[1.65,-1.35],[-2.7,-.9],[2.7,-.9]]

export const peopleOf=def=>def?.folk||{}
export const personIn=(def,who)=>Object.hasOwn(peopleOf(def),who)?peopleOf(def)[who]:personOf(who) // or a companion of the whole story (B2012)
// The characters as cutscene.js wants them.
export const characters=def=>Object.fromEntries(Object.entries({...people,...peopleOf(def)}).map(([id,q])=>[id,{name:q.name,voice:q.voice,...q.mask&&{mask:q.mask},...q.ghost&&{ghost:true},...q.profile&&{look:{index:q.look||0,profile:q.profile}}}]))
export const scriptOf=(def,i)=>{
  const s=def.steps[i]?.scene
  return s?{id:def.id+'/'+def.steps[i].id,anchor:'place',fixed:s.fixed,actors:(s.cast||[]).map(a=>({...a,face:a.face||'anchor'})),shots:s.shots,lines:s.lines}:null
}
export const lasts=(def,i)=>{const s=scriptOf(def,i);return s?length(s):0}
// Where the nth of the party stands and what they look at.
export const placeOf=(s,n)=>(s.party||places)[n%6]
export const lookOf=s=>s.look||s.cast?.[0]?.at||[0,0]
// What one is told who comes late to step i or comes back: of the last scene up to there.
export function toldAt(def,i,chose={}){
  for(let k=i;k>=0;k--){const s=def.steps[k];if(s?.scene&&(!s.when||s.when(chose)))return s.scene.told}
  return ''
}
// More than half of those watching: 1 of 1, 2 of 2, 2 of 3, 4 of 6.
export const need=watching=>watching?Math.floor(watching/2)+1:0

// ---- Talk. The server keeps one row of lines a run, each with its time; every page shows by the clock what is on now.
// rows: [{i, k, n, at, to, keep}]. A new part's lines wait for the one in the air and for those kept; the rest of the old part is dropped.
// B2352: times: {id of a clip: ms} for those that take longer than that; the server puts them in (server/mission-film.mjs), so that nobody's voice
// is cut by the next line and the words stay as long as it lasts.
export const times=new Map(),readMs=text=>Math.round(Math.max(2.4,Math.min(7,1.3+text.length*.065))*1000)
export const lineMs=text=>times.size?Math.max(readMs(text),times.get(voiceId(text))||0):readMs(text)
// B2014: besides the talk's own by number: 'quip:key:n' of the part's quips and 'asks:n[:option]' of an `answer`.
export function lineOf(def,q){
  const d=def?.steps[q.i]?.do[q.k];if(!d)return null
  if(typeof q.n!=='string')return d.talk?.[q.n]||null
  const [what,a,b,end]=q.n.split(':')
  if(what==='quip')return d.quips?.[a]?.[+b]||null
  if(what==='claims'){const c=d.claims?.[+a]?.pool[+b];return c?end?{who:c.who,text:c.end}:c:null} // B2394
  if(what==='guests'){const g=d.guests?.[+a];return g?.[b]||null} // B2394
  const ask=what==='asks'&&d.asks?.[+a];if(!ask)return null
  const o=b===undefined?ask:ask.options[+b];return o?b===undefined?ask:{who:o.who,text:o.say}:null
}
// Every line of a part, however it comes to be said.
export const linesOf=d=>[...d.talk||[],...(d.guests||[]).flatMap(g=>[g.tale,g.fits,g.slips]),...(d.claims||[]).flatMap(c=>c.pool.flatMap(q=>[{who:q.who,text:q.text},{who:q.who,text:q.end}])),...Object.values(d.quips||{}).flat(),...(d.asks||[]).flatMap(a=>[{who:a.who,text:a.text},...a.options.filter(o=>o.say).map(o=>({who:o.who,text:o.say}))])]
export function queue(rows,def,i,k,chose,now){
  const out=[];let t=now+T.first
  const put=(q,line,wait=0)=>{const at=t+wait*1000,to=at+lineMs(line.text);out.push({...q,at,to});t=to+T.gap}
  for(const q of rows)if(q.at<=now&&q.to>now){out.push(q);t=Math.max(t,q.to+T.gap)}
  for(const q of rows)if(q.keep&&q.at>now&&now-(q.due??q.at)<T.late){const line=lineOf(def,q);if(line)put({...q,due:q.due??q.at},line)}
  for(const [n,line] of (def.steps[i]?.do[k]?.talk||[]).entries())if(!line.when||line.when(chose))put({i,k,n,...line.keep&&{keep:true}},line,line.wait||0)
  // A kept line that would come much later than it was meant is out of date too.
  return out.filter(q=>q.due===undefined||q.at-q.due<T.late)
}
export const speaking=(rows,now)=>rows?.find(q=>q.at<=now&&now<q.to)||null

// ---- What is wrong with the scenes, the talk and the people of a definition (mission-rules.js faults asks).
const pair=v=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite),spot=q=>Number.isFinite(q?.x)&&Number.isFinite(q?.z)
export function sceneFaults(def,cpOf){
  const out=[],folk=characters(def);let sum=0,last=def.start
  for(const [id,q] of Object.entries(peopleOf(def)))if(!/^[a-z][a-z0-9]{0,15}$/.test(id)||!q.name||!voices.includes(q.voice))out.push('folk '+id)
  ;(def.steps||[]).forEach((s,i)=>{
    const no=t=>out.push('step '+s.id+' '+t),q=s.scene
    if(q){
      if(!spot(q.at)||!Number.isFinite(q.at.a))no('scene at')
      else if(![cpOf(def,i),last].some(o=>spot(o)&&Math.hypot(o.x-q.at.x,o.z-q.at.z)<=F.near))no('scene far from the step')
      if(typeof q.told!=='string'||q.told.length>F.told||(q.told.match(/[.!?…](?=\s|$)/g)||[]).length!==2)no('scene told: two sentences')
      if(q.party&&!(q.party.length===6&&q.party.every(pair)))no('scene party: six places')
      const at=[...(q.party||places),...(q.cast||[]).map(a=>a.at)].filter(pair)
      if(at.some((a,n)=>at.some((b,m)=>m>n&&Math.hypot(a[0]-b[0],a[1]-b[1])<.6)))no('scene: two in one place')
      if(q.look&&!pair(q.look))no('scene look')
      if(s.when&&typeof s.when!=='function')no('when')
      const bad=validate(scriptOf(def,i),folk)
      for(const b of bad)out.push(b)
      for(const l of q.lines||[])if(l?.text?.length>F.words)no('scene line too long: '+l.text)
      if(!bad.length){
        const script=scriptOf(def,i),all=length(script);sum+=all
        // The camera never goes through a head, also when all six stand there.
        for(let t=0;t<=all;t+=.1){const [x,y,z]=sample(script,t,all).pos;if(y<2.3&&at.some(a=>Math.hypot(a[0]-x,a[1]-z)<.8)){no('scene: the camera goes through somebody at '+t.toFixed(1)+' s');break}}
      }
    }
    for(const f of s.stand||[])if(!folk[f.who]?.look||!spot(f.at)||!Number.isFinite(f.at.a))no('stand '+f.who)
    for(const [k,d] of (s.do||[]).entries()){
      if(d.talk&&!(Array.isArray(d.talk)&&d.talk.filter(l=>!l.when).length<=T.most))no('part '+k+' talk')
      else for(const l of d.talk||[])if(!folk[l.who]||typeof l.text!=='string'||!l.text.trim()||l.text.length>F.words||l.wait!==undefined&&!(l.wait>=0&&l.wait<=60))no('part '+k+' talk: '+(l.text||l.who))
      for(const l of linesOf(d).slice(d.talk?.length||0))if(!folk[l.who]||typeof l.text!=='string'||!l.text.trim()||l.text.length>F.words)no('part '+k+' line: '+(l.text||l.who))
      last=d.to||d.at||d.spots?.[0]||last
    }
  })
  if(sum>F.total)out.push('scenes of '+Math.round(sum)+' s in all')
  return out
}
// Every line for tools/voice-lines.mjs, in its speaker's voice; not those of the missions for trying out.
export function voicedOf(list,{debug=false}={}){
  return list.filter(d=>debug||!d.debug).flatMap(d=>d.steps.flatMap(s=>[...s.scene?.lines||[],...s.do.flatMap(linesOf)])
    .map(l=>({who:l.who,voice:personIn(d,l.who).voice,text:l.text,file:'public/missions/'+d.id+'.js'})))
}
