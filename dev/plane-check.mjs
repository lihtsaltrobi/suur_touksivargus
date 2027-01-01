// B2151: the planes one flies (public/plane-rules.js) in the running game, flown by a small autopilot that works the real
// keys, the touch buttons or a made-up controller.
//   node dev/plane-check.mjs --url http://127.0.0.1:8252 --part fly [--from=-4200,3600 --to=5600,2740] [--kmh 200] [--high 100]
//        [--plane plane|plane2] [--every 1] [--out dir] [--renderer webgpu]     level over the city: tiles missing in view, frame times, pictures
//   … --part land [--place ulemiste,amari,small,prop,jet,freighter] [--input keys,touch,pad]       takes off, flies round and lands on the runway
//   … --part land --place bay6,bay7       B2278: out of the hangar by its own power, along the taxiways to the runway, up and down again
//   … --part hangar                        in on foot, the mechanic, a wing against the door frame, two players and one plane
//   … --part hit [--kmh 360]                                                 full speed into a tower and an airliner in the air
//   … --part two [--kmh 200]                                                another player watches it fly past: is it smooth
// fly holds speed and height itself (--kmh 0: the plane's own level speed at full power), so two servers fly the same line.
import {mkdirSync,writeFileSync} from 'node:fs'
import {parseArgs} from 'node:util'
import {launch,open} from './shots.mjs'

const {values:o}=parseArgs({options:{url:{type:'string'},part:{type:'string',default:'fly'},from:{type:'string',default:'-4200,3600'},to:{type:'string',default:'5600,2740'},kmh:{type:'string',default:'200'},high:{type:'string',default:'100'},
  plane:{type:'string',default:'plane'},every:{type:'string',default:'0'},out:{type:'string',default:'.debug/plane'},renderer:{type:'string',default:'webgl'},place:{type:'string',default:'ulemiste,amari'},input:{type:'string',default:'keys,touch,pad'}}})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),bad=[],say=(ok,text)=>{console.log((ok?'ok   ':'BAD  ')+text);if(!ok)bad.push(text)}
mkdirSync(o.out,{recursive:true})
// Where one starts and lands. stand: from where the plane is parked; west to east as [x,z] of the runway's two ends.
const places={
  ulemiste:{q:0,runway:[[4099.1,2754.1],[7579.1,2727.9]],round:[[5400,2100],[5200,900],[3000,500],[700,1300],[500,2400]]},
  // B2152: the airport's own planes, from the runway's beginning whatever the input.
  ...Object.fromEntries([['small','s5'],['prop',1],['jet',0],['freighter','s2']].map(([k,air])=>[k,{air,hop:true,runway:[[4099.1,2754.1],[7579.1,2727.9]]}])),
  // B2278: from the hangar: by the yellow line, down the lane, over taxiway A and straight on to the runway.
  ...Object.fromEntries([[6,2259.85],[7,2308.15]].map(([air,z])=>['bay'+air,{air,hop:true,taxi:[[4585,z],[4540,2284],[4462,2284],[4434,2304],[4431,2470],[4436,2560],[4436,2690],[4462,2738],[4540,2750.8]],runway:[[4099.1,2754.1],[7579.1,2727.9]]}])),
  amari:{q:1,runway:[[-31042.9,20752.4],[-28526,19374.4]],round:[[-28000,19100],[-27600,17600],[-30200,16700],[-34000,19000],[-34700,21600]]}
}

