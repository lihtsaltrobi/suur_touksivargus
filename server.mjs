import {pickupAllowed,inReach} from './public/air-rules.js'
import {popPoint,caught,recharge} from './public/pop-rules.js'
import {appearance} from './public/appearance.js'
import {contact,vehicles} from './public/motion.js'
import {wheelSpots,validTyres} from './public/tyres.js'
import http from 'node:http'
import {gunzipSync} from 'node:zlib'
import {readFile} from 'node:fs/promises'
import {pluginIds} from './server/plugins.mjs'
import {fileURLToPath} from 'node:url'
import {WebSocketServer} from './server/ws/wrapper.mjs'
import {data,venues,transit,country,useElevationCache} from './server/geo.mjs'
import {elevationPath} from './server/elevation.mjs'
import {project} from './public/projection.js'
import {graffiti} from './server/graffiti.mjs'
import {apartments,validKey,hashKey,flatId} from './server/apartment.mjs'
import {photoWall} from './server/photos.mjs'
import {photo} from './public/photo-rules.js'
import {randomBytes} from 'node:crypto'
import {mathContest} from './server/math.mjs'
import {eventBoard} from './server/events.mjs'
import {buildBoard} from './server/build.mjs'
import {seaBoss} from './server/seaboss.mjs'
import {electionBoard} from './server/election.mjs'

