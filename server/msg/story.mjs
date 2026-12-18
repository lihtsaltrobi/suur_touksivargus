// B1585: the story (server/story.mjs). {story:{view:true}} answers with this identity's story; {story:{seen:'<scene>'}}
// marks a scene played; {story:{did:'kapajev'}} claims a chapter whose job the browser plays itself (story-rules.js
// claims), believed only where the server's own copy of the player stands by it. The jobs the server judges itself
// (Jasper's sale, Valge daam's catch, a desk ticket) call storyDid() from their handlers.
import {claims,claimOk,sceneIds} from '../../public/story-rules.js'

// A job judged done for p: the story moves on if it was the current chapter, and the sender hears of it.
export function storyDid(w,s,p,id,now){
  if(!w.story||!p?.uid)return false
  const r=w.story.did(p.uid,id,now)
  if(r.advanced)w.send(s,{story:{...r.view,done:id}})
  return r.advanced
}
export const story={
  story(m,{s,p,now,c,w}){
    const o=m.story
    if(!o||typeof o!=='object'||!w.story||!p.uid)return
    if(now<(c.nextStory||0))return
    c.nextStory=now+200
    if(o.view===true)return w.send(s,{story:w.story.view(p.uid)})
    if(typeof o.seen==='string'&&sceneIds.includes(o.seen))return w.send(s,{story:w.story.see(p.uid,o.seen,now)})
    if(typeof o.did==='string'&&Object.hasOwn(claims,o.did)){
      if(!claimOk(o.did,p))return
      storyDid(w,s,p,o.did,now)
    }
  }
}