// In the page: boards a plane and puts it somewhere, and an autopilot that says what a pilot would do with the stick.
const setup=async()=>{
  const {G,p,floor,net,onFrame,w,ui}=await import('./game.js'),{keys}=G,P=window.__fly={G,p,floor,net,w,log:[],mode:null}
  const api=test.plane,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
  setInterval(()=>{if(window.__cut?.active())window.__cut.stop('check');p.input=net.now()},300)
  P.put=(x,z,a,y,speed)=>{const h=api.at;Object.assign(h,{x,z,a,y:y??floor(x,z),speed:speed||0,landed:y==null,power:y==null?0:1,vy:0,pitch:0,roll:0});Object.assign(p,{x,z,y:h.y,a})}
  // What a pilot wants: a way to go, a height above the sea, a speed. Returns {gas, turn, rise}.
  P.want=(h,{a,y,vy,speed,most=.55})=>{
    const err=wrap(a-h.a),bank=clamp(err*1.6,-most,most),climb=vy??clamp((y-h.y)*.2,-7,8)
    const power=clamp((speed-h.speed)*.12+.35*(speed/api.spec.most)+(climb>0?climb*.06:climb*.02),0,1)
    const pitch=clamp(h.pitch+(climb-h.vy)*.02,-.3,.35),d=power-h.power
    return {gas:speed===0?-1:Math.abs(d)<.03?0:Math.sign(d),turn:clamp((bank-h.roll)*3,-1,1),rise:clamp((pitch-h.pitch)*8,-1,1)}
  }
  // The hands: how much of each picture's time a key is down follows what is wanted; a stick is simply moved.
  const down=new Set(),debt={},key=(code,on)=>{if(on===down.has(code))return;on?down.add(code):down.delete(code);document.body.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,key:'',bubbles:true}))}
  const pulse=(name,v)=>{debt[name]=(debt[name]||0)+Math.max(0,v);const on=debt[name]>=.5;if(on)debt[name]-=1;return on}
  const finger=(el,type,id,x,y)=>{if(!el)return;const r=el.getBoundingClientRect();el.dispatchEvent(new PointerEvent(type,{pointerId:id,pointerType:'touch',bubbles:true,cancelable:true,clientX:x??r.x+r.width/2,clientY:y??r.y+r.height/2}))}
  const fingers=new Map(),press=(sel,id,on)=>{if(on===fingers.has(id))return;const el=document.querySelector(sel);if(!el&&on)return P.missing=sel;on?fingers.set(id,el):fingers.delete(id);finger(on?el:window.document.body,on?'pointerdown':'pointerup',id,1,1)}
  let grabbed=null;window.Element.prototype.setPointerCapture=()=>{} // it refuses a finger that is not there
  P.hands={
    keys({gas,turn,rise}){key('KeyW',pulse('w',gas));key('KeyS',pulse('s',-gas));key('KeyA',pulse('a',turn));key('KeyD',pulse('d',-turn));key('Space',pulse('u',rise));key('ShiftLeft',pulse('l',-rise))},
    touch({gas,turn,rise}){
      const z=document.querySelector('#pad .stick');if(!z)return P.missing='.stick'
      const r=z.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
      if(!grabbed){finger(z,'pointerdown',71,x,y);grabbed=[x,y]}
      finger(z,'pointermove',71,grabbed[0]-turn*52,grabbed[1]-gas*52)
      press('#pad [data-key="Space"]',72,pulse('u',rise));press('#pad [data-key="ShiftLeft"]',73,pulse('l',-rise))
    },
    pad({gas,turn,rise}){const g=window.__pad;g.connected=true;const b=(i,v)=>Object.assign(g.buttons[i],{value:v,pressed:v>.1});b(7,Math.max(0,gas));b(6,Math.max(0,-gas));const f=v=>Math.abs(v)<.02?0:Math.sign(v)*(.15+.85*Math.abs(v));g.axes[0]=-f(turn);g.axes[1]=f(rise)}
  }
  P.release=()=>{for(const c of [...down])key(c,false);for(const id of [...fingers.keys()])press('',id,false);if(grabbed){finger(document.querySelector('#pad .stick'),'pointerup',71);grabbed=null}if(window.__pad){window.__pad.axes.fill(0);for(const b of window.__pad.buttons)Object.assign(b,{value:0,pressed:false})}}
  // Where the ground below the picture is not built yet: points of a grid over its lower part, out to 300 m from the eye.
  const {T}=await import('./art.js'),ray=new T.Vector3()
  P.seen=()=>{
    const c=test.camera,g=floor(p.x,p.z);let n=0,miss=0
    for(let i=0;i<15;i++)for(let j=0;j<10;j++){
      ray.set(i/7-1,-j/9,.5).unproject(c).sub(c.position).normalize();if(ray.y>-.02)continue
      const d=(c.position.y-g)/-ray.y;if(d>300)continue
      n++;if(!test.town.current(c.position.x+ray.x*d,c.position.z+ray.z*d)?.built)miss++
    }
    return [n,miss]
  }
  let last=0
  onFrame(225,dt=>{ // just before plane.js
    const h=api.at,now=performance.now();P.frames?.push(now-last);last=now
    if(P.walk){const [x,z]=P.walk;G.yaw=p.a=Math.atan2(p.x-x,p.z-z);const d=Math.hypot(p.x-x,p.z-z);down.delete('KeyW');key('KeyW',d>2);if(d<=2){key('KeyW',true);key('KeyW',false);P.walk=null}}
    if(P.pilot){if(!h){P.over??='gone';P.pilot=null;P.release();P.why=[P.last,P.G.walls.filter(b=>Math.hypot((b.x??(b.minX+b.maxX)/2)-P.last.x,(b.z??(b.minZ+b.maxZ)/2)-P.last.z)<25).map(b=>[b.plane||b.kind||b.line&&'line'||'box',b.x,b.z,b.w,b.d,b.h,b.base]),test.airport.list.filter(q=>Math.hypot(q.x-P.last.x,q.z-P.last.z)<200).map(q=>[q.id,q.doing,Math.round(q.x),Math.round(q.z),Math.round(q.alt),q.speed])];return}P.last={...h};P.pilot(h,dt)}
  })
}
const player=async(url,{size=[1280,720],touch=false,pad=false,name='Piloot',webgpu=false}={})=>{
  const {browser}=await launch({webgpu}),side=await join(browser,url,{size,touch,pad,name,renderer:webgpu?'webgpu':undefined});return {browser,...side}
}
async function join(browser,url,{size=[1280,720],touch=false,pad=false,name='Piloot',renderer}={}){
  const wrap={newPage:async a=>(await browser.newContext(touch?{...a,hasTouch:true,isMobile:true}:a)).newPage()}
  const side=await open(wrap,url,{size,season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true,renderer,init:pad?()=>{globalThis.__pad={id:'Made-up Pad (STANDARD GAMEPAD)',index:0,connected:false,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};navigator.getGamepads=()=>[globalThis.__pad]}:undefined},name)
  await side.page.evaluate(setup);return side
}
const go=async(page,x,z)=>{await page.evaluate(([x,z])=>debug.teleport(x,z),[x,z]);await page.waitForFunction(()=>debug.ready()&&!debug.landing&&!test.loading?.active,null,{timeout:150000,polling:300})}
const board=async(page,q,input='keys',air)=>{
  const at=air!==undefined?await page.evaluate(id=>{
    __fly.q=0;const A=test.airport;if(typeof id==='number'){const at=A.next(q=>q.id===id&&(q.doing==='väravas'||q.doing==='hoolduses'));A.pin(at.t+5);return id>5?[at.q.x,at.q.z+3]:[at.q.x+3.6,at.q.z]}
    return id==='s2'?[4183.6,2318]:[4500,2364.6]
  },air):await page.evaluate(q=>{__fly.q=q;const {x,z}=test.plane.stands[q];return [x+2.6,z+1.5]},q)
  await go(page,at[0],at[1]);if(air!==undefined)await page.waitForFunction(()=>/ennuk/.test(JSON.stringify(__fly.G.action)||''),null,{timeout:30000})
  await page.waitForFunction(()=>/lenda|ennuk/.test(__fly.G.action?.text||__fly.G.action?.label||JSON.stringify(__fly.G.action)||''),null,{timeout:20000}).catch(()=>{})
  if(input==='keys')await page.keyboard.press('KeyE')
  if(input==='touch')await page.locator('#pad .act').tap()
  if(input==='pad'){const b=on=>page.evaluate(on=>{__pad.connected=true;Object.assign(__pad.buttons[2],{pressed:on,value:+on})},on);await b(false);await sleep(200);await b(true);await sleep(150);await b(false)}
  const got=await page.waitForFunction(()=>!!test.plane.at,null,{timeout:8000}).then(()=>true,()=>false)
  if(!got)throw Error('did not board by '+input)
}
const pct=(l,k)=>[...l].sort((a,b)=>a-b)[Math.min(l.length-1,Math.floor(l.length*k))]

