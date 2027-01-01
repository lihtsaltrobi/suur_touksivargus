// B2109: the story of one's own waste firm. A page asks {jlugu:{heard:true}} (the call was answered) and hears
// {jlugu:{view: server/waste-story.mjs view() | null, ring?: true (the phone rings now)}}. The missions themselves are {mission:{…}}.
// B2110: {jlugu:{pere:{op, …, key}}}: something on the family's road (server/waste-story.mjs act()), heard back as did: {key, ok?, said?, error?}.
// B2111: {jlugu:{aus:{op, …, key}}}: the same on the honest road (deed()).
// On a test server only: {jlugu:{test:{done, chose, ring, pere, aus, worker}}}.
import {order,roadOf,clean,endOf} from '../../public/waste-story-rules.js'
import {fresh as freshFamily} from '../../public/waste-family-rules.js'
import {fresh as freshClean} from '../../public/waste-clean-rules.js'
import {yard} from '../../public/waste-firm-places.js'
import {crewDeed} from './crew.mjs'
const tabs=(w,uid)=>[...w.peers].filter(([,q])=>q.uid===uid&&!q.stale)
export const showStory=(w,uid,extra={})=>{const m={jlugu:{view:w.wasteStory.view(uid),...extra}};for(const [s] of tabs(w,uid))w.send(s,m)}
export function wasteStoryHello(w,p){if(w.wasteStory&&p.uid&&w.wasteStory.state(p.uid))showStory(w,p.uid)}
export function wasteStoryTick(w,now){
  if(!w.wasteStory)return
  for(const [uid,p] of new Map([...w.peers.values()].filter(q=>q.uid&&!q.stale).map(q=>[q.uid,q]))){
    if(w.wasteStory.ready(uid,now))showStory(w,uid,{ring:true})
    const stir=w.wasteStory.stirs(uid,now) // B2110: what the boss's people do counts for the gang where the firm is
    if(stir){showStory(w,uid,{stir});if(stir==='back'&&w.wasteStory.state(uid)?.end==='pere')crewDeed(w,p,'pere',now,yard.x,yard.z)}
  }
}
export const jlugu={jlugu(m,{p,now,c,w}){
  const o=m.jlugu
  if(!o||typeof o!=='object'||!w.wasteStory||!p.uid)return
  c.credits-=.5
  if(o.heard===true&&w.wasteStory.heard(p.uid,now))return showStory(w,p.uid)
  if(o.pere&&typeof o.pere==='object'&&w.wasteStory.state(p.uid)?.pere){ // B2110
    const r=w.wasteStory.act(p.uid,o.pere,now);showStory(w,p.uid,{did:{key:String(o.pere.key||'').slice(0,40),...r}})
    return void w.refresh?.('jaatmed',p.uid,now)
  }
  if(o.aus&&typeof o.aus==='object'&&w.wasteStory.state(p.uid)?.aus){ // B2111
    const r=w.wasteStory.deed(p.uid,o.aus,now);showStory(w,p.uid,{did:{key:String(o.aus.key||'').slice(0,40),...r}})
    return void w.refresh?.('jaatmed',p.uid,now)
  }
  if(o.test&&typeof o.test==='object'&&w.testState){
    const {done,chose,ring,pere,aus,worker}=o.test,end=chose?endOf(clean(chose)):w.wasteStory.state(p.uid)?.end||''
    w.wasteStory.set(p.uid,{call:null,...worker?.profile&&{worker},...Array.isArray(done)&&{done:[...order,...roadOf(end)].filter(id=>done.includes(id)),next:now+36e5},...chose&&{chose:clean(chose)},end:Array.isArray(done)&&done.includes(order.at(-1))?end:'',...pere&&typeof pere==='object'&&{pere:{...freshFamily(now),...w.wasteStory.state(p.uid)?.pere,...pere}},...aus&&typeof aus==='object'&&{aus:{...freshClean(now),...w.wasteStory.state(p.uid)?.aus,...aus}}},now)
    if(ring)w.wasteStory.ring(p.uid,now)
    if(chose?.ots)w.refresh?.('jaatmed',p.uid,now)
    showStory(w,p.uid,ring?{ring:true}:{})
  }
}}
