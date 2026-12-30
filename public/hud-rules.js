// B1650, B1651: what the HUD shows, and when. The player has to see the road, so there is one place for short messages
// and one message in it at a time (a toast, a new objective or the name of a place), the objective is a small chip once
// it has been read, and what cannot be used right now is not shown. Pure: hud.js draws it, input.js asks about the gun.

// ---- Messages: seconds on the screen by length, and the least a toast stays before the next one replaces it.
export const LEAST=1.2,PATIENCE=6
export const secondsFor=text=>Math.min(5,Math.max(2.4,1.2+[...text].length*.05))
// A long message in pieces of at most `most` characters, cut between its parts or sentences, else between words.
export function pages(text,most=70){
  const out=[]
  let line=''
  const put=(part,glue)=>{
    if(line&&[...line+glue+part].length>most){out.push(line);line=''}
    line=line?line+glue+part:part
  }
  for(const part of String(text).split(' · ')){
    if([...part].length<=most){put(part,' · ');continue}
    let glue=' · '
    for(const word of part.split(/(?<=[.!?:“”]) +/).flatMap(s=>[...s].length<=most?[s]:s.split(' '))){put(word,glue);glue=' '}
  }
  if(line)out.push(line)
  return out.length?out:['']
}
// kind: 'toast', 'goal' (a new objective), 'place' (the name of the place one comes into),
// B2272: 'chat' a line somebody wrote, 'ride' the name of the vehicle one got into, 'tip' how the game is played.
// What must be done at once goes before the other messages (urgent below).
const ranks={toast:0,goal:1,ride:1.5,chat:2,place:3,tip:4},stale=new Set(['place','ride'])
const rankOf=n=>n.kind==='toast'&&urgent(n.key)?-1:ranks[n.kind]
// The same words again within this many seconds are not said, unless the player did something for it.
export const REPEAT=60
export function notices(){
  let shown=null,queue=[],open=true
  const show=(n,now)=>{shown={...n,at:now,until:now+n.seconds[0],page:0,text:n.pages[0]}}
  const waits=()=>open&&queue.some(n=>n.kind==='toast')
  function next(now){
    queue=queue.filter(n=>!stale.has(n.kind)||now-n.asked<PATIENCE).sort((a,b)=>rankOf(a)-rankOf(b)||a.asked-b.asked)
    if(queue.length&&open)show(queue.shift(),now)
    else shown=null
  }
  const api={
    get shown(){return shown},get waiting(){return queue.length},
    push(n,now){
      const list=n.pages||[n.text],m={kind:'toast',...n,key:list.join('\n'),pages:list,seconds:list.map(t=>n.seconds||secondsFor(t)),asked:now}
      api.tick(now)
      if(shown?.kind===m.kind&&shown.key===m.key){shown.until=now+m.seconds[shown.page];return shown}
      // Of the other kinds one at most waits; the newest counts.
      queue=queue.filter(q=>m.kind==='toast'||m.kind==='chat'?q.kind!==m.kind||q.key!==m.key:q.kind!==m.kind)
      const busy=shown&&(m.kind==='toast'?shown.kind==='toast'&&now-shown.at<LEAST:rankOf(shown)<rankOf(m))||!open
      if(busy){
        queue.push(m)
        const same=queue.filter(q=>q.kind===m.kind)
        if(same.length>3)queue.splice(queue.indexOf(same[0]),1)
        return shown
      }
      // An objective that a toast covers before it was read comes back after it.
      if(shown&&open&&shown.kind!=='toast'&&shown.kind!==m.kind&&now-shown.at<2.5)queue.push({...shown,seconds:[3],pages:[shown.text],asked:now})
      show(m,now)
      return shown
    },
    drop(kind,now){queue=queue.filter(q=>q.kind!==kind);if(shown?.kind===kind)next(now);return shown},
    // room: whether there is place for a message now (screen.js); without it the next one waits.
    tick(now,room=open){
      open=room
      if(!shown){if(queue.length)next(now);return shown}
      if(now>=shown.until||waits()&&now-shown.at>=LEAST){
        if(!waits()&&shown.page<shown.pages.length-1){
          const page=shown.page+1
          shown={...shown,page,text:shown.pages[page],at:now,until:now+shown.seconds[page]}
        }else next(now)
      }
      return shown
    },
    // Seconds until something changes by itself, or null.
    due(now){return !shown&&queue.length?.25:shown?Math.max(.02,(waits()?Math.min(shown.until,shown.at+LEAST):shown.until)-now):null}
  }
  return api
}

// B2272: whether these words were just said: again(key, now, asked), asked being that the player pressed something for them.
export function repeats(){
  const said=new Map()
  return (key,now,asked)=>{
    const was=said.get(key);if(was!==undefined&&!asked&&now-was<REPEAT)return true
    said.set(key,now)
    if(said.size>60)for(const [k,t] of said)if(now-t>=REPEAT)said.delete(k)
    return false
  }
}