async function fly(){
  const {browser,page,errors}=await player(o.url,{webgpu:o.renderer==='webgpu'}),[X,Z]=o.from.split(',').map(Number),[U,V]=o.to.split(',').map(Number),high=+o.high
  await board(page,o.plane==='plane2'?1:0)
  await go(page,X,Z).catch(()=>{}) // the plane is left behind here: take it along
  if(!await page.evaluate(()=>!!test.plane.at)){await page.evaluate(q=>test.plane.board(test.plane.stands[q]),o.plane==='plane2'?1:0);await page.waitForFunction(()=>!!test.plane.at,null,{timeout:8000})}
  await page.evaluate(([X,Z])=>{const a=Math.atan2(-1,0);__fly.put(X,Z,a,__fly.floor(X,Z)+20,0);__fly.pilot=h=>{Object.assign(h,{x:X,z:Z,speed:0,vy:0,y:__fly.floor(X,Z)+20})}},[X,Z])
  await page.waitForFunction(()=>debug.ready(),null,{timeout:120000,polling:300});await sleep(4000)
  await page.evaluate(([X,Z,U,V,kmh,high])=>{
    const F=__fly,a=Math.atan2(-(U-X),-(V-Z)),long=Math.hypot(U-X,V-Z);let ground=F.floor(X,Z),t=0
    Object.assign(F,{frames:[],log:[],over:null});F.put(X,Z,a,ground+high,kmh/3.6||40)
    F.pilot=(h,dt)=>{
      t+=dt;ground+=(F.floor(h.x,h.z)-ground)*(1-Math.exp(-dt*.5));const y=ground+high
      if(kmh)Object.assign(h,{a,speed:kmh/3.6,y,vy:0,pitch:0,roll:0,power:.8,landed:false})
      else{const aim=Math.atan2(-(U-h.x),-(V-h.z));F.hands.keys({...F.want(h,{a:aim,y,speed:400}),gas:1})}
      F.log.push([+t.toFixed(2),Math.round(h.x),Math.round(h.z),+(h.speed*3.6).toFixed(0),Math.round(h.y-F.floor(h.x,h.z)),...F.seen()])
      if(Math.hypot(h.x-X,h.z-Z)>long){F.over='there';F.pilot=()=>{};F.release()}
    }
  },[X,Z,U,V,+o.kmh,high])
  let n=0;const t0=Date.now(),every=+o.every*1000
  while(!await page.evaluate(()=>__fly.over)){if(every){const name=`${o.out}/${o.kmh}kmh-${high}m-${String(n++).padStart(3,'0')}.jpg`;await page.screenshot({path:name,type:'jpeg',quality:85});await sleep(Math.max(0,t0+n*every-Date.now()))}else await sleep(500)}
  const r=await page.evaluate(()=>({over:__fly.over,log:__fly.log,frames:__fly.frames.slice(5),webgpu:!!test.renderer.isWebGPURenderer}))
  const v=r.log.map(q=>q[3]),miss=r.log.map(q=>q[5]?q[6]/q[5]:0),with0=miss.filter(m=>m>0).length
  console.log(JSON.stringify({over:r.over,webgpu:r.webgpu,seconds:r.log.at(-1)[0],kmh:Math.round(v.reduce((a,b)=>a+b)/v.length),frames:r.frames.length,p50:+pct(r.frames,.5).toFixed(1),p95:+pct(r.frames,.95).toFixed(1),p99:+pct(r.frames,.99).toFixed(1),max:+Math.max(...r.frames).toFixed(0),over33:r.frames.filter(f=>f>33).length,
    missingShare:+(with0/miss.length*100).toFixed(1)+'% of pictures',worst:+(Math.max(...miss)*100).toFixed(0)+'% of the ground in view',errors:errors.length}))
  writeFileSync(`${o.out}/fly-${o.plane}-${o.kmh}-${high}.json`,JSON.stringify(r));say(!with0,`every tile within 300 m in view stands, ${o.kmh} km/h at ${high} m`)
  await browser.close()
}

