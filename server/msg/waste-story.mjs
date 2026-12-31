// B2109: the story of one's own waste firm. A page asks {jlugu:{heard:true}} (the call was answered) and hears
// {jlugu:{view: server/waste-story.mjs view() | null, ring?: true (the phone rings now)}}. The missions themselves are {mission:{…}}.
// On a test server only: {jlugu:{test:{done, chose, ring}}}.
import {order,clean,endOf} from '../../public/waste-story-rules.js'
const tabs=(w,uid)=>[...w.peers].filter(([,q])=>q.uid===uid&&!q.stale)
export const showStory=(w,uid,extra={})=>{const m={jlugu:{view:w.wasteStory.view(uid),...extra}};for(const [s] of tabs(w,uid))w.send(s,m)}
export function wasteStoryHello(w,p){if(w.wasteStory&&p.uid&&w.wasteStory.state(p.uid))showStory(w,p.uid)}
export function wasteStoryTick(w,now){
  if(!w.wasteStory)return
  for(const uid of new Set([...w.peers.values()].filter(q=>q.uid&&!q.stale).map(q=>q.uid)))if(w.wasteStory.ready(uid,now))showStory(w,uid,{ring:true})
}
export const jlugu={jlugu(m,{p,now,c,w}){
  const o=m.jlugu
  if(!o||typeof o!=='object'||!w.wasteStory||!p.uid)return
  c.credits-=.5
  if(o.heard===true&&w.wasteStory.heard(p.uid,now))return showStory(w,p.uid)
  if(o.test&&typeof o.test==='object'&&w.testState){
    const {done,chose,ring}=o.test
    w.wasteStory.set(p.uid,{call:null,...Array.isArray(done)&&{done:order.filter(id=>done.includes(id)),next:now+36e5},...chose&&{chose:clean(chose)},end:Array.isArray(done)&&done.includes(order.at(-1))?endOf(clean(chose)):''},now)
    if(ring)w.wasteStory.ring(p.uid,now)
    showStory(w,p.uid,ring?{ring:true}:{})
  }
}}
