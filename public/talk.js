import {pad} from './rumble.js'
import {B,mark as name} from './pad-buttons.js'
import {headingTo} from './facing.js'
import {stance} from './head-turn-rules.js'
import {stepNpc} from './npc-motion.js'
import {speak} from './voice-rules.js'
import {row,read,behind,TOLD,LOST,EASING,UNSEEN} from './shared-talk-rules.js'
import {hears} from './shared-cars-rules.js'
// Street conversations with pedestrians. The rules at the top are pure so node tests can
// import them. talker() wires them to the city, the camera and two small HUD elements.
// Conversations are local: other players keep seeing the walker on its shared route.
import {lines,player,topics,names,moods} from './lines.js'
import {cityMinutes,clockText} from './clock.js'
import {blip} from './sound.js'
import {ask as finnAsks,answer as finnHears,bar,lines as parnu} from './parnu-rules.js'
import {show as onScreen,over as overGame} from './screen.js'

export const reach=2.2,away=4,idle=12,grudgeTime=90
const questions=['time','way','scooter']

// A stable number from a walker id, the same on every client.
export function hash(s){
  let h=2166136261
  for(const c of String(s)){h^=c.codePointAt(0);h=Math.imul(h,16777619)}
  h^=h>>>16;h=Math.imul(h,0x45d9f3b);h^=h>>>16
  return h>>>0
}
// B1594: a Finnish tourist in Pärnu (road-art.js) asks for the karaoke bar or long drink instead of small talk
// (parnu-rules.js ask and answer); his lines when the world ends the talk are parody-names.js parnu.lines.fi.
const speech=lang=>lang==='fi'?parnu.fi:lines[lang]
// Who a pedestrian is: language, first name, mood, two favourite topics and whether they give tips. from: a
// language the walker brings along (B1519: 'lv' for one over from Valka, B1594: 'fi', road-art.js), else one by the seed.
export function personality(id,from){
  const seed=hash(id),lang=speech(from)?from:seed%25<3?'ru':seed%25<5?'en':'et'
  const mood=moods[(seed>>>9)%moods.length],first=(seed>>>12)%topics.length
  const second=(first+1+(seed>>>16)%(topics.length-1))%topics.length
  return {id:String(id),seed,lang,name:names[lang][(seed>>>5)%names[lang].length],mood,
    topics:[topics[first],topics[second]],helpful:(seed>>>20)%4<({rõõmus:3,jutukas:2}[mood]??1)}
}
// A line chosen by the seed, never the one said last time.
export function pick(pool,seed,last){
  let i=seed%pool.length
  if(pool.length>1&&pool[i]===last)i=(i+1)%pool.length
  return pool[i]
}
// Break text into lines of at most width characters, at spaces where possible.
export function wrap(text,width=28){
  const out=[];let line=''
  for(let word of String(text).split(/[ \t\n]+/).filter(Boolean)){
    while([...word].length>width){
      if(line){out.push(line);line=''}
      out.push([...word].slice(0,width).join(''));word=[...word].slice(width).join('')
    }
    if(!word)continue
    if(line&&[...line].length+1+[...word].length>width){out.push(line);line=word}
    else line=line?line+' '+word:word
  }
  if(line)out.push(line)
  return out
}
export const fill=(line,vars)=>line.replace(/\{(\w+)\}/g,(m,k)=>vars[k]??m)
// Compass point 0..7 from north clockwise. North is -z and east is +x, as on the minimap.
export function compass(dx,dz){
  return ((Math.round(Math.atan2(dx,-dz)/(Math.PI/4))%8)+8)%8
}
export function distanceText(d,lang){
  // A no-break space keeps the number and unit on one bubble line.
  const s=d<995?Math.round(d/10)*10+'\u00a0m':(d/1000).toFixed(1)+'\u00a0km'
  return lang==='en'?s:s.replace('.',',')
}
const pool=(L,kind,topic)=>Array.isArray(L[kind])?L[kind]:L[kind][topic]
const ask=kind=>({kind,text:player[kind]})

