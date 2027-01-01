// B2336: the shopping centres of public/malls.js played through: in from the street by every door and out again at the
// right place, every floor by the escalators (up and down) and by the lift, on foot all the way. Each frame the camera is
// looked at: never in a wall, in the slab between two floors or outside the halls. Needs a DEBUG=1 server.
//   node dev/malls-check.mjs --url http://127.0.0.1:8683 [--only nautica,viru] [--by pad|finger|keys] [--shots dir] [--renderer own|webgl] [--short]
// pad: a made-up controller alone (pad-hand.mjs). finger: thumb on the stick, taps on buttons; only the turn of the
// view is set by the script. keys: W held, the turn set likewise, E and the number keys.
// --short: by the first door in and out, one escalator and the lift, no more. Where a door does not open it says what the
// prompt goes by (mall.js): how far and on which side of the door one stands, the tile, the room, a fall, a scene.
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {hand,plug} from './pad-hand.mjs'
import {malls} from '../public/malls.js'
import {plan,reach,along,yOf} from '../public/mall-rules.js'

const {values:o}=parseArgs({options:{url:{type:'string'},only:{type:'string'},by:{type:'string',default:'pad'},shots:{type:'string'},renderer:{type:'string',default:'own'},short:{type:'boolean'}}})
const finger=o.by==='finger',pad=o.by==='pad',bad=[],errors=[],sleep=ms=>new Promise(r=>setTimeout(r,ms))
const say=(ok,text)=>{console.log((ok?'ok   ':'BAD  ')+text);if(!ok)bad.push(text)}
if(o.shots)mkdirSync(o.shots,{recursive:true})
const {browser}=await launch({webgpu:o.renderer!=='webgl'})
const wrap={newPage:async a=>(await browser.newContext({...a,...finger&&{hasTouch:true,isMobile:true}})).newPage()}
const {page}=await open(wrap,o.url,{size:finger?[844,390]:[960,540],season:'summer',time:'13:00',weather:'clear',renderer:o.renderer,'no-freeze':true,hud:true,init:pad?plug:undefined},'Mari')
page.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))errors.push(m.text().slice(0,300))});page.on('pageerror',e=>errors.push(e.message))
const h=hand(page),cdp=finger&&await page.context().newCDPSession(page),thumb=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
await page.evaluate(async by=>{
  window.g=await import('./game.js');window.R=await import('./mall-rules.js');window.S=await import('./shapes.js');window.L=await import('./mall-lift-rules.js')
  setInterval(()=>{if(window.__cut?.active())window.__cut.stop('malls');g.p.input=g.net.now()},50)
  const {p,G}=g,wrong=window.wrong={} // (a stair's side is .7 m lower than it stops one)
  window.way=[];window.frames=0;window.best=1e9;window.still=0;window.push=null
  const note=what=>{const q=wrong[what]??={n:0,at:[]};q.n++;if(q.at.length<4&&(q.n%5===1))q.at.push([p,g.camera.position].map(v=>[v.x,v.y,v.z].map(v=>+v.toFixed(2)).join()).join(' camera '))}
  const look=m=>{
    const c=g.camera.position,i=Math.max(0,Math.min(m.levels.length-1,Math.floor(c.y/m.h))),l=m.levels[i],over=c.y-i*m.h
    const well=m.levels[i+1]?.voids?.some(v=>c.x>v[0]&&c.x<v[2]&&c.z>v[1]&&c.z<v[3])
    if(over>R.TALL&&!well&&!R.inLift(m,c.x,c.z))note('camera in the ceiling')
    if(c.y<0)note('camera under the floor')
    if(l.solids.some(b=>b.h-i*m.h>2.3&&c.y<(b.roofAt?b.roofAt(c.x,c.z)-.7:b.h)&&S.inside(b,c.x,c.z,-.05)))note('camera in a wall') // its soft following grazes a wall by a centimetre or two
    else if(![[0,0],[.05,0],[-.05,0],[0,.05],[0,-.05]].some(([u,v])=>R.within(l.ring,c.x+u,c.z+v))&&!R.roomAt(l,c.x,c.z))note('camera outside the hall')
    else if((l.blocks||[]).some(b=>R.within(b,c.x,c.z))&&!R.roomAt(l,c.x,c.z))note('camera outside the hall')
  }
  const step=()=>{
    requestAnimationFrame(step);frames++
    if(window.indoors&&!g.w.game)way=[] // out by a door: nobody walks on in the street
    window.indoors=!!g.w.game
    if(g.w.game&&test.mall.state)look(test.mall.plan)
    let r=0,f=0
    if(way.length){
      const [x,z,near]=way[0],dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)
      if(d<(near||.25)){way.shift();best=1e9;still=performance.now()}
      else{if(d<best-.05){best=d;still=performance.now()};f=-(dx*Math.sin(p.a)+dz*Math.cos(p.a))/d;r=(dx*Math.cos(p.a)-dz*Math.sin(p.a))/d}
    }
    window.push=way.length?[r,-f]:null
    if(by==='pad'&&(way.length||window.steered)){window.steered=!!way.length;const k=way.length?Math.min(1,Math.hypot(r,f)):0;__pad.axes[0]=r*k*.9;__pad.axes[1]=-f*k*.9;const turn=f<0?Math.sign(r||1):r;__pad.axes[2]=way.length?Math.max(-1,Math.min(1,Math.sign(turn)*Math.sqrt(Math.abs(turn))*.95)):0}
    else if(by!=='pad'&&way.length){const e=Math.atan2(r,f);p.a-=Math.max(-.09,Math.min(.09,e))}
  }
  step()
},o.by)
if(finger)await page.touchscreen.tap(420,200);else if(!pad)await page.keyboard.press('KeyD');else await h.press('RS')
await sleep(3000)