// ---- The objective. It opens when it says something new and is a small chip the rest of the time.
export const OPEN=6,AGAIN=60
const parts=text=>String(text).split(' · ')
// What the line is about, without the numbers that count on: two objectives with the same key are the same one.
export const goalKey=text=>parts(text).map(s=>s.replace(/\([^)]*\)/g,'').replace(/[\d.,:°%€+−/-]+/g,' ').replace(/\s+/g,' ').trim()).filter(s=>[...s].length>3).slice(0,2).join(' · ')
// new(text, now): true when this objective should open. One that comes and goes (a line two places share) opens once a minute.
export function goals(){
  let key=''
  const seen=new Map()
  return (text,now)=>{
    const k=text?goalKey(text)||'?':''
    if(k===key)return false
    if(key)seen.set(key,now)
    key=k
    return !!k&&!(now-seen.get(k)<AGAIN)
  }
}
// B1759: the prompt with its key (E Välju). hint(prompt, brief, now): whether it is on the screen now. A brief one, which
// would stand there for the whole ride, goes after HINT seconds and comes back only when it says something else; a
// number that counts on (the fare so far) is nothing else. Offers at a place stay as long as one is there.
export const HINT=4
export function hints(){
  let key='',since=0
  return (prompt,brief,now)=>{
    const k=prompt?prompt[0]+' '+prompt[1].replace(/\d+([.,]\d+)?/g,'#'):''
    if(k!==key){key=k;since=now}
    return !!prompt&&!(brief&&now-since>=HINT)
  }
}
// Something to do at once (a bite on the line, a stall) stays open while it lasts.
export const urgent=text=>/⚠|(?<!\p{L})\p{Lu}{5,}(?!\p{L})/u.test(text||'')
// The chip: what it is and the numbers that count.
export function chip(text,most=30){
  if([...text].length<=most)return text
  const [first,...rest]=parts(text),numbers=rest.filter(s=>/\d/.test(s))
  return [first,...(numbers.length?numbers:rest).slice(0,2)].join(' · ')
}

// ---- Keys. A phone has none, so what names them goes: "(O → Post)", "· X katkestab", "E · Välju".
const KEY='(?:WASD|[B-Z]\\/[A-Z]|A\\/D|[B-HJ-Z]|A(?= ja [A-Z]\\b)|Space|Shift|Esc|Enter|Tab|CapsLock|F\\d+|[0-9](?= (?:või|or|lõpetab|valib)\\b)|(?:right )?click|(?:parem )?klõps|hiir)'
const ALL=KEY+'(?:(?: (?:või|või hoia|or|ja|ning|→) |\\/|\\+)'+KEY+')*'
const starts=new RegExp('^(?:(?:hoia|hold|vajuta|press|siis|ja) )*('+ALL+')(?=$|[ ,:→])')
const inBrackets=new RegExp('\\s*\\('+ALL+'(?:\\s*(?:→|\\+)[^)]*)?\\)','g')
const within=new RegExp('(?: (?:with|using) '+ALL+'(?=$|[ ,.])| [B-Z]-(?:i|iga|ga)(?= |$))','g')
const names=s=>s.match(/WASD|[A-Z]\b|Space|Shift|Esc|Enter|Tab/g)||[]
// keep: letters that are buttons on the screen now (a room's own chips), which the text may name.
export function forTouch(text,keep=[]){
  const all=parts(text)
  const left=all.filter((s,i)=>{
    const m=s.match(starts)
    return !m||keep.length&&names(m[1]).every(k=>keep.includes(k))
  }).map(s=>s.replace(inBrackets,'').replace(within,'').trim()).filter(Boolean)
  return left.length?left.join(' · '):all.at(-1).replace(starts,'').trim()||text
}

// ---- B1651: words that only the game's makers understand, as they come from the server's refusals.
const said={'No key':'Oota, ühendus alles käib','Not signed in':'Oota, ühendus alles käib','Layout rejected':'Mööbel ei mahu niimoodi',
  'Pick a name first':'Pane endale enne nimi','Too fast':'Oota hetk','Wait a moment':'Oota hetk','No round':'Alusta uuesti','Too late':'Aeg sai läbi',
  'Not in office':'Mine enne kontorisse','Unknown friend':'Proovi uuesti','Offended':'Ta on solvunud',
  'invalid':'Praegu ei saa','unready':'Praegu ei saa','Serveri ringiaeg puudub':'Seda aega ei saanud kirja panna'}
// B2272: no emoji among the words on the game screen.
const sign=/\p{Extended_Pictographic}/u,signs=/\p{Extended_Pictographic}[\uFE0F\u200D]*\s*/gu
export const bare=text=>sign.test(text)?text.replace(signs,'').trim()||text:text
export const human=text=>parts(text).map(s=>Object.hasOwn(said,s)?said[s]:s).join(' · ')
// What is wrong with a thing or a vehicle that was hit, in words instead of the health left.
export const WRECKED='Auto on romu · E väljub'
export const state=left=>left>66?'mõlkis':left>33?'kõvasti pihta saanud':'kohe katki'

// ---- The gun on the HUD. s: {touch, room, peaceful, mode (touch-rules.js), fists, holding (a thing to throw), drone}
// A gun can be fired from a car or a seat too, so what belongs to it shows there only while it is drawn.
export function aimShown({touch=false,room='',peaceful=false,mode='foot',fists=true,holding=false}){
  if(room)return {cross:true,ring:!peaceful,ammo:!peaceful}
  if(mode==='drone')return {cross:false,ring:false,ammo:true}
  if(mode==='craft'||mode==='boat'||mode==='sub')return {cross:false,ring:false,ammo:false}
  if(!fists)return {cross:true,ring:true,ammo:true}
  return {cross:mode==='foot'&&(!touch||holding),ring:false,ammo:false}
}

// ---- B1650: one name for one arrival: the town when one comes into another town, else the smallest place on the sign.
export function placeName(names,town=''){
  const all=(names||[]).filter(Boolean),city=names?.[1]||''
  if(!all.length)return null
  return city&&city!==town?{title:city,city,arrived:true}:{title:all.at(-1),city,arrived:false}
}
