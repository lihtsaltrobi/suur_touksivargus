// B1508: NOEP plays Lilleküla stadium every city evening. Where the stadium is, when the show is on, what the band
// plays, how loud it is where you stand and what a ticket costs; without Three.js or the DOM, so the tests, the
// start-place picker and the concert list (concert-calendar.js) can ask too.
//
// The place: A. Le Coq Arena (OSM way 230751799, leisure=stadium, Jalgpalli 21; the grandstand is the multipolygon
// relation 401610: outer way 26889418 and the pitch, way 49512764, as its hole; © OpenStreetMap contributors,
// ODbL 1.0, retrieved 2026-12-18). The game shows it as „Lilleküla staadion“. Its frame has the origin in the middle of
// the pitch, local +z down the pitch to the south end where the stage stands, local +x to the east stand, where the
// gate opens onto the P3 car park and the footway beside it.
// The band name NOEP is shown; the songs, their words and tunes are made up for the game (no recordings, no real
// lyrics), synthesised on the stage bus like the other concerts (stage-audio.js). The four on stage are built from
// the game's own character pieces and look like nobody in particular.
import {frame} from './venues.js'
import {within} from './roadway.js'
import {cityMinutes,cityEpoch,dayMs} from './clock.js'

export const stadium=frame(-105.8,1910.3,.2655)
export const name='Lilleküla staadion',band='NOEP'
// The grandstand's outer wall and the pitch, world metres (projection.js) from the OSM ways above.
export const outer=[[-87.3,1827.3],[-120.3,1836.3],[-129.5,1838.9],[-162.7,1848],[-176.2,1871.4],[-161.3,1927],[-145.6,1985.7],
  [-121.5,1999.8],[-108.8,2006.5],[-99.9,2009.6],[-93.2,2010.4],[-84.7,2010.2],[-76.8,2008.6],[-69.3,2005],[-60.4,1998.6],
  [-54.1,1991.7],[-46.9,1979],[-33.6,1956.3],[-49.1,1896.6],[-63.7,1841],[-87.3,1827.3]]
export const pitch=[[-80.8,1849.3],[-91.4,1842.5],[-152.7,1859.9],[-157.8,1872],[-130.8,1971.2],[-121.3,1977.3],[-58.7,1960.2],
  [-52.9,1950],[-80.8,1849.3]]
export const middle={x:stadium.x,z:stadium.z}
export const inside=(x,z)=>within(outer,x,z)
export const onPitch=(x,z)=>within(pitch,x,z)
// A generic house whose middle falls inside the grandstand's outer wall gives way to the drawn stands (city.js).
export function replaced(line){
  const xs=line.map(p=>p[0]),zs=line.map(p=>p[1]),x=(Math.min(...xs)+Math.max(...xs))/2,z=(Math.min(...zs)+Math.max(...zs))/2
  return Math.abs(x-middle.x)<120&&Math.abs(z-middle.z)<120&&inside(x,z)
}
// Distance from (x,z) to the outer wall.
export function edge(x,z){
  let best=Infinity
  for(let i=1;i<outer.length;i++){
    const [a,b]=outer[i-1],dx=outer[i][0]-a,dz=outer[i][1]-b,f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
    best=Math.min(best,Math.hypot(x-a-dx*f,z-b-dz*f))
  }
  return best
}