// Goes along a way of [x, z]; true when there.
async function go(list,ms=90000){
  await page.evaluate(l=>{best=1e9;still=performance.now();way=l},list)
  let on=false;const end=Date.now()+ms
  const q={x:110,y:300}
  while(Date.now()<end){
    const [left,stuck,push]=await page.evaluate(()=>[way.length,performance.now()-still,push])
    if(!left||stuck>6000)break
    if(finger&&push){
      if(!on){await thumb('touchStart',q);on=true}
      await thumb('touchMove',{x:q.x+push[0]*46,y:q.y+push[1]*46})
    }else if(!pad&&!finger&&!on){await page.keyboard.down('KeyW');on=true}
    await sleep(finger?30:60)
  }
  const left=await page.evaluate(()=>{const n=way.length;way=[];return n})
  if(on)finger?await thumb('touchEnd'):await page.keyboard.up('KeyW')
  await sleep(120);return !left
}
const press=async()=>{
  if(pad)return h.press('X')
  if(!finger)return page.keyboard.press('KeyE')
  const b=page.locator('.act[data-key=KeyE]').first();await b.waitFor({timeout:6000}).then(()=>b.tap(),()=>say(false,'no button to tap'))
}
const until=(f,arg,ms=20000)=>page.waitForFunction(f,arg,{timeout:ms,polling:50}).then(()=>true,()=>false)
const at=()=>page.evaluate(()=>({x:g.p.x,y:g.p.y,z:g.p.z,n:test.mall.state?.n}))
const picture=async name=>{if(o.shots)await page.screenshot({path:o.shots+'/'+name+'.jpg',type:'jpeg',quality:92})}
const text=()=>page.evaluate(()=>g.G.action?.text||g.G.action?.label||'')