async function land(){
  for(const input of o.input.split(',')){
    const {browser,page,errors}=await player(o.url,{touch:input==='touch',pad:input==='pad',size:input==='touch'?[844,390]:[1280,720]})
    for(const place of o.place.split(',')){
      const {q,runway,round,air,hop,taxi}=places[place],whole=input==='keys'&&!hop,pic=n=>page.screenshot({path:`${o.out}/${place}-${input}-${n}.jpg`,type:'jpeg',quality:88})
      try{
        await board(page,q,input,air);await sleep(700);await pic('gate')
        if(hop&&!taxi&&input==='keys'&&place!=='small'){
          await sleep(500);const from=await page.evaluate(()=>({...test.plane.at}));await page.keyboard.down('KeyS');await sleep(9000);await pic('back');await page.keyboard.up('KeyS');await sleep(1500)
          const to=await page.evaluate(()=>({...test.plane.at,wanted:__fly.w.wanted,out:!!document.querySelector('#nothing')}))
          say(Math.hypot(to.x-from.x,to.z-from.z)>8,`${place}: pushed back ${Math.hypot(to.x-from.x,to.z-from.z).toFixed(1)} m with S, wanted ${Math.round(to.wanted)}`)
        }
        // The whole round from its own stand; the short hop from the runway's beginning, once that stands.
        if(!whole&&!taxi){
          await page.evaluate(([[x0,z0],[x1,z1]])=>{const L=Math.hypot(x1-x0,z1-z0),ux=(x1-x0)/L,uz=(z1-z0)/L;__fly.put(x0+ux*60,z0+uz*60,Math.atan2(-ux,-uz))},runway)
          await page.waitForFunction(()=>debug.ready()&&!test.loading?.active,null,{timeout:120000,polling:300});await sleep(1500)
          await page.evaluate(([[x0,z0],[x1,z1]])=>{const h=test.plane.at;__fly.put(h.x,h.z,h.a)},runway)
        }
        await page.evaluate(([input,[[x0,z0],[x1,z1]],round,whole,taxi])=>{
          const F=__fly,h=test.plane.at,spec=test.plane.spec,L=Math.hypot(x1-x0,z1-z0),ux=(x1-x0)/L,uz=(z1-z0)/L,course=Math.atan2(-ux,-uz),hands=F.hands[input]
          const wps=whole?round.map(w=>[...w]):[];let phase=taxi?'taxi':'run',from=null,g0=null,t=0,top=0
          Object.assign(F,{over:null,log:[],events:[]})
          
          let start=[h.x,h.z],heading=h.a;const way=(taxi||[]).map(w=>[...w])
          F.pilot=(h,dt)=>{
            t+=dt;const g=F.floor(h.x,h.z);g0??=g;top=Math.max(top,h.speed)
            const s=(h.x-x0)*ux+(h.z-z0)*uz,off=(h.x-x0)*-uz+(h.z-z0)*ux,line=course+Math.max(-.6,Math.min(.6,off*.006)) // back to the runway's line
            const mark=(what)=>{phase=what;F.events.push([what,+t.toFixed(1),Math.round(h.speed*3.6),Math.round(h.y-g),Math.round(s),Math.round(off),+h.vy.toFixed(1)])}
            let c
            if(phase==='taxi'){
              const [wx,wz]=way[0],err=Math.atan2(Math.sin(Math.atan2(-(wx-h.x),-(wz-h.z))-h.a),Math.cos(Math.atan2(-(wx-h.x),-(wz-h.z))-h.a)),v=Math.abs(err)>.5?5:8
              c={gas:h.speed<v-.5?h.power<.25?1:0:h.speed>v+.5?-1:0,turn:Math.max(-1,Math.min(1,err*3)),rise:0}
              if(Math.hypot(wx-h.x,wz-h.z)<14){way.shift();F.events.push(['at',Math.round(h.x),Math.round(h.z),Math.round(h.speed*3.6)]);if(!way.length){start=[h.x,h.z];heading=null;mark('run')}}
            }else if(phase==='run'){c={gas:1,turn:Math.max(-1,Math.min(1,Math.atan2(Math.sin((heading??line)-h.a),Math.cos((heading??line)-h.a))*4)),rise:h.speed>spec.lift*.85?1:0};if(!h.landed){F.ran=Math.round(Math.hypot(h.x-start[0],h.z-start[1]));mark('climb')}}
            else if(phase==='climb'){c=F.want(h,{a:whole?heading:line,y:g0+(whole?110:45),speed:whole?400:spec.lift*1.7});if(h.y>g0+(whole?60:35))mark(whole?'round':'final')}
            else if(phase==='round'){const [wx,wz]=wps[0];c=F.want(h,{a:Math.atan2(-(wx-h.x),-(wz-h.z)),y:g0+120,speed:F.q?60:400,most:.7});if(Math.hypot(wx-h.x,wz-h.z)<450){wps.shift();if(!wps.length)mark('final')}}
            else if(phase==='final'){
              const touch=whole?500:Math.max(500,F.aim??=s+900),path=Math.max(0,(touch-s)*.07),y=g+Math.min(whole?120:60,path)
              c=F.want(h,{a:line,y,speed:whole&&s<-900?spec.lift*2:spec.lift*1.35,most:.4});if(h.y-g<7&&s>-50)mark('flare')
            }else if(phase==='flare'){c=F.want(h,{a:line,vy:-Math.max(.8,(h.y-g)*.35),speed:0,most:.2});if(h.landed)mark('down')}
            else{c={gas:-1,turn:0,rise:0};if(h.speed<.5){mark('stopped');F.over='landed';F.pilot=null;F.release();return}}
            F.phase=phase;hands(c);F.log.push([+t.toFixed(1),Math.round(h.x),Math.round(h.z),Math.round(h.speed*3.6),Math.round(h.y-g),+h.pitch.toFixed(2),+h.roll.toFixed(2),+h.power.toFixed(2)])
            F.top=top;if(t>420){F.over='too long in '+phase;F.pilot=null;F.release()}
          }
        },[input,runway,round,whole,taxi])
        let was='';const t0=Date.now()
        for(;;){const s=await page.evaluate(()=>({over:__fly.over,phase:__fly.phase}));if(s.phase!==was){was=s.phase;await pic(was)}if(s.over||Date.now()-t0>440000)break;await sleep(150)}
        const r=await page.evaluate(()=>({over:__fly.over,events:__fly.events,ran:__fly.ran,top:Math.round(__fly.top*3.6),missing:__fly.missing,last:__fly.log.slice(-4),why:__fly.why,heal:__fly.p.health}))
        say(r.over==='landed',`${place} by ${input}: ${r.over}, take-off run ${r.ran} m, fastest ${r.top} km/h · `+r.events.map(e=>e.join(' ')).join(' | ')+(r.missing?' missing '+r.missing:''))
        if(r.over!=='landed')console.log(JSON.stringify([r.last,r.why]))
        if(r.over==='landed'){
          await sleep(300);if(input==='keys')await page.keyboard.press('KeyE');if(input==='touch')await page.locator('#pad .act').tap();if(input==='pad'){await page.evaluate(()=>Object.assign(__pad.buttons[2],{pressed:true,value:1}));await sleep(150);await page.evaluate(()=>Object.assign(__pad.buttons[2],{pressed:false,value:0}))}
          say(await page.waitForFunction(()=>!test.plane.at,null,{timeout:5000}).then(()=>true,()=>false),`${place} by ${input}: got out`)
        }
      }catch(e){say(false,`${place} by ${input}: ${e.message.slice(0,300)}`);await pic('error')}
    }
    if(errors.length)say(false,input+' page errors '+errors.slice(0,3).join(' | '))
    await browser.close()
  }
}

