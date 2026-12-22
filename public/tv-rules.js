// B1514: a made-up TV crew in front of the health insurance fund (Tervisekassa) at Lastekodu 48, Tallinn, asking
// people about its sparkling-water taps ("mulliveekraanid", the running joke). The reporter, the show and the
// channel are invented: no real journalist, programme or broadcaster. Pure rules for tv.js, server/tv.mjs and the
// tests: where the crew stands, when the reporter notices you, the shot of the camera, the interview and the
// server's check before Tõuksi Tõde may write about it.
import {headingOf} from './facing.js'

export const show={name:'Mullijaht',channel:'Kanal Kraan',air:'täna kell 21'}
export const crew={
  reporter:{name:'Mirjam Mullikas',title:'reporter'},
  camera:{name:'Kaido Kaader',title:'operaator'},
  boom:{name:'Heli-Hendrik',title:'helimees'}
}
export const place={name:'Tervisekassa',address:'Lastekodu 48, Tallinn'}

// The office's front wall on Lastekodu, from the game's bundled map tile 8,4 (the 19 m house with the address
// label "Lastekodu 48", commercial): from 59.42655 N 24.77611 E to 59.42701 N 24.77521 E. Its entrance is taken in
// the middle of that wall; between it and the street lie a forecourt, a footpath (about 6.8 m out) and a service road.
const wall=[[2388.5,1301.1],[2336.8,1250.5]]
const [[ax,az],[bx,bz]]=wall,wl=Math.hypot(bx-ax,bz-az)
export const along={x:(bx-ax)/wl,z:(bz-az)/wl}
// Out of the wall, towards Lastekodu (the house lies on the other side).
export const out={x:-along.z,z:along.x}
export const door={x:(ax+bx)/2,z:(az+bz)/2}
const at=(o,a)=>({x:door.x+out.x*o+along.x*a,z:door.z+out.z*o+along.z*a})
// The reporter waits on the forecourt with her back to the door, the camera films her from the far edge of the
// footpath, the boom operator stands to one side; so people on the footpath walk right through the shot.
export const spots={reporter:at(3.4,-.6),camera:at(8.4,.4),boom:at(4.7,1.9)}
// People coming out of the office now and then (the town's walkers seldom pass this door): out of the door to
// the footpath, then along it one way or the other until out of sight. seed picks the side and the start.
export const visitors={most:2,every:9000,spread:9000,speed:1.35,footpath:6.8,away:45}
export function visitorRoute(seed){
  const dir=seed%2?1:-1,a0=((seed>>>1)%5-2)*.6
  return [at(.3,a0),at(visitors.footpath,a0+dir*1.5),at(visitors.footpath,a0+dir*visitors.away)]
}
// Where one walking the route is after s metres: {x,z,dx,dz} (the way it walks), or null at the end.
export function routeAt(points,s){
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],l=Math.hypot(b.x-a.x,b.z-a.z)
    if(s<=l){const k=s/l;return {x:a.x+(b.x-a.x)*k,z:a.z+(b.z-a.z)*k,dx:(b.x-a.x)/l,dz:(b.z-a.z)/l}}
    s-=l
  }
  return null
}
// a turns a figure to look from (x,z) at (tx,tz): people face local -z (art.js), so the sign is from minus to.
export const facing=(x,z,tx,tz)=>headingOf(tx-x,tz-z)

// Distances in metres, speeds in m/s, times in milliseconds.
export const reach={build:150,drop:170,walker:9,mic:1.3,notice:8,approach:1.8,prompt:4,flee:12,tether:7,server:10,shot:3}
export const pace={reporter:2.2,sprint:6.2,still:.5}
export const wait={ask:1800,answer:3200,walkerAgain:60000,walkerGap:5000,fled:20000,after:180000,shot:15000,piece:12000,nudge:6000}

// The reporter and you. c: {mode:'idle'|'chase'|'talk', cool}; pl: {d (metres to the reporter), speed, free (on foot,
// no dialog open)}. Changes c and returns 'notice' (she comes over), 'fled' (you ran past or walked off) or null.
export function react(c,pl,now){
  if(c.mode==='talk')return null
  if(c.mode==='chase'){
    if(!pl.free){c.mode='idle';return null}
    if(pl.d>reach.flee||pl.speed>=pace.sprint&&pl.d<reach.notice){c.mode='idle';c.cool=now+wait.fled;return 'fled'}
    return null
  }
  if(now<(c.cool||0)||!pl.free||!(pl.d<reach.notice))return null
  if(pl.speed>=pace.sprint){c.cool=now+wait.fled;return 'fled'} // sprinting past before she even gets a word in
  c.mode='chase'
  return 'notice'
}
// The E prompt: close enough, on foot and while she is not cooling off after an interview.
export const canAsk=(d,free,now,cool=0)=>free&&d<reach.prompt&&now>=cool

// The camera's picture: a cone from the camera towards the reporter, a little past her.
export function inShot(cam,subject,x,z,half=.42){
  const fx=subject.x-cam.x,fz=subject.z-cam.z,fl=Math.hypot(fx,fz)||1
  const dx=x-cam.x,dz=z-cam.z,d=Math.hypot(dx,dz)
  if(d<.6||d>fl+reach.shot)return false
  return Math.acos(Math.max(-1,Math.min(1,(dx*fx+dz*fz)/(d*fl))))<half
}
// Walking through the shot without stopping: s keeps {in, stopped, until}. Returns true once, when you leave the
// picture having kept moving all the way through (and not within wait.shot of the last time).
export function crossing(s,inside,speed,now){
  if(inside){
    if(!s.in){s.in=true;s.stopped=false}
    if(speed<pace.still)s.stopped=true
    return false
  }
  if(!s.in)return false
  s.in=false
  if(s.stopped||now<(s.until||0))return false
  s.until=now+wait.shot
  return true
}