// ---- What stands where, in the stadium's own frame (metres; u across, v along the pitch).
// The four stands: u0..u1 from the pitch side to the back wall (a negative step means the stand rises towards -u),
// v0..v1 along it, the rake from front to back height, under a roof at roof metres where there is one. A stand
// across an end of the pitch (across) has u0..u1 along v and v0..v1 along u.
export const stands=[
  {id:'west',u0:-41,u1:-58,v0:-56,v1:62,front:1.2,back:15,roof:21,seats:0x1f4f8f},
  {id:'east',u0:41,u1:58.5,v0:-56,v1:62,front:1.2,back:15,roof:21,seats:0x1f4f8f},
  {id:'north',u0:-62,u1:-75,v0:-40,v1:40,front:1.2,back:11,roof:0,seats:0x2d6a3e,across:true},
  {id:'south',u0:63,u1:91.5,v0:-28,v1:28,front:1.2,back:14,roof:0,seats:0x2d6a3e,across:true},
]
// The gate: a tunnel through the east stand in the middle, its outer mouth facing the car park.
export const gate={u:58.5,v:0,wide:6,high:3.6}
export const gateOut=stadium.world(gate.u+3,gate.v),gateIn=stadium.world(41,gate.v)
// Low fences in the four corners between the stands (along the outer wall at the round south end), to hop over (climb-rules.js mantles up to 1.8 m).
export const fenceHigh=1.6
export const fences=[[[40,-75],[58.5,-56]],[[-40,-75],[-58,-56]],[[58.5,62],[38.8,81.7]],[[38.8,81.7],[28.5,92.1]],[[-58,62],[-38.6,82.2]],[[-38.6,82.2],[-28.1,92]]]
// The stage at the south end of the pitch, its front to the north: deck, LED wall, towers and the light truss.
export const deck={u0:-17,u1:17,v0:45,v1:59,high:2.2}
export const screen={w:22,h:9,y:7,v:58.7}
export const truss={v:45,y:17.5,top:18.5}
// The crowd stands on the pitch between the north goal and the stage.
export const crowdArea={u0:-36,u1:36,v0:-50,v1:41}
// A point on a stand: r from the front (0) to the back (1), s along it (0..1); u, v and the rake's height y.
export function standPoint(st,r,s){
  const a=st.u0+(st.u1-st.u0)*r,b=st.v0+(st.v1-st.v0)*s,y=st.front+(st.back-st.front)*r
  return st.across?{u:b,v:a,y}:{u:a,v:b,y}
}
// The rake's height over the ground at stadium point (u,v) on stand st, or null off it.
export function rakeAt(st,u,v){
  const [a,b]=st.across?[v,u]:[u,v],r=(a-st.u0)/(st.u1-st.u0)
  if(r<0||r>1||b<Math.min(st.v0,st.v1)||b>Math.max(st.v0,st.v1))return null
  return st.front+(st.back-st.front)*r
}
// A small random series, the same on every client (mulberry32).
export function series(seed){
  let a=seed>>>0
  return ()=>{a=a+0x6d2b79f5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}
}
// The crowd: n on the pitch, thickest at the stage, and seats people on the west, east and north stands (none in
// the gate's tunnel, none behind the stage). Each {u,v,y (over the ground; the rake for a seat),stand,seed}.
export function crowd(n=900,seats=620){
  const rnd=series(1508),out=[],{u0,u1,v0,v1}=crowdArea
  for(let i=0;i<n;i++)out.push({u:u0+(u1-u0)*rnd(),v:v1-(v1-v0)*rnd()**1.6,y:0,stand:'',seed:i})
  const open=stands.filter(s=>s.id!=='south'),len=s=>Math.abs(s.v1-s.v0),total=open.reduce((a,s)=>a+len(s),0)
  for(const st of open)for(let k=Math.round(seats*len(st)/total);k>0;){
    const q=standPoint(st,.06+.88*rnd(),rnd())
    if(st.id==='east'&&Math.abs(q.v-gate.v)<gate.wide/2+1&&q.y<gate.high+1)continue
    out.push({...q,stand:st.id,seed:out.length});k--
  }
  return out
}