process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const plugins=await pluginIds('public/plugins')
// Real police stations from OpenStreetMap (amenity=police), as world coordinates and a name.
const stations=JSON.parse(await readFile('server/police.json','utf8')).map(([lon,lat,name])=>[...project([lon,lat]),name])
const mime={html:'text/html',css:'text/css',js:'text/javascript',json:'application/json',ttf:'font/ttf',svg:'image/svg+xml'}
import {moves,judge,reach,validAct,lagSlack,parry,special,judgeSpecial,charge,knock,judgeKnockout} from './public/fists.js'
import {bounded,validShots,allowGrenade,droneOf,validState,validColor,playerName,pickupLedger,validRep,wealthBoard,petOf,validParry,memorialBook,validBus} from './server/state.mjs'
import {messageStore} from './server/messages.mjs'
import {chatLimiter,chatPlace,chatMessage} from './server/chat.mjs'
import {messageText} from './public/phone.js'
import {seatOf} from './public/seats.js'
import {hitchOf} from './public/hitch-rules.js'
import {skiing} from './public/ski.js'
import {robberyLedger} from './public/rob-rules.js'
import {attacks,validCover} from './public/cover-rules.js'
import {away,isAway,activity} from './public/away-rules.js'
import {validHeli} from './public/heli-rules.js'
import {validBoat} from './public/boat-rules.js'
useElevationCache(elevationPath(process.env))
let activeTiles=0
const origin=process.env.PUBLIC_ORIGIN
const server=http.createServer(async(req,res)=>{
  try{
    if(req.method==='POST'&&req.url==='/snaps')return await upload(req,res) // B923
    if(!['GET','HEAD'].includes(req.method))return res.writeHead(405).end()
    if(req.url==='/healthz')return res.writeHead(200,{'Content-Type':'text/plain','Cache-Control':'no-store'}).end(process.env.REVISION||'local')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Cache-Control','no-cache')
    const path=new URL(req.url,'http://localhost').pathname
    const match=/^\/(tile|photo|atlas|live|terrain|streets|houses|roads|walks|oldtown)\/(-?\d{1,4})\/(-?\d{1,4})$/.exec(path)
    if(match){
      const [,type,i,j]=match
      if(activeTiles>=160)return res.writeHead(503).end()
      activeTiles++
      let value
      try{value=await data(type,+i,+j)}finally{activeTiles--}
      if(!value)throw Error()
      if(type==='terrain')res.setHeader('Cache-Control','public,max-age=86400')
      if(['roads','walks','oldtown'].includes(type))return res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'public,max-age=3600',...(/\bgzip\b/.test(req.headers['accept-encoding']||'')?{'Content-Encoding':'gzip'}:{})}).end(/\bgzip\b/.test(req.headers['accept-encoding']||'')?value:gunzipSync(value))
      res.setHeader('Content-Type',(type==='photo'||type==='atlas')?'image/jpeg':'application/json')
      if((type==='photo'||type==='atlas'))res.setHeader('Cache-Control','public,max-age=86400')
      return res.end((type==='photo'||type==='atlas')?value:JSON.stringify(value))
    }
    const whole={'/transit':transit,'/country':country}[path]
    if(whole){
      res.setHeader('Content-Type','application/json')
      if(/\bgzip\b/.test(req.headers['accept-encoding']||''))return res.writeHead(200,{'Content-Encoding':'gzip'}).end(whole)
      return res.end(gunzipSync(whole))
    }
    const snap=/^\/snaps\/(\d{1,9})\.jpg$/.exec(path),jpeg=snap&&wall.image(+snap[1])
    if(jpeg){res.setHeader('Content-Type','image/jpeg');res.setHeader('Cache-Control','public,max-age=86400');return res.end(jpeg)}
    if(path==='/plugins')return res.end(JSON.stringify(plugins))
    if(path==='/stations'){res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','public,max-age=86400');return res.end(JSON.stringify(stations))}
    if(path==='/favicon.ico')return res.writeHead(204).end()
    const file=path==='/'?'/index.html':path
    if(!/^\/[\w./-]+$/.test(file)||file.includes('..'))throw Error()
    res.setHeader('Content-Type',mime[file.split('.').pop()]||'text/plain')
    if(file==='/index.html'){
      const revision=process.env.REVISION||'local'
      const html=await readFile('public/index.html','utf8')
      return res.end(html.replace('__BUILD__',/^[\w.-]{1,64}$/.test(revision)?revision:'local'))
    }
    res.end(await readFile('public'+file))
  }catch{res.writeHead(404).end()}
})
const sockets=new WebSocketServer({server,path:'/',maxPayload:16384,verifyClient:({origin:from,req})=>{
  if(peers.size>=48)return false
  return origin?from===origin:!from||from==='http://'+req.headers.host||from==='https://'+req.headers.host
}})
const paint=graffiti(process.env.GRAFFITI_DB)
paint.prune(Date.now())
setInterval(()=>paint.prune(Date.now()),30000).unref()
// B923: phone photos. Uploads come over HTTP, as a photo is larger than a socket message may be;
// the socket's secret key names the player. Likes and the wall go over the socket.
const wall=photoWall(process.env.GRAFFITI_DB),snapKeys=new Map()
function showWall(){for(const [s,q] of peers)send(s,{photos:wall.view(Date.now(),q.name)})}
async function upload(req,res){
  const reply=(code,o)=>res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify(o))
  if(+req.headers['content-length']>photo.body)return reply(413,{error:'Photo too large'})
  const parts=[];let size=0
  for await(const c of req){size+=c.length;if(size>photo.body)return reply(413,{error:'Photo too large'});parts.push(c)}
  let o;try{o=JSON.parse(Buffer.concat(parts))}catch{return reply(400,{error:'Bad request'})}
  const p=typeof o?.key==='string'&&snapKeys.get(o.key)
  if(!p)return reply(403,{error:'Not connected'})
  const id=wall.share(p,o,Date.now())
  if(typeof id==='string')return reply(400,{error:id})
  showWall();reply(200,{id})
}
// B924: the phone's arithmetic contest and the Prangli house it wins. Only an offline test
// server with a throwaway database may move the contest's clock.
const contest=mathContest(process.env.GRAFFITI_DB),testClock=!!process.env.OFFLINE&&process.env.GRAFFITI_DB===':memory:'
const awayAfter=testClock&&+process.env.AWAY_MS||away.after // B1081
// B897: player-organised events; every change goes to everyone, a new one as an invitation.
const board=eventBoard(process.env.GRAFFITI_DB)
setInterval(()=>{const now=Date.now();if(board.prune(now))all({events:board.view(now)})},30000).unref()
// B926: self-built houses on the Rapla plots; every change goes to everyone, errors to the builder.
const builds=buildBoard(process.env.GRAFFITI_DB)
// B890: the sea boss runs on the server clock; everyone gets the same start, HP, shots and ending.
const sea=seaBoss()
setInterval(()=>{const now=Date.now();for(const o of sea.tick(now,[...peers.values()]))all({seaboss:o})},250).unref()
// B918: the weekly city election; each player gets the shared view plus their own membership and ballot.
// A test server may move the election clock (shift) and count the week early.
const elect=electionBoard(process.env.GRAFFITI_DB)
let shift=0
const electNow=()=>Date.now()+shift
const showElection=extra=>{const now=electNow();for(const [c,q] of peers)send(c,{election:{...elect.view(q,now),...extra}})}
setInterval(()=>{if(elect.tick(electNow()))showElection({fresh:true})},30000).unref()
const flats=apartments(process.env.APARTMENT_DB)
const texts=messageStore(process.env.GRAFFITI_DB) // B983
texts.prune(Date.now());setInterval(()=>texts.prune(Date.now()),3600000).unref()
const loot=pickupLedger() // B906
// B870: robberies. Cash lives in each tab, so the victim's client hands it over under the
// transfer id and is asked again while the answer is missing; the robber is paid once.
const robs=robberyLedger()
setInterval(()=>{for(const {on,ask} of robs.due(Date.now())){
  const c=[...peers].find(([,q])=>q.id===on)?.[0]
  if(c)send(c,{rob:{ask}});else robs.drop(ask.id)
}},500).unref()
function sendTags(s,p,now,force=false){
  if(p.room!=='city')return
  const tx=Math.round(p.x/300),tz=Math.round(p.z/300)
  if(!force&&s.tx===tx&&s.tz===tz)return
  s.tx=tx;s.tz=tz
  send(s,{tags:paint.list(tx,tz,now)})
}
let serial=0,epoch=0
const wealth=wealthBoard() // B902
const memorial=memorialBook() // B882
const peers=new Map(), rooms=new Map()
const send=(s,obj)=>{if(s.readyState===1 && s.bufferedAmount<100000)s.send(JSON.stringify(obj))}
function all(obj){for(const s of peers.keys())send(s,obj)}
function room(key){
  if(!rooms.has(key))rooms.set(key,{rev:0,values:{}})
  return rooms.get(key)
}
sockets.on('connection',s=>{
  const id=++serial
  const p={id,room:'city',x:0,y:0,z:0,a:0,look:0,name:''}
  // B1081: when the player last did something themselves; kept off the wire.
  Object.defineProperty(p,'active',{value:Date.now(),writable:true});let trail=p
  if(!peers.size)epoch=Date.now()
  peers.set(s,p)
  send(s,{id,slot:peers.size-1,epoch,time:Date.now(),rooms:Object.fromEntries(rooms)})
  send(s,{pickup:{state:loot.snapshot(Date.now())}})
  send(s,{memorial:memorial.view(Date.now())})
  const snapKey=randomBytes(18).toString('base64url');snapKeys.set(snapKey,p)
  send(s,{snapKey,photos:wall.view(Date.now())})
  send(s,{math:contest.view(Date.now())})
  send(s,{events:board.view(Date.now())})
  send(s,{builds:builds.view()})
  send(s,{seaboss:{view:sea.view(),next:sea.next()}})
  const thrown=[],chatAllow=chatLimiter()
  let attacked=0
  let nextPop=0,nextAir=0,hasRadio=false,nextDrop=0
  let nextVote=0,nextLike=0,nextMath=0,nextPlan=0,nextBuild=0,credits=100,updated=Date.now(),nextWealth=0,nextFallen=0,nextCandle=0,nextContact=0,nextSpray=0,nextRob=0,lastStrike=0,meter=0,nextText=0,owner=''
  s.on('error',()=>s.terminate())
  s.alive=true
  s.on('pong',()=>{s.alive=true})
  s.on('message',raw=>{
    const now=Date.now()
    credits=Math.min(100,credits+(now-updated)*.05)-1
    updated=now
    if(credits<0)return s.close(1008)
    let m
    try{m=JSON.parse(raw)}catch{return}
    if(!m || typeof m!=='object')return
    // B878: an attack ends the attacker's own protection.
    if(p.room==='city'&&attacks(m)){attacked=p.active=now;p.safe=p.away=undefined}
    // B916: clock sync for snapshot stamps.
    if(Number.isFinite(m.ping))send(s,{pong:m.ping,time:now})
    if(m.toggleChill===true&&p.room==='city'&&!p.changing)p.changing=now+5000
    if(m.pos){
      const {room:r,x,y,z,a,look,ride,carry,moving,name}=m.pos
      const venue=venues.get(r)
      if((!venue&&!['city',...plugins].includes(r))||![x,y,z,a,look].every(n=>Number.isFinite(n)&&Math.abs(n)<500000))return
      if(r==='prangli'&&!contest.holds(playerName(name),now))return // B924: only this week's holder
      p.venue=venue?{x:venue.x,z:venue.z}:undefined
      const active=activity(p.active,m.pos,trail,now);if(active>p.active||Math.hypot(x-trail.x,z-trail.z)>1)trail={x,z}
      p.active=active;p.away=r==='city'&&isAway(active,now,awayAfter)||undefined
      const profile=m.pos.profile
      p.profile=profile?appearance(profile):undefined
      Object.assign(p,{room:r,x,y,z,a,look:look&3,ride:typeof ride==='string'&&(Object.hasOwn(vehicles,ride)||skiing(ride))?ride:'',
        health:Number.isFinite(m.pos.health)?Math.max(0,Math.min(100,Math.round(m.pos.health))):100,
        color:ride&&validColor(m.pos.color)?m.pos.color:undefined,
        lean:ride==='Moto'&&Number.isFinite(m.pos.lean)?Math.max(-.69,Math.min(.69,m.pos.lean)):undefined,
        swimming:r==='city'&&!ride&&!!m.pos.swimming,
        bench:r==='city'&&!ride&&!moving&&m.pos.bench===true||undefined,
        wear:Number.isFinite(m.pos.wear)?Math.max(0,Math.min(3,m.pos.wear)):0, // B920: smooth wear
        // B872: flat tyres, one bit a wheel, only on a four-wheeled ride (not p.flat: that is the apartment).
        tyres:ride&&wheelSpots[ride]&&validTyres(m.pos.tyres)?m.pos.tyres:0,
        dirt:ride&&wheelSpots[ride]&&Number.isFinite(m.pos.dirt)?Math.round(Math.max(0,Math.min(1,m.pos.dirt))*100)/100:0, // B891: winter slush on the car
        weapon:r==='city'&&[1,2,3].includes(m.pos.weapon)?m.pos.weapon:0,aim:m.pos.aim===true,climb:m.pos.climb===true,
        cab:ride==='Car'&&m.pos.cab===true,
        patrol:(ride==='Car'||ride==='Van')&&m.pos.patrol===true,
        vest:r==='city'&&m.pos.vest===true||undefined, // B1014: body armour
        // Passengers read the driver's speed before boarding; a passenger names the driver and seat.
        speed:ride&&Number.isFinite(m.pos.speed)?Math.max(-40,Math.min(40,m.pos.speed)):undefined,
        seat:ride?undefined:seatOf(m.pos)||undefined,
        // B905: the hitchhiker the driver picked up, drawn in that seat for everyone.
        hitch:ride?hitchOf({ride,hitch:m.pos.hitch}):undefined,
        drone:p.chill?undefined:droneOf(m.pos),
        // B933: a helicopter pilot's rotor and tilt, only on foot in the city.
        heli:r==='city'&&!ride&&!seatOf(m.pos)?validHeli(m.pos.heli):undefined,
        boat:r==='city'&&!ride&&!seatOf(m.pos)?validBoat(m.pos.boat):undefined, // B889: the boat a sailor stands in
        bus:r==='city'&&!ride&&!seatOf(m.pos)?validBus(m.pos.bus):undefined, // B979: the timetabled vehicle a rider is in
        safe:p.away?now+away.shield:r==='city'?validCover(m.pos.safe,now,attacked):undefined,
        rep:validRep(m.pos.rep), // B915: the reputation score; clients draw its label
        pet:petOf(m.pos.pet,{room:r,ride,x,y,z},!!seatOf(m.pos)),
        // B916: when the sender took this snapshot, in synced server time, for interpolation.
        t:Number.isFinite(m.pos.t)&&Math.abs(now-m.pos.t)<30000?m.pos.t:undefined,
        jump:!ride&&Number.isFinite(m.pos.jump)&&Math.abs(now-m.pos.jump)<3000?m.pos.jump:undefined,
        landed:!ride&&Number.isFinite(m.pos.landed)&&Math.abs(now-m.pos.landed)<1000?m.pos.landed:undefined,
        fallAngle:Number.isFinite(m.pos.fallAngle)?m.pos.fallAngle:undefined,
        fall:Number.isFinite(m.pos.fall)&&Math.abs(now-m.pos.fall)<2000?m.pos.fall:0,
        // B940: dead until the ambulance respawns them (a few seconds), so every client keeps the body down.
        dead:r==='city'&&Number.isFinite(m.pos.dead)&&m.pos.dead>0&&Math.abs(now-m.pos.dead)<30000?m.pos.dead:undefined,
        // B848: when this player started eating, so the plate shows for everyone in the room.
        meal:!ride&&Number.isFinite(m.pos.meal)&&Math.abs(now-m.pos.meal)<4000?m.pos.meal:0,carry:!!carry,moving:!!moving,name:playerName(name),act:ride?undefined:validAct(m.pos.act,now)})
      if(r!=='city')s.tx=undefined
      else sendTags(s,p,now)
    }
    if(m.air==='take'&&!hasRadio&&pickupAllowed(p,now,nextAir)){
      hasRadio=true;send(s,{air:{ready:true}})
    }
    if(m.air==='call'&&hasRadio&&p.room==='city'&&!p.ride&&!p.seat&&!p.swimming&&!p.carry){
      hasRadio=false;nextAir=now+60000
      const flight={x:p.x,y:p.y,z:p.z,start:now,owner:p.id}
      all({air:{flight}})
      setTimeout(()=>{
        for(const [client,q] of peers)if(inReach(q,flight))send(client,{air:{heal:50}})
      },5000).unref()
    }
    // B906: the first claim on a pickup wins; the rest hear it is taken.
    if(m.pickup&&typeof m.pickup==='object'&&!p.venue){
      const {take,drop}=m.pickup
      credits-=1
      if(typeof take==='string'&&take.length<24){
        const got=loot.take(take,p,now)
        if(got.error)send(s,{pickup:{fail:take,error:got.error}})
        else all({pickup:{taken:take,by:id,until:got.until,item:got.item}})
      }
      if(drop&&now>=nextDrop){
        const item=loot.drop(drop,p,now)
        if(item){nextDrop=now+1000;all({pickup:{dropped:item}})}
      }
    }
    // B902: a wealth report (cash and account) for the leaderboard; the answer is the top ten.
    if(m.wealth&&typeof m.wealth==='object'&&p.name&&now>=nextWealth){
      nextWealth=now+1000
      wealth.report(p.name,m.wealth,now)
      send(s,{board:wealth.top(now,new Set([...peers.values()].map(q=>q.name)))})
    }
    // B882: a knocked-out city player is written in the book of the fallen; a candle needs the memorial.
    if(m.fallen===true&&p.room==='city'&&p.name&&now>=nextFallen){
      nextFallen=now+5000;memorial.fall(p.name,now);all({memorial:memorial.view(now)})
    }
    if(m.candle&&typeof m.candle==='object'&&p.room==='city'&&now>=nextCandle){
      nextCandle=now+1500
      const error=memorial.candle(p,m.candle,now)
      if(error)send(s,{memorial:{...memorial.view(now),error}})
      else all({memorial:memorial.view(now)})
    }
    // B924: deal a seed, score the answers here, and tell everyone when the board changes.
    // A submit is never dropped by the pace limit: the round is used up once, so a retry costs nothing (B982).
    if(m.math&&typeof m.math==='object'&&(now>=nextMath||m.math.submit)){
      nextMath=now+300
      if(m.math.start===true)send(s,{math:{round:contest.start(p,now),...contest.view(now)}})
      else if(m.math.submit&&typeof m.math.submit==='object'){
        const result=contest.submit(p,m.math.submit.answers,now)
        send(s,{math:{result,...contest.view(now)}})
        if(!result.error)all({math:contest.view(now)})
      }else if(testClock&&Number.isFinite(m.math.shift)){contest.shift(m.math.shift);all({math:contest.view(now)})}
    }
    // B897: create, RSVP or cancel an event; errors go back to the sender only.
    const g=m.gather
    if(g&&typeof g==='object'&&raw.length<2048&&now>=nextPlan){
      nextPlan=now+300
      let r
      if(g.create)r=board.create(p,g.create,now)
      else if('rsvp' in g)r=board.rsvp(p,g.rsvp,now)
      else if('cancel' in g)r=board.cancel(p,g.cancel,now)
      if(typeof r==='string')send(s,{events:{...board.view(now),error:r}})
      else if(r!==undefined||'cancel' in g){
        const v=board.view(now)
        if(g.create)for(const [c,q] of peers)send(c,{events:{...v,invite:q===p?undefined:r,made:q===p?r:undefined}})
        else all({events:v})
      }
    }
    // B890: a gun or ram hit on the sea boss, judged from this player's snapshot; tests may force the run.
    const sb=m.seaboss
    if(sb&&typeof sb==='object'&&p.room==='city'){
      if(sb.hit==='gun'||sb.hit==='ram'){const r=sea.hit(p,sb.hit,now);if(typeof r==='string'&&r!=='Too soon')send(s,{seaboss:{error:r}})}
      else if(testClock&&sb.test==='start')all({seaboss:sea.start(now)})
      else if(testClock&&sb.test==='timeout')sea.timeout(now)
      else if(testClock&&sb.test==='shoot'&&sea.state)for(const shot of sea.fire([...peers.values()],now,true))all({seaboss:{shot}})
      else if(testClock&&Number.isFinite(sb.test?.hit))sea.damage(p.name,Math.min(5000,sb.test.hit),now)
    }
    const el=m.election
    if(el&&typeof el==='object'){
      const t=electNow(),acting=typeof el.join==='string'||typeof el.vote==='string'||el.act===true
      let error=null,changed=true
      // A plain refresh is never throttled, so it cannot swallow an action.
      if(acting&&now<nextVote)error='Too fast'
      else if(typeof el.join==='string')error=elect.join(p,el.join,t)
      else if(typeof el.vote==='string')error=elect.vote(p,el.vote,t)
      else if(el.act===true)error=elect.campaign(p,t,now)
      else if(testClock&&Number.isFinite(el.test?.at)){shift=el.test.at-now;elect.tick(electNow())}
      else if(testClock&&el.test==='tally')elect.force(t)
      else changed=false
      if(acting)nextVote=now+200
      if(error||!changed)send(s,{election:{...elect.view(p,t),error:error||undefined}})
      else showElection({fresh:el.test==='tally'||undefined})
    }
    const b=m.build
    if(b&&typeof b==='object'&&now>=nextBuild){
      nextBuild=now+200
      const error=typeof b.claim==='string'?builds.claim(p,b.claim,now):b.step&&typeof b.step.plot==='string'&&Number.isInteger(b.step.stage)?builds.step(p,b.step.plot,b.step.stage,now):'Bad request'
      if(error)send(s,{builds:{...builds.view(),error}})
      else all({builds:builds.view()})
    }
    // B923: one like per player per photo; the server counts them.
    if(Number.isSafeInteger(m.like)&&now>=nextLike){
      nextLike=now+250
      const error=wall.like(p,m.like)
      if(error)send(s,{photos:{...wall.view(now,p.name),error}})
      else showWall()
    }
    if(m.pop===true&&p.room==='city'&&!p.chill&&!p.ride&&!p.seat&&!p.carry&&now>=nextPop){
      nextPop=now+recharge;p.changing=0
      const at=popPoint(p)
      all({pop:{at,from:{x:p.x,z:p.z},start:now}})
      setTimeout(()=>{
        for(const [client,q] of peers)if(q!==p&&caught(q,at))send(client,{tumble:true})
      },500).unref()
    }
    if(m.rob&&typeof m.rob==='object'){
      const o=m.rob
      if(Number.isSafeInteger(o.on)&&now>=nextRob){
        nextRob=now+500
        const [c,q]=[...peers].find(([,q])=>q.id===o.on)||[]
        const r=robs.start(p,q,now)
        if(r.error)send(s,{rob:{error:r.error,on:o.on,left:r.left}})
        else{p.changing=q.changing=0;send(c,{rob:{ask:r.ask}})}
      }
      // The victim's answer: n euros left its pocket. Settled once, then everyone sees it.
      if(typeof o.id==='string'&&o.id.length<40){
        const done=robs.answer(p.id,o.id,o.n)
        if(done)all({rob:{done:{...done,at:now,x:p.x,y:p.y,z:p.z}}})
      }
    }
    if(p.venue)return // Visits share movement only.
    if(m.spray&&m.pos){
      if(now<nextSpray)return send(s,{sprayResult:'Spray recharging'})
      nextSpray=now+1000
      const error=paint.spray(p,m.spray,now)
      if(error)return send(s,{sprayResult:error})
      nextSpray=now+10000
      for(const [client,q] of peers)if(Math.hypot(q.x-p.x,q.z-p.z)<860)sendTags(client,q,now,true)
      send(s,{sprayResult:'Graffiti · 7 game days'})
    }
    // Derive direction and force from the same position snapshot used for
    // movement. A report cannot select a distant player or override the impulse.
    if(m.contact&&m.pos&&p.room==='city'&&p.ride&&!p.chill&&now>=nextContact){
      const {id}=m.contact
      const npc=typeof id==='string'&&/^-?\d+,-?\d+,\d{1,2}$/.test(id)
      const target=npc?m.contact:[...peers.values()].find(q=>q.id===id&&q.room==='city'&&!q.chill&&!q.away&&!q.ride&&!q.seat&&!q.heli&&now-(q.fall||0)>=1650)
      if(target&&[target.x,target.y,target.z].every(Number.isFinite)){
        const hit=contact({...p,speed:m.pos.speed},target,.4)
        if(hit){
          nextContact=now+350
          all({contact:{id,...hit,at:now,x:target.x,z:target.z}})
        }
      }
    }
    // B794: a punch or kick is judged here from the same snapshot as the
    // movement, with a cooldown per move, so a client cannot hit from afar or spam.
    if(m.strike&&m.pos&&Object.hasOwn(moves,m.strike.k)){
      const {id,k}=m.strike,spin=k===special.kind
      if(p.chill)return
      // B869: Nokauthaak, only right after this player's own parry and at the parried fighter.
      // One throw uses the chance; a knockout is kept on the target for every snapshot.
      if(k===knock.kind){
        const target=[...peers.values()].find(q=>q.id===id&&q!==p)
        const ruling=judgeKnockout(p,target,now,lastStrike,p.counter)
        if(ruling==='unready')return send(s,{knock:{error:'unready'}})
        if(ruling==='cooldown'||ruling==='invalid')return
        lastStrike=now;p.counter=null;p.changing=0
        if(ruling==='ko')target.ko=now
        if(ruling==='ko'||ruling==='blocked')target.struck={by:p.id,at:now}
        if(['ko','blocked','shielded','dodged'].includes(ruling))
          all({strike:{by:p.id,id,k,at:now,x:p.x,y:p.y,z:p.z,a:p.a,ko:ruling==='ko'||undefined,shield:ruling==='shielded'||undefined,
            blocked:ruling==='blocked'||undefined,dodged:ruling==='dodged'||undefined}})
        return
      }
      // B881: the special needs a full meter, kept here per socket; the sender hears its meter.
      if(spin&&meter<special.need)return send(s,{special:{meter,error:'empty'}})
      const spend=ruling=>{const was=meter;meter=charge(meter,k,ruling);if(meter!==was)send(s,{special:{meter}})}
      if(typeof id==='string'){
        if(!/^-?\d+,-?\d+,\d{1,2}$/.test(id)||![m.strike.x,m.strike.y,m.strike.z].every(Number.isFinite))return
        if(p.room!=='city'||p.ride||now-lastStrike<moves[k].cooldown*.85||!reach(p,m.strike,k,lagSlack))return
        lastStrike=now;spend('hit')
        return all({contact:{id,angle:p.a,strength:moves[k].strength,at:now,x:m.strike.x,z:m.strike.z}})
      }
      const target=[...peers.values()].find(q=>q.id===id&&q!==p)
      // B907: a parried fighter reels and cannot strike for a moment.
      if(target?.chill&&!spin||now<(p.reel||0))return
      p.changing=0
      if(target&&!target.chill)target.changing=0
      let ruling=spin?judgeSpecial(p,target,now,lastStrike,meter):judge(p,target,k,now,lastStrike)
      if(ruling==='hit'&&target.away)ruling='shielded' // B1081
      if(ruling==='cooldown'||!spin&&ruling==='invalid')return
      // A special thrown at nobody (an officer, the air) is still used up.
      if(ruling!=='invalid')lastStrike=now
      spend(ruling)
      // B881: a calm or protected target sees the special whiff, and so does everyone else.
      if(ruling==='hit'||ruling==='shielded'){
        if(ruling==='hit')target.struck={by:p.id,at:now}
        all({strike:{by:p.id,id,k,at:now,x:p.x,y:p.y,z:p.z,a:p.a,shield:ruling==='shielded'||undefined}})
      }
    }
    if(m.change && typeof m.change==='object'){
      const state=room(p.room)
      credits-=2
      if(!Number.isSafeInteger(m.seq))return
      const values={...state.values,...m.change}
      if(state.rev===m.rev && validState(p.room,values)){
        state.values=values
        state.rev++
        all({key:p.room,state,by:id,seq:m.seq})
      }else send(s,{key:p.room,state,retry:m.seq})
    }
    // B983: the phone's identity and stored conversations (server/messages.mjs). The hello's token
    // proves the identity; p.pid is its public id, which others use to message it. Text is never logged.
    if(m.phone&&typeof m.phone==='object'){
      const o=m.phone
      credits-=2
      if(o.hello&&!p.pid){
        const me=texts.identify(o.hello.token,o.hello.name,now)
        if(me){p.pid=me.id;send(s,{phone:{me,threads:texts.history(me.id,now)}})}
      }else if(p.pid&&Number.isSafeInteger(o.del))texts.remove(p.pid,o.del)
      else if(p.pid&&typeof o.read==='string')texts.read(p.pid,o.read)
      return
    }
    // A phone message goes to one identity, online or a past contact. At most two a second.
    if(m.dm&&typeof m.dm==='object'){
      const to=m.dm.to,text=messageText(m.dm.text)
      if(!text||!p.pid||typeof to!=='string'||to===p.pid||now<nextText)return
      nextText=now+500;credits-=2
      const online=[...peers].filter(([,q])=>q.pid===to).map(([c])=>c)
      const sent=texts.send(p.pid,to,text,now,online.length>0)
      if(!sent)return send(s,{dmFail:to})
      for(const [c,q] of peers)if(q.pid===p.pid)send(c,{dm:sent.mine}) // every device of the sender
      for(const c of online)send(c,{dm:sent.theirs})
      return
    }
    // B1051: the chat box, to everyone in the same place (server/chat.mjs).
    if(m.chat!==undefined){
      const c=chatMessage(p,m.chat,now,chatAllow),place=chatPlace(p)
      if(c?.error)send(s,{chat:c})
      else if(c)for(const [client,q] of peers)if(chatPlace(q)===place)send(client,{chat:c})
      return
    }
    // Own flats: open with the browser's secret key, then buy once and save layouts.
    if(m.apartment&&typeof m.apartment==='object'){
      const {open,buy,save}=m.apartment
      credits-=3
      if(open!==undefined&&!validKey(open))return send(s,{apartment:{op:'error',error:'No key'}})
      if(open){owner=hashKey(open);p.flat=flatId(owner)}
      if(!owner)return send(s,{apartment:{op:'error',error:'No key'}})
      if(!buy&&!save)return send(s,{apartment:{op:'open',flat:p.flat,layout:flats.get(owner)}})
      const op=buy?'buy':'save'
      if(p.room!=='home')return send(s,{apartment:{op,error:'Enter your flat first'}})
      const {layout,error}=buy?flats.buy(owner,now):flats.save(owner,save,now)
      send(s,{apartment:{op,flat:p.flat,error,layout:buy?layout:undefined}})
      return
    }
    if(p.room==='city'&&m.event&&(m.event.trace||m.event.hit||m.event.grenade||m.event.bomb||m.event.droneHit||m.event.boom||m.event.tyre)){
      const victim=m.event.hit??m.event.droneHit?.id??m.event.tyre?.to
      const target=victim!==undefined&&victim!==null&&[...peers.values()].find(q=>q.id===victim&&q.room==='city')
      if(p.chill||target?.chill)return
      if(p.changing)p.changing=0
      if(target?.changing)target.changing=0
    }
    if(m.event?.parry!==undefined){
      const attacker=[...peers.values()].find(q=>q.id===m.event.parry?.to&&q!==p)
      if(!attacker||!validParry(m.event.parry,p.struck,now))return
      p.struck=null;attacker.reel=now+parry.stagger
      p.counter={on:attacker.id,until:now+knock.window} // B869: the Nokauthaak chance
    }
    if(m.event && raw.length<2048 && bounded(m.event) && typeof m.event==="object" && validShots(m.event) && allowGrenade(thrown,m.event,p,now))all({event:m.event,by:id,key:p.room})
  })
  s.on('close',()=>{peers.delete(s);contest.forget(id);snapKeys.delete(snapKey);if(!peers.size)rooms.clear()})
})
setInterval(()=>{
  for(const s of peers.keys()){
    if(!s.alive)s.terminate()
    else{s.alive=false;s.ping()}
  }
},30000).unref()
setInterval(()=>{
  const time=Date.now()
  for(const p of peers.values())if(p.changing&&time>=p.changing){
    p.chill=!p.chill;p.changing=0
  }
  // A frozen tab sends little or nothing, so being away does not wait for its next message.
  for(const p of peers.values())if(p.room==='city'&&isAway(p.active,time,awayAfter)){p.away=true;p.safe=time+away.shield}
  if(peers.size)all({players:[...peers.values()],time})
},66).unref()
server.listen(Number(process.env.PORT||8080),process.env.HOST||'0.0.0.0',()=>console.log('Suur Tõuksivargus • http://localhost:'+server.address().port))