// The first line. ctx: wanted (the player is being chased), grudge (ran this walker over
// recently), count (earlier conversations with this walker) and last (the line said last).
export function begin(person,ctx={}){
  const L=speech(person.lang),count=ctx.count||0,seed=person.seed+count*7
  const s={person,count,step:0,asked:[],warm:false,choices:[],done:false,hurry:false}
  // B2119: ctx.known is what this one says of the player's name (repute.js); the talk then goes on as ever.
  const known=ctx.known&&person.lang==='et'?ctx.known+' ':''
  if(ctx.wanted)return {...s,say:pick(L.refuse,seed,ctx.last),done:true,hurry:true}
  if(ctx.grudge)return {...s,say:pick(L.angry,seed,ctx.last),done:true,hurry:true}
  // B1594: a Finnish tourist asks for the karaoke bar or long drink, in Finnish; the replies are Estonian.
  if(person.lang==='fi')return {...s,...finnAsks(person,count)}
  const topic=person.topics[count%2],q=questions[(person.seed+count)%3]
  return {...s,topic,say:known+pick(pool(L,'open',topic),seed,ctx.last),
    choices:[{kind:'friendly',text:player[topic].friendly},{kind:'cheeky',text:player[topic].cheeky},ask(q)]}
}
// The answer to choice i. ctx: time, street and tip ({place,distance,dx,dz} of the nearest marker).
export function reply(s,i,ctx={}){
  const c=s.choices[i]
  if(s.done||!c)return s
  if(s.quest)return finnHears(s,i,ctx) // B1594
  const {person}=s,L=speech(person.lang),step=s.step+1,salt=person.seed+s.count*7+step*13
  const asked=[...s.asked,c.kind],warm=s.warm||c.kind==='friendly'
  let say=fill(pick(pool(L,c.kind,s.topic),salt,s.say),{time:ctx.time||'12:00',street:ctx.street||'Tallinn'})
  if(c.kind==='bye'&&warm&&person.helpful&&ctx.tip){
    const {place,distance,dx,dz}=ctx.tip
    say+=' '+fill(pick(L.tip,salt),{place,dist:distanceText(distance,person.lang),dir:L.dirs[compass(dx,dz)]})
  }
  const done=step>=2||c.kind==='bye'||c.kind==='exit'||person.mood==='kiirustav'||c.kind==='cheeky'&&person.mood==='tusane'
  const next=questions.find(k=>!asked.includes(k))
  return {...s,step,asked,warm,say,done,hurry:c.kind==='exit'&&person.mood==='tusane',
    choices:done?[]:[ask('bye'),...next?[ask(next)]:[],ask('exit')]}
}
// Ended by the world: the player walked off or mounted (away), waited (timeout),
// got hurt nearby (hurt) or became wanted (wanted).
export function end(s,reason){
  const L=speech(s.person.lang),kind={hurt:'hurt',wanted:'refuse'}[reason]||'leave'
  return {...s,say:pick(L[kind],s.person.seed+s.count+s.step,s.say),done:true,choices:[],hurry:kind!=='leave'}
}

// B942: only a walker on its route and shown on the street can talk: not one lying dead
// (shot, hidden by city.js while the body lies there) nor one knocked over (reactions).
export const canTalk=(o,reactions)=>!!o?.route&&o.actor?.visible!==false&&!reactions?.has(o.id)

// B2094: nobody stands talking out on the road: the walker first goes on along its way to the pavement, or back to the one it
// came from where that is nearer. Seconds of its way at its own pace (below zero: back), 0 when it is off the road already or
// no pavement is within FAR s. WALKON times its own pace. In company the others, a metre behind, are to be off the road too.
export const FAR=20,WALKON=1.3
export function toKerb(o,t){
  if(!o.onRoad)return 0
  const on=k=>{const q=o.route(t+k);return !!o.onRoad(q.x,q.z)},more=(o.folks?.length>1?1.5:.7)/(o.speed||1.4)
  if(!on(0))return 0
  for(let k=.2;k<=FAR;k+=.2)for(const s of [1,-1])if(!on(s*k)&&!on(s*(k+more)))return s*(k+more)
  return 0
}

// Whether one on the pavement who is about to step on the road (at route time t) lets somebody by first: a car that rolls towards where
// they will be within two seconds. cars: {x, z, a, v} (its nose is at −sin a, −cos a).
export const LOOK=8 // s at most: then the zebra's own rule holds the cars
export function letBy(o,t,cars){
  if(!o.onRoad)return false
  const at=k=>o.route(t+k/(o.speed||1.4)),here=at(0),to=at(.8)
  if(o.onRoad(here.x,here.z)||!o.onRoad(to.x,to.z))return false
  for(const q of [to,at(2.2),at(4.5)])for(const c of cars){
    if(!(c.v>.5))continue
    const dx=q.x-c.x,dz=q.z-c.z,fx=-Math.sin(c.a),fz=-Math.cos(c.a),along=dx*fx+dz*fz
    if(along>-3&&along<5+2*c.v&&Math.abs(dx*fz-dz*fx)<1.8)return true
  }
  return false
}
const turn=(a,b,f)=>{const d=Math.atan2(Math.sin(b-a),Math.cos(b-a));return a+d*Math.min(1,f)}