// ---- When: doors at 19:00 by the city clock, NOEP 20:00–24:00, every city evening (a city day is 45 real minutes,
// so the show comes round every 45 minutes and lasts 7½ minutes; the dusk and the night are in it).
export const doorsAt=19*60,startsAt=20*60,endsAt=24*60
const msPerMinute=dayMs/1440
export const showSeconds=(endsAt-startsAt)*msPerMinute/1000
// The evening around server time ms (milliseconds): {phase:'doors'|'live', start (server seconds of 20:00), into (s),
// left (s)}, or null outside 19–24. forced: a test start in seconds, live from then for one show.
export function evening(ms,epoch=cityEpoch,forced=null){
  const now=ms/1000
  if(forced!=null&&now>=forced-(startsAt-doorsAt)*msPerMinute/1000&&now<forced+showSeconds)return at(now,forced)
  const m=cityMinutes(ms,epoch)
  if(m<doorsAt)return null
  return at(now,(ms-(m-startsAt)*msPerMinute)/1000)
}
function at(now,start){
  const into=now-start
  return {phase:into>=0?'live':'doors',start,into,left:start+showSeconds-now}
}
// The pure rule others ask (b1509's start places, the concert list): is NOEP on stage at server time ms?
export const concertOn=(ms,epoch=cityEpoch)=>evening(ms,epoch)?.phase==='live'
// Server milliseconds of the next 20:00 after ms (or the start of the show on now).
export function nextShow(ms,epoch=cityEpoch){
  const m=cityMinutes(ms,epoch),ahead=((startsAt-m)%1440+1440)%1440
  const e=evening(ms,epoch)
  return e?.phase==='live'?e.start*1000:ms+ahead*msPerMinute
}

// ---- What: three made-up songs of 150 s each, a pop-rock band of four (voice, guitar, bass, drums).
// shift moves the tunes below (written in E major) to the song's key.
const verse=[[[0,64,2],[2,64,2],[4,66,2],[6,68,4],[12,66,4]],[[0,66,2],[2,66,2],[4,68,2],[6,71,6],[12,68,4]],
  [[0,68,4],[4,66,2],[6,64,2],[8,61,8]],[[0,64,4],[4,66,4],[8,64,8]]]
const chorus=[[[0,71,4],[4,71,2],[6,73,2],[8,71,4],[12,68,4]],[[0,71,2],[2,73,2],[4,75,4],[8,73,4],[12,71,4]],
  [[0,73,4],[4,71,4],[8,68,4],[12,66,4]],[[0,68,6],[6,66,2],[8,64,8]]]