// The server's check before the interview becomes news (server/tv.mjs): p is the server's own copy of the player.
// last: when this identity's last interview aired. Returns an error text or null.
export const gap=30*60000
export const nearCrew=(x,z,r=reach.server)=>Math.hypot(x-spots.reporter.x,z-spots.reporter.z)<=r
export function aired(p,last,now){
  if(!p?.uid)return 'Oota, ühendus alles käib'
  if(p.room!=='city'||!nearCrew(p.x,p.z))return 'Kaamera on liiga kaugel'
  if(last!=null&&now-last<gap)return 'Sinuga on täna juba räägitud'
  return null
}

// Lines. The reporter's own short pieces to the camera, her questions to passers-by and their answers.
export const lines={
  piece:['Oleme Tervisekassa ees. Mullid on endiselt saladus.','Mullijaht jätkub! Kaido, kas sa filmid?','Kus on lubatud mulliveekraanid? Keegi ei tea.'],
  ask:['Kas te nägite mulliveekraane?','Üks küsimus: kraanivesi või mullivesi?','Kas Tervisekassa mullitab?','Kas mullid on tasuta?','Kuidas mullid teie tervist mõjutavad?'],
  answer:['Ei kommenteeri!','Mullid? Ma olen gaseeritud vastu!','Ma tulin ainult retsepti pärast.','Minu kraanist tuleb ainult kraanivesi.','Ei kommenteeri!','Kas see on otse-eeter? Tere, vanaema!','Mullid läksid mulle ninna.','Ma kiirustan, mu buss mullitab ära!'],
  notice:'Tere! „Mullijaht“, Kanal Kraan! Üks küsimus!',
  nudge:'Ainult üks küsimus! Päris lühike!',
  fled:'Miks te põgenete?!',
  shot:'Sattusid kaadrisse',
  thanks:'Aitäh! Mullid jäävad meelde!',
  end:'Saade on eetris täna kell 21!',
  prompt:'Anna intervjuu'
}
// A line from a list by a whole number (a walker's id, the clock).
export function pick(list,n){
  let h=0
  for(const ch of String(n))h=(h*31+ch.charCodeAt(0))>>>0
  return list[h%list.length]
}

// The interview: three questions on every path, two or three answers each. An answer's reply is what the
// reporter says to it; next names the following question, or 'end'.
export const interview={
  start:'q1',
  q1:{ask:'Tere! Mirjam Mullikas, saade Mullijaht. Räägitakse, et Tervisekassa majas on mulliveekraanid. Kas teie kraanist juba mullitab?',
    answers:[
      {label:'Jah, aga ainult teisipäeviti.',reply:'Teisipäeviti! Kaido, võta see suurelt!',next:'q2a'},
      {label:'Ei, minu kraanist tuleb ainult kurbus.',reply:'Kurbus ilma mullideta… See on skandaal!',next:'q2b'},
      {label:'Mis kraanid?',reply:'Just seda me uurimegi!',next:'q2b'}
    ]},
  q2a:{ask:'Kas mullid on retsepti peale või käsimüügis?',
    answers:[
      {label:'Retsepti peale, kolm mulli päevas.',reply:'Kolm mulli! Kas arst teab sellest?',next:'q3'},
      {label:'Käsimüügis, aga ainult kurgiga.',reply:'Mullid kurgiga… Uus trend!',next:'q3'}
    ]},
  q2b:{ask:'Kes teie arvates mullid ära varastas?',
    answers:[
      {label:'Kajakad. Nemad on alati süüdi.',reply:'Kajakad on juba kahtluse all. Aitäh!',next:'q3'},
      {label:'Naaber. Tal on kahtlaselt rõõmus kraan.',reply:'Rõõmus kraan! Me läheme naabri juurde ka.',next:'q3'},
      {label:'Ei kommenteeri!',reply:'Ei kommenteeri… Väga kahtlane. Kaido, suumi sisse!',next:'q3'}
    ]},
  q3:{ask:'Viimane küsimus: mida ütlete otse eetris Tervisekassale?',
    answers:[
      {label:'Andke mullid tagasi!',reply:'Võimas sõnum! Rahvas nõuab mulle!',next:'end'},
      {label:'Aitäh, mulle piisab kraaniveest.',reply:'Tagasihoidlik ja terve. Haruldane!',next:'end'},
      {label:'Tere, ema! Ma olen telekas!',reply:'Tere, ema! Teie laps on nüüd kuulus.',next:'end'}
    ]}
}
// Every path through the interview as the list of question ids (for the tests and the check).
export function paths(tree=interview){
  const out=[],walk=(id,seen)=>{
    if(id==='end'){out.push(seen);return}
    if(seen.includes(id))throw Error('loop at '+id)
    for(const a of tree[id].answers)walk(a.next,[...seen,id])
  }
  walk(tree.start,[])
  return out
}
// The text shown with a question: the reply to the last answer first.
export const shown=(q,reply)=>(reply?'„'+reply+'“ ':'')+'„'+q+'“'
export const ending=reply=>'„'+reply+' '+lines.end+'“'
