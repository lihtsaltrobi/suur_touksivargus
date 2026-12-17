import {cityEpoch} from './public/clock.js'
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
import {apartments} from './server/apartment.mjs'
import {photoWall} from './server/photos.mjs'
import {photo} from './public/photo-rules.js'
import {randomBytes} from 'node:crypto'
import {mathContest} from './server/math.mjs'
import {eventBoard} from './server/events.mjs'
import {buildBoard} from './server/build.mjs'
import {seaBoss} from './server/seaboss.mjs'
import {electionBoard} from './server/election.mjs'

process.chdir(fileURLToPath(new URL('.',import.meta.url)))
// B1363: a stray throw in a timer or callback is logged and the game keeps serving; only a server that
// is not listening (or a storm of errors) exits, so the supervisor restarts it.
let crashes=[]
const survive=kind=>e=>{
  const now=Date.now();crashes=[...crashes.filter(t=>now-t<60000),now]
  const [line,...stack]=String(e?.stack||e).split('\n')
  console.error(kind+':',line,stack.find(l=>l.includes('file:'))?.trim()||'')
  let up=false;try{up=server.listening}catch{} // a throw before the server exists is a startup failure
  if(!up||crashes.length>20)process.exit(1)
}
process.on('uncaughtException',survive('uncaughtException'))
process.on('unhandledRejection',survive('unhandledRejection'))
const plugins=await pluginIds('public/plugins')
// Real police stations from OpenStreetMap (amenity=police), as world coordinates and a name.
const stations=JSON.parse(await readFile('server/police.json','utf8')).map(([lon,lat,name])=>[...project([lon,lat]),name])
const mime={html:'text/html',css:'text/css',js:'text/javascript',json:'application/json',ttf:'font/ttf',svg:'image/svg+xml'}
import {pickupLedger,wealthBoard,memorialBook} from './server/state.mjs'
import {messageStore} from './server/messages.mjs'
import {chatLimiter} from './server/chat.mjs'
import {robberyLedger} from './public/rob-rules.js'
import {attacks} from './public/cover-rules.js'
import {away,isAway} from './public/away-rules.js'
import {presence} from './server/msg/position.mjs'
import {world} from './server/msg/world.mjs'
import {contests} from './server/msg/contests.mjs'
import {hits} from './server/msg/hits.mjs'
import {social} from './server/msg/social.mjs'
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
let serial=0
const wealth=wealthBoard() // B902
const memorial=memorialBook() // B882
const peers=new Map(), rooms=new Map()
const send=(s,obj)=>{if(s.readyState===1 && s.bufferedAmount<100000)s.send(JSON.stringify(obj))}
function all(obj){for(const s of peers.keys())send(s,obj)}
function room(key){
  if(!rooms.has(key))rooms.set(key,{rev:0,values:{}})
  return rooms.get(key)
}
// B989: the field handlers by domain (server/msg). One packet's fields run in this fixed order,
// whatever order they arrive in; a handler returning true ends the packet, and '|' ends it for a visit.
const w={peers,send,all,room,sendTags,venues,plugins,contest,awayAfter,testClock,loot,paint,wealth,memorial,board,sea,elect,electNow,
  setShift:v=>{shift=v},showElection,builds,wall,showWall,robs,texts,flats}
const fields={...presence,...world,...contests,...hits,...social}
const fieldOrder=['ping','toggleChill','pos','air','pickup','wealth','fallen','candle','math','gather','seaboss','election','build','like','pop','rob','|',
  'spray','contact','strike','change','phone','dm','chat','apartment','event']
sockets.on('connection',s=>{
  const id=++serial
  const p={id,room:'city',x:0,y:0,z:0,a:0,look:0,name:''}
  // B1081: when the player last did something themselves; kept off the wire.
  Object.defineProperty(p,'active',{value:Date.now(),writable:true})
  peers.set(s,p)
  send(s,{id,slot:peers.size-1,epoch:cityEpoch,time:Date.now(),rooms:Object.fromEntries(rooms)})
  send(s,{pickup:{state:loot.snapshot(Date.now())}})
  send(s,{memorial:memorial.view(Date.now())})
  const snapKey=randomBytes(18).toString('base64url');snapKeys.set(snapKey,p)
  send(s,{snapKey,photos:wall.view(Date.now())})
  send(s,{math:contest.view(Date.now())})
  send(s,{events:board.view(Date.now())})
  send(s,{builds:builds.view()})
  send(s,{seaboss:{view:sea.view(),next:sea.next()}})
  // B989: this connection's own pace limits and state; the field handlers in server/msg read and change it.
  const c={thrown:[],chatAllow:chatLimiter(),attacked:0,trail:p,nextPop:0,nextAir:0,hasRadio:false,nextDrop:0,
    nextVote:0,nextLike:0,nextMath:0,nextPlan:0,nextBuild:0,credits:100,updated:Date.now(),nextWealth:0,nextFallen:0,nextCandle:0,nextContact:0,nextSpray:0,nextRob:0,lastStrike:0,meter:0,nextText:0,owner:'',faults:0}
  s.on('error',()=>s.terminate())
  s.alive=true
  s.on('pong',()=>{s.alive=true})
  s.on('message',raw=>{
    const now=Date.now()
    c.credits=Math.min(100,c.credits+(now-c.updated)*.05)-1
    c.updated=now
    if(c.credits<0)return s.close(1008)
    let m
    try{m=JSON.parse(raw)}catch{return}
    if(!m || typeof m!=='object')return
    // B878: an attack ends the attacker's own protection.
    if(p.room==='city'&&attacks(m)){c.attacked=p.active=now;p.safe=p.away=undefined}
    const k={s,p,id,now,raw,c,w}
    for(const f of fieldOrder){
      if(f==='|'){if(p.venue)return;continue} // Visits share movement only.
      // B1363: a throw ends this packet only; one that keeps throwing loses its connection.
      try{if(m[f]!==undefined&&fields[f](m,k))return}
      catch(e){
        const [line,...stack]=String(e?.stack||e).split('\n')
        console.error('ws field',f,'threw:',line,stack.find(l=>l.includes('file:'))?.trim()||'')
        if(++c.faults>=3)s.close(1011)
        return
      }
    }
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
