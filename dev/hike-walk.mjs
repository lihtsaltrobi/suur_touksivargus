// B2321: walks every trail (public/hike-list.js) from end to end with the W key alone, the view turned to the next point as a mouse would, its tower
// included, and tells where one got stuck, left the way or sank through a deck. Ends with 1 when one could not be walked.
//   node dev/hike-walk.mjs --url http://127.0.0.1:8570 [--only viru,riisa] [--from 0 --to 400] [--no-tower] [--renderer own|webgl] [--season winter] [--shots dir]
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {trails} from '../public/hike-rules.js'
const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:8570'},only:{type:'string'},from:{type:'string',default:'0'},to:{type:'string'},'no-tower':{type:'boolean'},renderer:{type:'string',default:'webgl'},season:{type:'string',default:'summer'},shots:{type:'string'}}})
const only=o.only?.split(',');let bad=0;if(o.shots)mkdirSync(o.shots,{recursive:true})
const {browser}=await launch({webgpu:/own|webgpu/.test(o.renderer)})
try{for(const t of trails.filter(t=>!only||only.includes(t.id))){
  const side=await open({newPage:async a=>(await browser.newContext(a)).newPage()},o.url,{size:[960,540],renderer:o.renderer,season:o.season,time:'13:00',weather:'clear','no-freeze':true,hud:true},t.id),page=side.page||side
  if(o.shots)await page.exposeFunction('snap',n=>page.screenshot({path:o.shots+'/'+n+'.png'}))
  const r=await page.evaluate(async({id,from,to,tower})=>{
    const g=await import('./game.js'),R=await import('./hike-rules.js'),sleep=ms=>new Promise(r=>setTimeout(r,ms)),t=R.trailOf(id),{p,town}=g
    const key=(code,on)=>dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
    const settle=async()=>{for(let i=0;i<600;i++){await sleep(250);if(debug.ready()&&!debug.landing&&!test.loading?.active)return}}
    // The points to pass: [x, z, how near is near enough, top].
    const route=[],end=Math.min(t.length,to??t.length),w=tower&&t.tower;let climbed=!w
    for(let d=from;d<end;d+=2.5){
      const q=t.place(d);route.push([q.x,q.z,.8])
      if(climbed||d<t.near(w.link[0].x,w.link[0].z).at)continue
      climbed=true;const S=R.STAIR,r=S.run/2,land=r+S.land/2,mid=f=>(w.laneAt(f.lane)[0]+w.laneAt(f.lane)[1])/2,up=[],put=(u,v,top)=>up.push([...w.to(u,v),.35,top])
      put(-land,w.front+.6)
      for(const f of w.flights){put(-land*f.dir,mid(f));put(-r*f.dir,mid(f));put(r*f.dir,mid(f));put(land*f.dir,mid(f))}
      put(land*w.flights.at(-1).dir,0);put(0,-.5,true);route.push(...up,...up.slice(0,-1).reverse(),[q.x,q.z,.8])
    }
    await settle();debug.teleport(route[0][0],route[0][1]);await settle()
    const out={secs:0,low:0,off:0,top:null,stuck:null,done:false},start=performance.now();let last=[p.x,p.z],moved=start,again=start
    key('KeyW',true);key('ShiftLeft',true)
    for(let k=1;k<route.length;){
      const [x,z,near,top]=route[k],d=Math.hypot(x-p.x,z-p.z)
      try{window.__cut?.stop?.()}catch{}
      if(d<near){if(top){out.top=+(p.y-town.height(t.tower.x,t.tower.z)).toFixed(2);if(window.snap)await window.snap(id+'-top')}k++;continue}
      p.a=Math.atan2(p.x-x,p.z-z)
      const q=t.near(p.x,p.z);out.off=Math.max(out.off,+q.d.toFixed(1));if(t.kindAt(q.at)==='boards'&&q.d<.4&&p.y<town.height(p.x,p.z)-.12)out.low++
      if(Math.hypot(p.x-last[0],p.z-last[1])>.25){last=[p.x,p.z];moved=performance.now()}
      // A film or a window that was closed has let the held keys go.
      else if(performance.now()-Math.max(moved,again)>1200&&performance.now()-moved<6000){again=performance.now();for(const k of ['KeyW','ShiftLeft']){key(k,false);key(k,true)}}
      else if(performance.now()-moved>6000){out.stuck={at:Math.round(q.at),x:+p.x.toFixed(1),z:+p.z.toFixed(1),y:+p.y.toFixed(2),game:g.w.game,dialog:document.querySelector('dialog[open]')?.id};break}
      await sleep(40)
    }
    key('KeyW',false);key('ShiftLeft',false);await sleep(700);out.secs=Math.round((performance.now()-start)/1000)
    out.been=test.hike.state[id]?.been;out.done=!!test.hike.state[id]?.done;out.toast=document.querySelector('#toast')?.innerText;return out
  },{id:t.id,from:+o.from,to:o.to&&+o.to,tower:!o['no-tower']})
  const whole=+o.from===0&&!o.to,wrong=r.stuck?'jäi kinni':r.low?'vajus läbi':t.tower&&!o['no-tower']&&whole&&!(r.top>t.tower.floor-.3)?'ei jõudnud torni':whole&&!r.done?'ei loetud läbituks':''
  if(wrong)bad++;console.log(t.id,Math.round(t.length)+' m',wrong||'ok',JSON.stringify(r));await page.close()
}}finally{await browser.close()}
process.exit(bad?1:0)