// The shortest way on a floor's grid, its corners cut where one sees across.
function route(grid,from,to){
  const {w,h:high,x0,z0,free}=grid,cell=([x,z])=>{
    const i=Math.round((x-x0)/.3),j=Math.round((z-z0)/.3);let best=-1,d=1e9
    for(let v=-9;v<10;v++)for(let u=-9;u<10;u++){const a=i+u,b=j+v,e=u*u+v*v;if(a>=0&&b>=0&&a<w&&b<high&&free[b*w+a]&&e<d){d=e;best=b*w+a}}
    return best
  }
  const a=cell(from),b=cell(to),was=new Int32Array(w*high).fill(-1),dist=new Float64Array(w*high).fill(1e9);dist[a]=0
  let heap=[[0,a]]
  while(heap.length){
    let k=0;for(let i=1;i<heap.length;i++)if(heap[i][0]<heap[k][0])k=i
    const [d,c]=heap[k];heap[k]=heap.at(-1);heap.pop()
    if(c===b)break
    if(d>dist[c])continue
    const i=c%w,j=(c-i)/w
    for(const [u,v,l] of [[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.42],[1,-1,1.42],[-1,1,1.42],[-1,-1,1.42]]){const x=i+u,y=j+v,e=y*w+x;if(x>=0&&y>=0&&x<w&&y<high&&free[e]&&d+l<dist[e]){dist[e]=d+l;was[e]=c;heap.push([d+l,e])}}
  }
  if(dist[b]===1e9)return null
  const cells=[];for(let c=b;c>=0;c=was[c])cells.unshift([x0+c%w*.3,z0+Math.floor(c/w)*.3])
  const clear=(p,q)=>{const l=Math.hypot(q[0]-p[0],q[1]-p[1]);for(let s=0;s<=l;s+=.12){const t=l?s/l:0,i=Math.round((p[0]+(q[0]-p[0])*t-x0)/.3),j=Math.round((p[1]+(q[1]-p[1])*t-z0)/.3);if(!free[j*w+i])return false}return true}
  const out=[];let i=0;while(i<cells.length-1){let j=cells.length-1;while(j>i+1&&!clear(cells[i],cells[j]))j--;out.push(cells[j]);i=j}
  return out.length?out:[cells[0]]
}
// What the door's prompt goes by, as it is now.
const why=id=>page.evaluate(id=>{
  const {p,w,net,town,down}=g,q=test.mall.doors[id],t=town.current(p.x,p.z),r=v=>v==null?null:+v.toFixed(2)
  const dx=q?p.x-q.x:0,dz=q?p.z-q.z:0
  return JSON.stringify({hung:!!q,far:q&&r(Math.hypot(dx,dz)),before:q&&r(dx*Math.sin(q.a)+dz*Math.cos(q.a)),aside:q&&r(dx*Math.cos(q.a)-dz*Math.sin(q.a)),over:q&&r(p.y-q.y),overGround:r(p.y-town.height(p.x,p.z)),
    tile:t?t.solids.length+' solids':'none',ready:debug.ready(),loading:!!test.loading.active,room:p.room,game:w.game?.id||null,ride:!!p.ride,seat:!!p.seat,carry:!!p.carry,
    down:!!down(),dead:p.dead>0,fell:p.fall?Math.round(net.now()-p.fall)+' ms ago':null,scene:!!window.__cut?.active(),dialog:!!document.querySelector('dialog[open]')})
},id)
async function play(data){
  const m=plan(data),d0=m.doors[0],grids=reach(m,{n:d0.level,x:d0.inside.x,z:d0.inside.z},{r:.46}),name=data.id.slice(7),t0=Date.now()
  console.log('== '+data.name+' · '+o.by)
  const walk=async(to,near,tries=0)=>{const p=await at(),r=route(grids.get(p.n),[p.x,p.z],to);if(!r)console.log('     no way from '+[p.x,p.z].map(v=>v.toFixed(1))+' to '+to.map(v=>v.toFixed(1)));const ok=!!r&&await go([...r.slice(0,-1),[...to,near||.5]])
    if(r&&!ok)console.log('     stopped '+await page.evaluate(([x,z])=>{const {p,w}=g,a=p.a,t=[...w.solids].filter(b=>S.inside(b,p.x,p.z,.6)&&b.h>p.y+.4&&(b.base??-99)<p.y+1.5).slice(0,4).map(b=>[b.x,b.z,b.w,b.d].map(v=>v?.toFixed?.(1)).join());return 'at '+[p.x,p.z].map(v=>v.toFixed(2))+' on the way to '+x.toFixed(1)+','+z.toFixed(1)+', against '+(t.join(' | ')||'nothing that stands')+', people by it '+(test.mall.state?.people||[]).filter(q=>Math.hypot(q.x-p.x,q.z-p.z)<1.2).length},to))
    if(r&&!ok&&tries<2)return walk(to,near,tries+1) // on from there, as anybody steps round a corner
    return ok}
  const enter=async(d,first)=>{
    if(first){
      if(await page.evaluate(()=>!!g.w.game)){await page.evaluate(async()=>(await import('./rooms.js')).exit());await sleep(3000)}
      await page.evaluate(([x,z])=>debug.teleport(x,z),d.near);await until(()=>debug.ready()&&!debug.landing&&!test.loading.active,null,150000)
      if(!(await until(id=>test.mall.doors[id],d.id,60000)))return say(false,d.id+': no door on the house')
    }
    const q=await page.evaluate(id=>test.mall.doors[id],d.id),off=Math.hypot(q.x-d.near[0],q.z-d.near[1])
    if(first){await page.evaluate(q=>{debug.teleport(q.x+Math.sin(q.a)*6,q.z+Math.cos(q.a)*6);g.p.a=q.a},q);await until(()=>debug.ready()&&!debug.landing&&!test.loading.active,null,60000);await page.evaluate(q=>{g.p.a=q.a},q);await sleep(700);await picture(name+'-street-'+d.id)}
    const came=await go([[q.x+Math.sin(q.a)*1.2,q.z+Math.cos(q.a)*1.2,.6]],15000),t=await text(),before=await why(d.id);await press()
    const ok=await until(id=>g.w.game?.id===id,m.id,12000);await until(n=>test.mall.state?.built.length===n,m.levels.length,60000);await sleep(300)
    say(came&&ok,'in from the street by '+d.id+' ('+off.toFixed(1)+' m from the real door): '+t+(came?'':', the way there stopped')+(/sisse/.test(t)&&ok?'':'\n       before the press '+before+'\n       now              '+await why(d.id)))
    if(ok)return true
    await go([[q.x+Math.sin(q.a)*1.2,q.z+Math.cos(q.a)*1.2,.6]],15000);await sleep(3000);console.log('     once more: '+await why(d.id));await press();return until(id=>g.w.game?.id===id,m.id,12000)
  }
  const leave=async d=>{
    if((await at()).n!==d.level)await lift(d.level) // a door on another floor
    const near=[d.x+d.nx*1.6,d.z+d.nz*1.6],there=await walk(near);if(there)await go([[d.x+d.nx*.3,d.z+d.nz*.3,.2]],4000)
    const out=await until(()=>!g.w.game&&g.p.room==='city',null,9000);await sleep(900)
    const r=await page.evaluate(id=>{const q=test.mall.doors[id],{p}=g;return q&&{d:Math.hypot(p.x-q.x,p.z-q.z),up:p.y-g.town.height(p.x,p.z),shut:(g.town.current(p.x,p.z)?.solids||[]).some(b=>p.y+.9>(b.base??-99)&&p.y+.9<b.h&&S.inside(b,p.x,p.z,.1))}},d.id)
    say(there&&out&&r&&r.d<3&&Math.abs(r.up)<.5&&!r.shut,'out by '+d.id+': '+(r?r.d.toFixed(1)+' m from its door, '+r.up.toFixed(2)+' m over the ground'+(r.shut?', IN A WALL':''):'nowhere'))
  }
  const ride=async(k,up)=>{
    const {l}=along(k,...k.foot),dx=(k.top[0]-k.foot[0])/l,dz=(k.top[1]-k.foot[1])/l,a=up?[k.foot[0]-dx*.9,k.foot[1]-dz*.9]:[k.top[0]+dx*.9,k.top[1]+dz*.9],b=up?[k.top[0]+dx*.9,k.top[1]+dz*.9]:[k.foot[0]-dx*.9,k.foot[1]-dz*.9]
    const there=await walk(a,.35)
    if(there&&up)await go([[k.foot[0]+dx*3.5,k.foot[1]+dz*3.5,.5]]),await picture(name+'-escalator-'+k.from)
    const gone=there&&await go([[...b,.5]]),p=await at(),n=up?k.to:k.from
    say(gone&&p.n===n&&Math.abs(p.y-yOf(m,n)-.09)<.1,'by the escalator '+(up?'up to ':'down to ')+n+(gone?'':', stopped at '+[p.x,p.y,p.z].map(v=>v.toFixed(1))))
    await picture(name+'-floor-'+n)
  }
  async function lift(n){
    const i=m.levels.findIndex(l=>l.n===n),{x,z}=m.lift
    const p0=await at(),j=m.levels.findIndex(l=>l.n===p0.n)
    const inside=await page.evaluate(()=>test.mallLift.riding)
    if(!inside){
      if(!(await walk([x+2.3,z],.4)))return say(false,'not to the lift on '+p0.n)
      let came=false
      for(let k=0;k<3&&!came;k++){ // its doors may shut before one is in: called again, as anybody would
        if(k)await go([[x+2.3,z,.4]],8000)
        if(!(await page.evaluate(j=>test.mallLift.car.at===j&&test.mallLift.car.open===1&&!test.mallLift.car.shut,j)))await press()
        came=await until(j=>test.mallLift.car.at===j&&test.mallLift.car.open===1,j,40000)&&await go([[x-.1,z,.3]],8000)
      }
      if(!came)return say(false,'not into the lift on '+p0.n)
    }
    // The button: looked at with the right stick, touched, or by its key.
    if(pad){
      const aimed=await page.evaluate(id=>new Promise(done=>{const t0=performance.now(),V=new g.camera.position.constructor(),W=new V.constructor()
        const m=test.mall.plan,o=L.panel(m),b=L.buttons(m).find(b=>b.id===id)
        const aim=()=>{const q={x:m.lift.x+o.u,y:test.mallLift.car.y+o.y+b.y,z:m.lift.z+o.v-b.v};g.camera.getWorldDirection(V);W.copy(q).sub(g.camera.position).normalize()
          if(test.mallLift.looked===id||performance.now()-t0>7000){__pad.axes[2]=__pad.axes[3]=0;return done(test.mallLift.looked===id)}
          let e=Math.atan2(V.x,V.z)-Math.atan2(W.x,W.z);e=Math.atan2(Math.sin(e),Math.cos(e));const u=Math.asin(W.y)-Math.asin(V.y),s=v=>Math.abs(v)<.01?0:Math.sign(v)*Math.min(1,.27+Math.abs(v)*.9);__pad.axes[2]=s(e);__pad.axes[3]=-s(u);requestAnimationFrame(aim)}
        aim()}),String(n))
      if(!aimed)return say(false,'the look does not find button '+n);await h.press('X')
    }else if(finger){await page.evaluate(([x,z])=>{g.p.a=Math.atan2(g.p.x-x,g.p.z-z)},[x-3,z]);await sleep(600);const q=await page.evaluate(id=>test.mallLift.screen(id),String(n));if(q)await page.touchscreen.tap(q.x,q.y)}
    else await page.keyboard.press(n<0?'Minus':'Digit'+n)
    const asked=await until(i=>test.mallLift.car.to===i||test.mallLift.car.at===i,i,4000);await sleep(700);if(n===m.levels.at(-1).n)await picture(name+'-lift')
    const came=asked&&await until(i=>test.mallLift.car.at===i&&test.mallLift.car.open===1,i,60000),p=await at()
    say(came&&p.n===n&&Math.abs(p.y-yOf(m,n)-.09)<.1,'by the lift to '+n);if(!came)return
    say(await go([[x+2.3,z,.4]],8000),'out of it on '+n)
  }
  for(const [i,d] of m.doors.entries()){
    if(!(await enter(d,true)))continue
    await picture(name+'-door-'+d.id)
    if(!i&&o.short){
      const k=m.links.find(k=>k.kind==='escalator'&&k.way===1&&k.from===d.level)||m.links.find(k=>k.kind==='escalator'&&k.way===-1&&k.to===d.level),up=k.way===1
      await ride(k,up);await lift(d.level);await leave(d);break
    }
    if(!i){
      const main=d.level,ups=[...m.levels].map(l=>l.n),link=(a,way)=>m.links.find(k=>k.from===a&&k.way===way)
      for(let n=main;n>ups[0];n--)await ride(link(n-1,-1),false)
      for(let n=ups[0];n<ups.at(-1);n++)await ride(link(n,1),true)
      for(let n=ups.at(-1);n>main;n--)await ride(link(n-1,-1),false)
      for(const n of [...ups.filter(n=>n!==main),main])await lift(n)
      // The other pairs of escalators.
      for(const k of m.links.filter(k=>k.way===1&&k!==link(k.from,1))){
        if((await at()).n!==k.from)await lift(k.from)
        await ride(k,true);await ride(m.links.find(j=>j.way===-1&&j.from===k.from&&Math.hypot(j.foot[0]-k.foot[0],j.foot[1]-k.foot[1])<4),false)
      }
      if((await at()).n!==main)await lift(main)
    }
    await leave(m.doors[(i+1)%m.doors.length])
  }
  const r=await page.evaluate(()=>{const r={frames,wrong:{...wrong}};frames=0;for(const k in wrong)delete wrong[k];return r})
  for(const [k,q] of Object.entries(r.wrong))say(q.n<4,k+' in '+q.n+' of '+r.frames+' frames, at '+q.at.join(' | '))
  say(true,r.frames+' frames in '+Math.round((Date.now()-t0)/1000)+' s')
}
try{for(const data of malls)if(!o.only||o.only.split(',').some(k=>data.id.includes(k)))try{await play(data)}catch(e){say(false,data.name+': '+e.message.slice(0,300));await page.evaluate(async()=>{way=[];document.querySelector('dialog[open]')?.close();if(g.w.game)(await import('./rooms.js')).exit()})}
  say(!errors.length,'errors: '+([...new Set(errors)].slice(0,5).join(' | ')||'none'))
}finally{await browser.close()}
console.log(bad.length?'VIGU '+bad.length:'KORRAS');process.exitCode=bad.length?1:0