// Browser side. markers: [{name,x,z}] for tips. reactions: main.js's map of walkers hit by vehicles.
export function talker({w,town,camera,reactions,markers=[],ui}){
  const {p,stats,net}=w
  const bubble=document.createElement('div'),menu=document.createElement('div')
  bubble.id='talkBubble';menu.id='talkMenu';bubble.hidden=menu.hidden=true
  overGame(bubble);onScreen(menu,'window')
  const memory=new Map(),grudges=new Map(),held=new Map(),v=camera.position.clone()
  let clock=0,scan=0,near=null,chat=null,shown=null,ended=''
  const walkers=()=>{const all=[];for(const t of town.tiles.values())all.push(...t.walkers.filter(o=>!o.mount));return all} // B1393: nobody talks from a bicycle
  const rolling=()=>{const l=[];for(const t of town.tiles.values())for(const c of t.cars||[]){const q=c.actor.position;if(q.y>-50)l.push({x:q.x,z:q.z,a:c.actor.rotation.y,v:c.speed||0})}return l}
  const find=id=>{for(const t of town.tiles.values())for(const o of t.walkers)if(o.id===id)return o}
  // B2094: a walker held here, or beside one who is: whoever walks together stops together.
  const taken=o=>held.has(o.id)||o.still!=null
  function release(id,h){
    const {o}=h
    if(o){o.talking=false;if(h.leads&&o.folks)for(const m of o.folks){m.still=null;m.pace=0}}
    held.delete(id)
  }
  const gap=q=>Math.hypot(q.x-p.x,q.z-p.z)
  // B2136: the others near by hear of who stands here, when it stops, now and then while it does, and when it goes.
  function tell(id,h,now){
    if(h.saidUntil===h.until&&(h.until!==Infinity||now-h.said<TOLD))return
    h.said=now;h.saidUntil=h.until
    if(net.online&&w.others.some(q=>hears(p,q)))net.send({cars:{t:Math.round(now*1000),g:[],h:row(id,h,h.o.lag(),now)}})
  }
  // One who talks with player q: held here as on q's page, brought there at a walk.
  net.onTalk=(q,m)=>{
    const now=net.now()/1000,r=read(m.h,m.t/1000),had=held.get(r.id),o=find(r.id)
    if(had){if(had.by===q.id){had.until=Math.min(had.until,r.until);had.rate=r.rate;had.heard=now}return}
    if(w.game||now>=r.until||!canTalk(o,reactions)||o.still!=null)return
    const h={since:r.since,back:r.back,side:r.side,ease:Math.abs(r.side)/WALKON,lag:0,rate:r.rate,until:r.until,last:now,angle:o.actor.rotation.y,by:q.id,face:q,heard:now}
    // Where its own page has it, a little later or earlier on its way than here.
    h.late=r.late-o.lag();h.from=now;h.off=behind(h,now)+h.late
    h.join=gap(o.actor.position)>UNSEEN?0:Math.min(EASING,Math.max(.6,Math.abs(h.off)/WALKON))
    held.set(r.id,h)
  }
  // How far off the player may be: further by the way the walker went to get off the road (B2094).
  const roam=h=>away+(h?.side?Math.min(10,Math.abs(h.side)*(h.o?.speed||1.4)):0)
  function nearest(){
    let best=reach+1,found=null
    for(const o of walkers()){
      const d=gap(o.actor.position)
      if(d<best&&canTalk(o,reactions)&&Math.abs(o.actor.position.y-p.y)<1.6){best=d;found=o}
    }
    return found
  }
  function context(){
    const tip=markers.map(m=>({place:m.name,distance:gap(m),dx:m.x-p.x,dz:m.z-p.z})).sort((a,b)=>a.distance-b.distance)[0]
    // B1594: the way to the karaoke bar in Pärnu, for a Finn's answer.
    return {time:clockText(cityMinutes(net.now(),net.epoch)),street:town.street(p.x,p.z),tip,bar:{dist:distanceText(Math.hypot(bar.x-p.x,bar.z-p.z),'fi'),dir:compass(bar.x-p.x,bar.z-p.z)}}
  }
  function show(id,state){
    const m=memory.get(id)
    m.last=state.say
    bubble.lang={ru:'ru',en:'en',lv:'lv',fi:'fi'}[state.person.lang]||'et'
    const name=document.createElement('b');name.textContent=state.person.name
    bubble.replaceChildren(name,...wrap(state.say).flatMap((line,i)=>i?[document.createElement('br'),line]:[line]))
    bubble.hidden=false;shown={id,until:Infinity}
    speak(state.say,find(id)?.actor) // B1517
    blip()
    if(!state.done){chat.state=state;chat.at=clock;return menuFor(state)}
    // The last line stays up while the walker turns away and catches up with its route.
    const h=held.get(id)
    if(h){h.until=net.now()/1000+(state.hurry?1:2.6);h.rate=state.hurry?1.3:.7}
    shown.until=clock+(state.hurry?2.8:4.2)
    chat=null;menuFor(null)
  }
  function menuFor(state){
    document.body.classList.toggle('talking',!!state)
    menu.hidden=!state
    if(!state)return menu.replaceChildren()
    const list=document.createElement('ol');all=[]
    state.choices.forEach((c,i)=>{
      const li=document.createElement('li'),b=document.createElement('button'),k=document.createElement('kbd')
      k.textContent=i+1;b.append(k,c.text)
      b.onclick=()=>{b.blur();choose(i)}
      li.append(b);list.append(li);all.push(b)
    })
    const hint=document.createElement('small'),m=i=>name(i,pad.xbox)
    hint.textContent=pad.on?m(B.up)+' '+m(B.down)+' valib · '+m(B.cross)+' vastab · '+m(B.circle)+' lahkub':'1–'+state.choices.length+' vastab · mine eemale, kui aitab'
    menu.replaceChildren(list,hint);marked=pad.on?0:-1;mark(0)
  }
  // B2140: with a controller: up and down mark an answer, ✕ gives it, ○ ends the talk (gamepad.js).
  let marked=-1,all=[]
  function mark(by){
    if(!all.length)return
    if(by)marked=(marked+by+all.length)%all.length
    if(marked>=0)all.forEach((b,i)=>b.classList.toggle('on',i===marked))
  }
  function start(o){
    if(chat||taken(o))return
    const person=personality(o.id,o.lang),m=memory.get(o.id)||{count:0,last:''}
    const state=begin(person,{wanted:w.wanted>0,grudge:clock-(grudges.get(o.id)??-1e9)<grudgeTime,count:m.count,last:m.last,known:w.greeting?.(o.id)})
    m.count++;memory.set(o.id,m)
    // A walker that has come too close takes a small step along its route to stand apart.
    const now=net.now()/1000,back=[0,.2,-.2,.4,-.4,.6,-.6,.8,-.8,1,-1].find(k=>gap(o.route(now-k))>=1.4)??0
    held.set(o.id,{tell:true,since:now,back,lag:0,rate:.7,until:Infinity,last:now,angle:o.actor.rotation.y})
    chat={id:o.id,person,health:stats.health,fall:p.fall,at:clock}
    show(o.id,state)
  }
  function choose(i){
    if(!chat)return
    const next=reply(chat.state,i,context())
    if(next!==chat.state)show(chat.id,next)
  }
  window.addEventListener('keydown',e=>{
    const n=/^(Digit|Numpad)([1-3])$/.exec(e.code)
    if(!n||!chat||e.repeat||ui?.modal)return
    e.preventDefault();choose(Number(n[2])-1)
  })
  const api={
    // A conversation owns the number keys 1–3 while it is open.
    get busy(){return !!chat},
    // Called from the prompt chain on foot. True while a conversation holds the prompt.
    prompt(){
      if(chat)return true
      if(p.ride||w.game)return false
      if(clock>=scan){scan=clock+.12;near=nearest()}
      if(!canTalk(near,reactions)||taken(near)||gap(near.actor.position)>reach||Math.abs(near.actor.position.y-p.y)>2.5)return false // B2067: nor through a ceiling
      const o=near
      w.prompt('E','Talk',()=>start(o))
      return true
    },
    // After the traffic and the camera have moved this frame.
    update(dt){
      clock+=dt
      for(const [id,hit] of reactions)if(p.ride&&gap(hit)<12)grudges.set(id,clock)
      const now=net.now()/1000
      for(const [id,h] of held){
        const o=find(id)
        h.o=o||h.o
        if(w.game||!canTalk(o,reactions)){release(id,h);continue}
        // B2094: of two who walk together and are both held, the first one's stop is the other's too.
        h.leads??=!o.folks||o.still==null
        if(h.by!==undefined&&now-h.heard>LOST)h.until=Math.min(h.until,now) // B2136
        // While held here, city.js leaves the walker's own pause for players in its way alone.
        o.talking=true
        const walking=now>=h.until,dt1=now-h.last,step=dt1*h.rate
        h.last=now
        if(!h.leads){
          if(walking){release(id,h);continue}
          h.at=o.actor.position;o.actor.rotation.y=h.angle=turn(h.angle,h.stance=stance(h.stance,headingTo(h.at,h.face||p)),dt*7);stepNpc(o.actor,now,o.offset)
          continue
        }
        // B2094: off the road first.
        if(h.side===undefined){h.side=toKerb(o,h.since);if(h.side){h.back=-h.side;h.ease=Math.abs(h.side)/WALKON}}
        if(h.tell)tell(id,h,now)
        // Paused, the walker falls behind its shared route; afterwards it walks faster
        // (or, a step ahead, slower) along the same route until it is back in step with everyone else.
        if(walking&&h.lag>0&&now-h.until<LOOK&&letBy(o,now-dt1-h.lag,rolling())){h.lag+=dt1;h.rate=Math.min(1,h.rate+dt1*.04)} // and makes up for it after
        else h.lag=walking?h.lag-Math.sign(h.lag)*Math.min(step,Math.abs(h.lag)):behind(h,now)+(h.late||0)-(h.join?h.off*Math.max(0,1-(now-h.from)/h.join):0)
        if(walking&&!h.lag){release(id,h);continue}
        const t=now-h.lag,q=o.route(t),a=o.actor
        const pace=h.t===undefined||!(dt1>0)?0:(t-h.t)/dt1,going=h.side&&!walking&&now-h.since<h.ease
        h.t=t
        // B2094: road-art.js puts it, and whoever walks with it, where its way has it at that moment, before the cars look.
        if(o.folks)for(const m of o.folks){m.still=t;m.pace=pace}
        else a.position.set(q.x,town.height(q.x,q.z)+.08,q.z)
        const v0=a.position;h.at={x:v0.x,y:v0.y,z:v0.z}
        h.angle=turn(h.angle,walking||going?q.heading+(going&&h.side<0?0:Math.PI):h.stance=stance(h.stance,headingTo(q,h.face||p)),dt*7)
        a.rotation.y=h.angle
        stepNpc(a,now,o.offset)
      }
      // Distances are checked against where the held walker is shown, not its shared route.
      if(chat){
        const o=find(chat.id)
        if(w.game||!canTalk(o,reactions)){held.delete(chat.id);chat=null;menuFor(null);bubble.hidden=true;shown=null}
        else{
          const why=stats.health<chat.health?'hurt':w.wanted>0?'wanted':p.ride||p.fall!==chat.fall||gap(o.actor.position)>roam(held.get(chat.id))?'away':clock-chat.at>idle?'timeout':''
          if(why){ended=why;show(chat.id,end(chat.state,why))}
        }
      }
      const o=shown&&clock<shown.until&&!w.game&&find(shown.id)
      if(!o){if(shown){shown=null;bubble.hidden=true}return}
      v.copy(o.actor.position);v.y+=2.25;v.project(camera)
      bubble.hidden=v.z>1||gap(o.actor.position)>30
      bubble.style.transform='translate('+((v.x+1)/2*innerWidth).toFixed(1)+'px,'+((1-v.y)/2*innerHeight).toFixed(1)+'px) translate(-50%,-100%)'
    },
    // B1811: where walker o stands as everyone sees it (B2094: its actor stands there all through the frame).
    where(o){return held.size?held.get(o.id)?.at||o.actor.position:o.actor.position},
    mark,answer(){if(chat&&clock-chat.at>.25)choose(Math.max(0,marked))},leave(){if(chat){ended='away';show(chat.id,end(chat.state,'away'))}},
    get chat(){return chat},get ended(){return ended},choose,held
  }
  if(globalThis.location?.search==='?test')globalThis.talk=api
  return api
}