// The other player stands by the runway and the plane goes over again and again; how evenly it is drawn there.
async function two(){
  const {browser,page:a}=await player(o.url,{size:[800,500]}),{page:b}=await join(browser,o.url,{size:[1000,600],name:'Vaataja'}),{runway:[[x0,z0],[x1,z1]]}=places.ulemiste
  await board(a,0);await go(b,5800,2560)
  await a.evaluate(q=>{if(q)test.plane.stands[0].spec=test.plane.stands[1].spec},o.plane==='plane2')
  await a.evaluate(([x0,z0,x1,z1,kmh])=>{const F=__fly,a=Math.atan2(-(x1-x0),-(z1-z0));F.put(x0,z0,a,F.floor(x0,z0)+45,kmh/3.6);const y=F.floor(x0,z0)+45;let t=0;F.pilot=(h,dt)=>{t+=dt;Object.assign(h,{speed:kmh/3.6,y:y+12*Math.sin(t*.7),vy:0,pitch:.1*Math.cos(t*.7),power:.8,landed:false,roll:.5*Math.sin(t*.5)});h.a=a+.18*Math.sin(t*.5);if(h.x>x1)F.over='there',F.pilot=null}},[x0,z0,x1,z1,+o.kmh])
  await b.evaluate(async([x,z])=>{const {onFrame,G,camera,w,floor}=await import('./game.js');window.__see=[];const y=floor(x,z)+30
    onFrame(507,dt=>{const q=w.others.find(q=>q.heli),k=q&&G.actors.get(q.id);if(!k)return;const m=k.position;camera.position.set(m.x-40,m.y+12,m.z+22);camera.lookAt(m.x,m.y,m.z);__see.push([performance.now(),m.x,m.y,m.z,!!k.plane,dt])})},[5800,2560])
  let n=0;while(!await a.evaluate(()=>__fly.over)){await b.screenshot({path:`${o.out}/two-${o.kmh}-${n++}.jpg`,type:'jpeg',quality:85});await sleep(1500)}
  // What is even enough depends on the machine: run it on the old server too.
  // The speed over each tenth of a second of pictures: two pages on one card come too unevenly to judge picture by picture.
  const see=await b.evaluate(()=>__see),v=[],step=(i,k)=>Math.hypot(see[i][1]-see[k][1],see[i][2]-see[k][2],see[i][3]-see[k][3])
  for(let i=1,k=0,t=0;i<see.length;i++){t+=see[i][5];if(t>=.1){v.push(step(i,k)/t*3.6);k=i;t=0}}
  const flown=v.slice(15,-8),off=flown.map(q=>Math.abs(q-o.kmh)/o.kmh)
  const delay=await b.evaluate(()=>test.interp?.players)
  console.log(JSON.stringify({tenths:flown.length,kmh:Math.round(flown.reduce((a,b)=>a+b)/flown.length),p5:Math.round(pct(flown,.05)),p95:Math.round(pct(flown,.95)),off95:+pct(off,.95).toFixed(3),off99:+pct(off,.99).toFixed(3),min:Math.round(Math.min(...flown)),max:Math.round(Math.max(...flown)),model:see.at(-1)?.[4],delay}))
  say(pct(off,.95)<.2,`the other player sees it go evenly at ${o.kmh} km/h`)
  await browser.close()
}
// B2278: on foot into the hangar, what the mechanic says, a wing against the door frame, and the plane that two players want.
async function hangar(){
  const {browser,page:a,errors}=await player(o.url),pic=(page,n)=>page.screenshot({path:`${o.out}/hangar-${n}.jpg`,type:'jpeg',quality:88}),action=page=>page.evaluate(()=>JSON.stringify(__fly.G.action)||'')
  await go(a,4588,2283)
  const t=await a.evaluate(()=>{const A=test.airport;for(let t=A.time;t<A.time+5400;t+=5)if([6,7].every(id=>A.at(t).some(q=>q.id===id&&q.doing==='hoolduses'))){A.pin(t);return t}return null});say(t!==null,'a time when two planes stand there')
  // In by the north door and round the frame to the aisle, by the keys.
  const walk=async(x,z)=>{await a.evaluate(to=>{__fly.walk=to},[x,z]);const ok=await a.waitForFunction(()=>!__fly.walk,null,{timeout:25000}).then(()=>true,()=>false);await a.evaluate(()=>{__fly.walk=null;__fly.release()});return ok}
  await walk(4596,2276);say(await walk(4610,2276)&&await walk(4636,2281)&&await walk(4640.4,2281),'walked in by the door to the mechanic '+await a.evaluate(()=>[__fly.p.x,__fly.p.z].map(Math.round)));await sleep(600);await pic(a,'walk')
  say(/mehaanik/.test(await action(a)),'he is asked with E '+await a.evaluate(()=>[__fly.p.x,__fly.p.z,__fly.p.dead,__fly.p.fall,__fly.G.keys.size].join()));await a.keyboard.press('KeyE');await sleep(700);await pic(a,'talk');say(/Needi-Arvo/.test(await a.evaluate(()=>document.body.innerText)),'he answers');await a.keyboard.press('Escape');await sleep(300)
  // The other player, by the same plane. The clock is pinned on both pages.
  const {page:b}=await join(browser,o.url,{size:[800,500],name:'Vaataja'});await go(b,4639,2263.8);await b.evaluate(t=>test.airport.pin(t),t);await sleep(800)
  const list=page=>page.evaluate(()=>test.airport.list.filter(q=>q.id===6||q.id===7||/^left[67]/.test(q.id)).map(q=>[q.id,q.look,q.x,q.z,q.a].join()).join(' ')),[u,v]=[await list(a),await list(b)];say(u===v&&u.split(' ').length===2,'both see the same two: '+u)
  await go(a,4637,2263.8);await sleep(600);say(/ennuk/.test(await action(a))&&/ennuk/.test(await action(b)),'both are asked');await Promise.all([a.keyboard.press('KeyE'),b.keyboard.press('KeyE')]);await sleep(2500)
  const own=await Promise.all([a,b].map(p=>p.evaluate(()=>!!test.plane.at)));say(own.filter(Boolean).length===1,'one of them has it: '+own);const pilot=own[0]?a:b,other=own[0]?b:a
  say(await other.evaluate(()=>test.plane.status(6)==='flown'&&!test.airport.list.some(q=>q.id===6)),'for the other it is taken');await pic(pilot,'seat');await pic(other,'other')
  // Askew: the left wing meets the door frame. Then back and out.
  await pilot.evaluate(()=>__fly.put(4637,2267,Math.PI/2));await pilot.keyboard.down('KeyW');let low=0;let gas=true;const give=async on=>{if(on!==gas){gas=on;await pilot.keyboard[on?'down':'up']('KeyW');await pilot.keyboard[on?'up':'down']('KeyS')}}
  for(let k=0;k<160;k++){await sleep(100);const h=await pilot.evaluate(()=>test.plane.at&&{x:test.plane.at.x,v:test.plane.at.speed});if(!h){low=null;break}if(low>2&&h.v<.3)break;low=Math.max(low,h.v);await give(h.v<4.5)}
  await pilot.keyboard.up('KeyW');await pilot.keyboard.up('KeyS');await sleep(800);await pic(pilot,'frame');const hit=await pilot.evaluate(()=>test.plane.at&&[test.plane.at.x,test.plane.at.z]);say(hit&&hit[0]>4603,`the frame stopped it at ${hit?.map(v=>v.toFixed(1))}, fastest ${low?.toFixed(1)} m/s`)
  await pilot.keyboard.down('KeyS');await sleep(5000);await pilot.keyboard.up('KeyS');await sleep(1200);const back=await pilot.evaluate(()=>test.plane.at?.x);say(hit&&back>hit[0]+2,'backed off to '+back?.toFixed(1)+(back>hit?.[0]+2?'':' '+await pilot.evaluate(()=>{const h=test.plane.at;return JSON.stringify([h,[...__fly.G.keys],__fly.G.walls.filter(b=>!b.line&&Math.hypot(b.x-h.x-17.6,b.z-h.z)<9).map(b=>[b.x,b.z,b.w,b.d,b.h,b.base,b.plane])])})))
  await pilot.evaluate(()=>{__fly.put(4560,2259.85,Math.PI/2)});await sleep(1500);await pilot.keyboard.press('KeyE');await sleep(1500);say(await pilot.evaluate(()=>!test.plane.at&&test.plane.status(6)==='left'),'left on the apron');await pic(other,'left')
  console.log('state '+await other.evaluate(()=>JSON.stringify(__fly.net.state['air:6'])));if(errors.length)say(false,'page errors '+errors.slice(0,3).join(' | '));await browser.close()
}
// Full speed at a tower, at an airliner in the air and past it: the first two are crashes, whatever the step.
async function hit(){
  const {browser,page}=await player(o.url),kmh=+o.kmh
  const ram=(x,y,z,a,back)=>page.evaluate(async([x,y,z,a,back,v])=>{
    const F=__fly;F.over=null;F.put(x+Math.sin(a)*back,z+Math.cos(a)*back,a,y,v);let left=back+60
    F.pilot=(h,dt)=>{Object.assign(h,{a,y,speed:v,vy:0,pitch:0,roll:0,landed:false,power:1});left-=v*dt;if(left<0){F.over='through';F.pilot=null}}
    while(!F.over)await new Promise(r=>setTimeout(r,30));return [F.over,F.last&&Math.round(Math.hypot(F.last.x-x,F.last.z-z))]
  },[x,y,z,a,back,kmh/3.6])
  const again=async()=>{if(!await page.evaluate(()=>!!test.plane.at)){await page.waitForFunction(()=>!__fly.p.fall||__fly.net.now()-__fly.p.fall>2500);await page.evaluate(()=>test.plane.board(test.plane.stands[0]));await page.waitForFunction(()=>!!test.plane.at,null,{timeout:8000})}}
  await page.evaluate(()=>{__fly.q=0});await go(page,1000,150);await again()
  const towers=await page.evaluate(()=>{const g=(b,k)=>b.line?(b['min'+k]+b['max'+k])/2:b[k.toLowerCase()];return __fly.G.walls.filter(b=>b.h-__fly.floor(g(b,'X'),g(b,'Z'))>60&&!b.base).map(b=>[g(b,'X'),g(b,'Z'),b.h]).slice(0,4)})
  if(!towers.length)say(false,'no tower here')
  for(const [x,z,top] of towers){await again();const r=await ram(x,top-12,z,-1.2,260);say(r[0]==='gone',`tower ${Math.round(x)},${Math.round(z)} at ${kmh} km/h: ${r}`);await sleep(2600)}
  // An airliner on its way up or down, higher than 60 m, held still by the clock.
  await go(page,5800,2560);await again()
  const q=await page.evaluate(async()=>{const {traffic}=await import('./airport-rules.js'),t0=test.airport.time;for(let t=t0;t<t0+3000;t+=.5)for(const q of traffic(t))if(q.alt>70&&q.alt<110){test.airport.pin(t);return {id:q.id,x:q.x,z:q.z,a:q.a}}})
  await page.evaluate(q=>{__fly.put(q.x+200,q.z+200,0,300,50);__fly.pilot=h=>Object.assign(h,{x:q.x+200,z:q.z+200,y:300,speed:50,vy:0,pitch:0,roll:0})},q);await page.waitForFunction(()=>debug.ready(),null,{timeout:120000});await sleep(2500)
  const y=await page.evaluate(id=>test.airport.list.find(q=>q.id===id)?.y,q.id)
  const over=await ram(q.x,y+30,q.z,q.a+1.57,250);say(over[0]==='through',`over the airliner: ${over}`)
  const under=await ram(q.x,y-25,q.z,q.a+1.57,250);say(under[0]==='through',`under the airliner: ${under}`)
  const into=await ram(q.x,y+1,q.z,q.a+1.57,250);say(into[0]==='gone',`into the airliner ${q.id} at ${Math.round(y)} m, ${kmh} km/h: ${into}`)
  await browser.close()
}
try{await {fly,land,two,hit,hangar}[o.part]()}finally{console.log(bad.length?bad.length+' BAD':'KORRAS')}
process.exit(bad.length?1:0)