// I–V–vi–IV from E: E, B, C#m, A (root midi in the bass octave, the triad).
const prog=[[40,[0,4,7]],[47,[0,4,7]],[49,[0,3,7]],[45,[0,4,7]]]
export const songs=[
  {title:'Lilleküla öö',bpm:128,shift:0,color:'#ff4fa0',light:0xff4fa0,
    verse:['Tuled süttivad staadionil','Kõik on tulnud kokku siia','Tõuks on pargitud aia taha','Täna laulame koos'],
    chorus:['Lilleküla öö, Lilleküla öö','Käed üles, kõik koos','Me ei lähe veel koju','Laula kaasa, Tallinn']},
  {title:'Tõuksiga koju',bpm:118,shift:-2,color:'#3fd0ff',light:0x3fd0ff,
    verse:['Viimane buss läks ammu ära','Taskus on vaid üks euro','Aga tõuks on nurga peal','Ja tee viib koju'],
    chorus:['Tõuksiga koju, tõuksiga koju','Tuul juustes, linn mu ees','Punane tuli ei peata','Tõuksiga koju täna öösel']},
  {title:'Suvi ei lõpe',bpm:136,shift:3,color:'#ffd23f',light:0xffd23f,
    verse:['Päike loojub Kopli taha','Meri on soe ja vaikne','Sõbrad kõik on siin','Ma ei taha, et see lõpeks'],
    chorus:['Suvi ei lõpe, suvi ei lõpe','Kui me laulame koos','Telefonid tulesse','Suvi ei lõpe kunagi']},
]
export const songSeconds=showSeconds/songs.length
export const barOf=song=>4*60/song.bpm
export const stepOf=song=>barOf(song)/16
// The song at into seconds of the show: which, from when (server seconds), how far into it.
export function songAt(e){
  if(!e||e.phase!=='live')return null
  const i=Math.min(songs.length-1,Math.floor(e.into/songSeconds)),from=e.start+i*songSeconds,into=e.into-i*songSeconds
  return {i,song:songs[i],from,into,bar:Math.floor(into/barOf(songs[i]))}
}
const barsOf=song=>Math.floor(songSeconds/barOf(song))
// Four bars of intro, then verse and chorus of eight bars in turn; the last four bars an outro without the voice.
export function section(song,bar){
  const bars=barsOf(song)
  if(bar<4)return {name:'intro',i:bar%4,voice:false}
  if(bar>=bars-4)return {name:bar>=bars-1?'end':'outro',i:bar%4,voice:false}
  const b=bar-4,name=Math.floor(b/8)%2?'chorus':'verse'
  return {name,i:b%4,voice:true,line:song[name][Math.floor(b%8/2)]}
}
// The sixteenths of step n of a song, as stage-audio.js voices.
export function beat(song,step){
  if(step<0)return []
  const k=step%16,bar=Math.floor(step/16),s=section(song,bar),[root0,triad]=prog[s.i],root=root0+song.shift,out=[]
  if(s.name==='end')return k===0?[{v:'kick',g:.8},{v:'snare',g:.5},{v:'pluck',n:[root+12,root+19,root+24],d:16,g:.1,strum:.02}]:[]
  const big=s.name==='chorus'
  if(big?k%4===0:k===0||k===8||k===10&&bar%2)out.push({v:'kick',g:.85})
  if(s.name!=='intro'&&(k===4||k===12)||s.name==='intro'&&bar===3&&k%2===0)out.push({v:'snare',g:s.name==='intro'?.2+.03*k:.5})
  if(k%2===0)out.push({v:'hat',g:big?(k%4?.06:.09):.045})
  if(s.name!=='intro'&&k%2===0)out.push({v:'bass',n:root,d:2,g:.3})
  // Power chords: chugged eighths in the chorus, a few hits in the verse.
  const power=[root+12,root+19,root+24]
  if(big?k%2===0:k===0||k===6||k===8||k===14)out.push({v:'pluck',n:power,d:big?2:4,g:big?.06:.075,strum:.008})
  if(k===0&&s.name!=='chorus')out.push({v:'pad',n:triad.map(t=>root+24+t),d:16,g:.05})
  if(s.voice)for(const [at,n,d] of (big?chorus:verse)[s.i])if(at===k)out.push({v:'voice',n:n+song.shift,d,g:.17})
  return out
}
// Beats since the song began (for the lights and the crowd) and the words on the screen.
export const beats=s=>s?Math.max(0,s.into)*s.song.bpm/60:0
export const lineOf=s=>s?section(s.song,s.bar).line||'':''

// ---- How loud: inside the stands it is loud everywhere and loudest at the stage; outside it fades over hear metres
// from the outer wall. 0..1, before the music volume (H) and the master mute (V).
export const hear=260,stageMiddle=stadium.world(0,52)
export function level(x,z){
  if(inside(x,z))return Math.max(.65,Math.min(1,1-.35*Math.hypot(x-stageMiddle.x,z-stageMiddle.z)/150))
  const d=edge(x,z)
  return d>=hear?0:.4*(1-d/hear)**1.5
}

// ---- The ticket: €25 at the gate, for one evening (its key is the show's start).
export const price=25
export function buy(money,key,have){
  if(have===key)return {ok:false,money,text:'Sul on täna õhtuks pilet juba olemas · mine väravast sisse'}
  if(!(money>=price))return {ok:false,money,text:'Piletiks ei jätku raha · €'+price}
  return {ok:true,money:money-price,key,text:'🎫 Pilet: '+band+' · '+name+' · €'+price+' · värav on lahti'}
}
// Whether the gate lets you through: doors or show on, and a ticket for this evening.
export const through=(e,ticket)=>!!e&&ticket===e.start

// ---- The words for the screens, the map and the list. now: server seconds; clock(s) gives hh:mm.
export function status(e,ms,clock){
  if(!e)return band+' · iga linnaõhtu 20–24 · järgmine '+clock(nextShow(ms)/1000)
  if(e.phase==='doors')return band+' · väravad lahti · algab '+Math.max(1,Math.ceil(-e.into/60))+' min pärast'
  return band+' · laval praegu · '+Math.max(1,Math.ceil(e.left/60))+' min veel'
}
