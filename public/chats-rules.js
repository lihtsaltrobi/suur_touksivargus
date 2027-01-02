// B1334: pairs of people who stand on a pavement and talk. Where they stand comes from the streets of a tile, by a
// hash of the spot, so every player sees the same pairs; who speaks when comes from the clock. Pure, for chats.js
// and the tests. The voices are those of the tourists (tourists-rules.js phrase, babble.js), in Estonian or Russian.
import {headingOf} from './facing.js'
import {random} from './tourists-rules.js'
import {look} from './road-surface.js'
import {late,finish} from './build-steps.js'
import {visitor} from './valka-rules.js'
import {pairShare,finn,path,onBeach} from './parnu-rules.js'
import {spot as busyAt,peak,density} from './throng-rules.js'
import {peopleAt,kindAt,TOWN} from './place-rules.js' // B2264

// A spot every 55 m along a street with pavements, 25 m into it; about a third of them hold a pair.
export const every=55,first=25,share=.34
// B1475: where it is busy at most so many times the pairs.
export const more=2.2
// Built within 95 m of the player, at most the nearest eight, taken away past 115 m; heard within 45 m, at most
// three pairs at once.
export const near=95,gone=115,most=8,heard=45,voices=3
const frac=n=>(n>>>0)/4294967296
export const hash=(x,z)=>{let h=Math.imul(x|0,0x27d4eb2d)^Math.imul(z|0,0x165667b1);h=Math.imul(h^h>>>15,0x85ebca6b);return (h^h>>>13)>>>0}
// The spots of a tile t ({x,z,ways}); edges is road-joins.js edges, so a pair stands only where a pavement is drawn.
// Each spot belongs to the tile it lies in. x,z: the middle of the pair; dx,dz: along the street.
// B1594: season (season.js now.season): in Pärnu more pairs in summer and fewer in winter, many of them Finnish, and
// pairs beside the footways along the beach too (parnu-rules.js).
// walking: walker-ways-rules.js walkerWays(t); no pair on a carriageway, a median or beside a fast road (B1778).
export const spots=(t,edges,season,walking=null)=>finish(spotSteps(t,edges,season,walking))
export function* spotSteps(t,edges,season,walking=null){
  const out=[]
  for(const w of t.ways||[]){
    if(late())yield
    if(!w.line||w.line.length<2||w.bridge||w.tunnel)continue
    const street=w.width>=6&&look(w).paved,beach=!street&&!!season&&path(w)&&w.line.some(([x,z])=>onBeach(x,z))
    if(!street&&!beach)continue
    let run=0,next=first
    for(let i=1;i<w.line.length;i++){
      const [ax,az]=w.line[i-1],[bx,bz]=w.line[i],L=Math.hypot(bx-ax,bz-az)
      for(;L>0&&next<=run+L;next+=every){
        const k=next-run,dx=(bx-ax)/L,dz=(bz-az)/L,cx=ax+dx*k,cz=az+dz*k,seed=hash(Math.round(cx),Math.round(cz))
        if(Math.abs(cx-t.x)>150||Math.abs(cz-t.z)>150)continue
        // B1475: outside Pärnu more pairs where it is busy (throng-rules.js), up to `more` times as many (the same spots
        // in every season); each is out while the density there now is above its need (out()).
        const own=street?pairShare(cx,cz,season):null,busy=street&&own==null&&busyAt(cx,cz,t),need=busy?frac(seed)/share/peopleAt(w,next):null
        if(busy?need>=Math.min(more,peak(busy)):frac(seed)>=(street?own:onBeach(cx,cz)?pairShare(cx,cz,season):0))continue
        // Side -1 is the right of the line (pavement bit 4), +1 the left (bit 8), as in streets.js add().
        // B1778: the other pavement where theirs lies on another carriageway or a median.
        const off=w.width/2+(street?1.15:1.5),lean=seed&1?1:-1
        const paved=s=>edges(w,next)&(s<0?4:8),room=s=>!walking||walking.stand(w,w.line[i-1],w.line[i],k,-s*off,life.speed*life.walk)
        if(street&&!paved(lean))continue
        const side=!street||room(lean)?lean:paved(-lean)&&room(-lean)?-lean:0
        if(!side)continue
        const o=side*off
        // road: the way from the pair to the kerb.
        // B1519: in Valga some pairs are over from Valka and talk Latvian, more of them nearer the border.
        // B1594: in Pärnu many are Finnish tourists.
        const lang=visitor('pair:'+seed,cx,cz)?'lv':finn('pair:'+seed,cx,cz,season)?'fi':frac(Math.imul(seed,0x9e3779b1))<.28?'ru':'et'
        out.push({x:cx+dz*o,z:cz-dx*o,dx,dz,road:[-side*dz,side*dx],seed,lang,...busy&&{need,busy}})
      }
      run+=L
    }
  }
  yards(t,season,out)
  return out
}
// B2264: in the country people stand in the yards: a pair before a dwelling, YARD.share of the houses by day, on the side towards the road.
// From the tile's own houses and roads (t.blocks, t.ways), so every player sees the same.
export const YARD={share:.07,least:45,most:320,tall:11,off:3.2,road:55,kerb:1.6}
export function yards(t,season,out=[]){
  const ways=(t.ways||[]).filter(w=>w.width>=3&&w.rural&&w.line?.length>1&&!w.bridge&&!w.tunnel)
  if(!ways.length)return out
  const own=(x,z)=>Math.abs(x-t.x)<=150&&Math.abs(z-t.z)<=150
  for(const b of t.blocks||[]){
    const L=b.line;if(!(L?.length>2)||b.h>YARD.tall)continue
    let area=0,x=0,z=0
    for(let i=0;i<L.length;i++){const [p,q]=L[i],[u,v]=L[(i+1)%L.length];area+=(p-L[0][0])*(v-L[0][1])-(u-L[0][0])*(q-L[0][1]);x+=p/L.length;z+=q/L.length}
    if(Math.abs(area)/2<YARD.least||Math.abs(area)/2>YARD.most||!own(x,z))continue
    const seed=hash(Math.round(x),Math.round(z)),need=frac(seed)/YARD.share
    if(need>=more)continue
    // The road it lies by: a town's street has its own people.
    let best=YARD.road,to=null,at=0,by=null
    for(const w of ways)for(let i=1,s=0;i<w.line.length;i++){
      const [a,c]=w.line[i-1],dx=w.line[i][0]-a,dz=w.line[i][1]-c,l=Math.hypot(dx,dz)
      if(!l)continue
      const f=Math.max(0,Math.min(1,((x-a)*dx+(z-c)*dz)/l/l)),d=Math.hypot(a+dx*f-x,c+dz*f-z)
      if(d<best){best=d;to=[a+dx*f,c+dz*f];by=w;at=s+l*f}
      s+=l
    }
    if(!to||kindAt(by,at)===TOWN||best<1)continue
    // Out of the wall that looks to the road most, YARD.off m before its middle.
    const rx=(to[0]-x)/best,rz=(to[1]-z)/best,turn=area>0?1:-1;let wall=null,most_=.3
    for(let i=0;i<L.length;i++){
      const [p,q]=L[i],[u,v]=L[(i+1)%L.length],l=Math.hypot(u-p,v-q);if(l<3)continue
      const nx=turn*(v-q)/l,nz=-turn*(u-p)/l,k=nx*rx+nz*rz
      if(k>most_){most_=k;wall={x:(p+u)/2+nx*YARD.off,z:(q+v)/2+nz*YARD.off,dx:(u-p)/l,dz:(v-q)/l,nx,nz}}
    }
    if(!wall||!own(wall.x,wall.z)||!clearYard(t,wall))continue
    const lang=frac(Math.imul(seed,0x9e3779b1))<.1?'ru':'et'
    out.push({x:wall.x,z:wall.z,dx:wall.dx,dz:wall.dz,road:[wall.nx,wall.nz],seed,lang,need,busy:{},yard:true})
  }
  return out
}
// Room for the two: off every road and path, in no other house.
function clearYard(t,s){
  for(const w of t.ways||[])for(let i=1;i<(w.line?.length||0);i++){
    const [a,c]=w.line[i-1],dx=w.line[i][0]-a,dz=w.line[i][1]-c,f=Math.max(0,Math.min(1,((s.x-a)*dx+(s.z-c)*dz)/(dx*dx+dz*dz||1)))
    if(Math.hypot(a+dx*f-s.x,c+dz*f-s.z)<w.width/2+YARD.kerb)return false
  }
  for(const b of t.blocks||[]){
    let hit=false
    for(let i=0,L=b.line||[],j=L.length-1;i<L.length;j=i++){
      const [p,q]=L[i],[u,v]=L[j],dx=u-p,dz=v-q,f=Math.max(0,Math.min(1,((s.x-p)*dx+(s.z-q)*dz)/(dx*dx+dz*dz||1)))
      if(Math.hypot(p+dx*f-s.x,q+dz*f-s.z)<1.5)return false
      if(q>s.z!==v>s.z&&s.x<(u-p)*(s.z-q)/(v-q)+p)hit=!hit
    }
    if(hit)return false
  }
  return true
}
// B1475: whether the pair at spot s is out at `at` (throng-rules.js density: minutes, season, rain, snow, day).
export const out=(s,at)=>s.need==null||s.need<Math.min(more,density(s.busy,at))
// The two people of a pair, half a metre either side of the middle along the pavement, facing each other. A figure
// faces -z (person-art.js), so facing.js headingOf turns it.
export function members(s){
  return [-1,1].map(k=>({x:s.x+k*.5*s.dx,z:s.z+k*.5*s.dz,a:headingOf(-k*s.dx,-k*s.dz)}))
}
// Who speaks: time runs in spans of 4 s; in each one of the two talks from .3 s to 3.6 s, the other may answer
// with a short "mhm". The same for the gestures and the voice, and for every player.
export const span=4,from=.3,to=3.6
// B2313: of `count` people.
export function talker(seed,t,count=2){
  const n=Math.floor(t/span),h=hash(seed,n),into=t-n*span
  return {n,who:count===2?h&1:h%count,talking:into>=from&&into<to,nod:(h>>>3)%3===0}
}
// The voices' plain pitch from who they are; the same pair always sounds the same.
export function pitch(seed,k,woman){const r=random(seed*7+k)();return (woman?192:106)+r*28}
// Riding these the player is in the open air (players-rules.js cars); in any other vehicle behind glass.
export const open=new Set(['Bolt','Moto','Bike','Cargo','Quad','Sidecar','Skate','Solo','Ski','Board','Horse'])
export const closed=ride=>!!ride&&!open.has(ride)
// Loud beside a pair, gone at `heard` metres; quieter and duller from inside a car.
export const level=(m,closed)=>(m>=heard?0:Math.min(1,1/(1+Math.max(0,m-1.5)/4))*Math.min(1,(heard-m)/10))*(closed?.35:1)
export const dull=(m,closed)=>Math.min(closed?1100:9000,500+6500/(1+m/8))
// B1583: shots, blows, cars and blasts hit the pairs like the passers-by (local-npcs.js). The one hit falls, the talk
// stops, and the other runs off along the pavement away from the hit, crying out, and is gone after `runFor` s. The
// pair is back `away` s after the hit, once the player is far off or looking elsewhere.
export const away=30,runFor=4,runSpeed=5.5
export const cries=['Appi!','Politsei! Appi!','Ei-ei-ei!','Mis sa teed?!','Appi, ta tapab meid!']
// Where the one who runs is `since` s after the hit: m is where they stood, s the spot ({dx,dz} along the street),
// from the hit ({x,z}) or null. a: the yaw that puts the figure's -z along the run.
export function flee(m,s,from,since){
  const way=from?Math.sign((m.x-from.x)*s.dx+(m.z-from.z)*s.dz)||1:1,vx=way*s.dx,vz=way*s.dz
  const d=runSpeed*Math.max(0,Math.min(since,runFor))
  return {x:m.x+vx*d,z:m.z+vz*d,a:headingOf(vx,vz),gone:since>=runFor}
}
// Whether the pair may come back: long enough after the hit, and the player is 50 m off or looks away
// (ahead: the cosine between the camera's look and the way to the spot).
export const back=(since,d,ahead)=>since>=away&&(d>50||ahead<.2)
// B1178 (M110): a pair is not there all the time. The two come along the pavement from either side and greet, stand
// and talk, then say goodbye and each walks off the way they came; after a while a pair meets there again. In about
// a third of the meetings one leaves first (a call, a bus): the talk ends at once, the one left behind says a word,
// stands a while with the phone, then goes too. All by the shared clock and the pair's seed, so every player sees
// the same; the talk is heard only while both stand together (chats.js). Seconds: come and walk are the walks in and
// out, bye the goodbye, alone the wait of the one left behind; talk and empty by the seed.
export const life={come:6,walk:7,bye:3,alone:9,greet:3,talk:[120,240],empty:[20,45],speed:1.25}
const pick=(list,h)=>list[(h>>>0)%list.length]
const spanOf=([a,b],u)=>Math.round(a+(b-a)*u)
// The meeting going on at t: phase, each person's place (out: metres from their own spot along the way they came,
// facing 'in' to the other or 'out' along their way), whether they talk together and the line one says now.
// B2313: count people; ways 'one': they come and leave together, from the same side, with no greeting, and nobody goes before the others (a
// grandmother does not leave the child behind). Of three or more none leaves early either. people[k].side: along the street, or 0
// for the one's own side.
export function meeting(seed,t,count=2,ways=''){
  if(count===2&&!ways)return pairMeeting(seed,t)
  const talk=spanOf(life.talk,frac(hash(seed,11))),empty=spanOf(life.empty,frac(hash(seed,13)))
  const period=life.come+talk+life.bye+life.walk+life.alone+empty,shifted=t+frac(hash(seed,7))*period
  const c=Math.floor(shifted/period),u=shifted-c*period,h=hash(seed,c),one=ways==='one',first=h%count,since=t-u
  const all=q=>new Array(count).fill(q),side=one?(h>>>6)&1?1:-1:0
  const res=(phase,q,say=null)=>({phase,c,since,next:since+period,early:false,people:all(q),together:phase==='talk',say:one?null:say})
  if(u<life.come)return res('come',{out:life.speed*(life.come-u),face:'in',shown:true,walking:true,side})
  const into=u-life.come,stand={out:0,face:'in',shown:true,walking:false,side}
  if(into<life.greet)return res('greet',stand,{by:into<1.5?first:(first+1)%count,kind:into<1.5?'hi':'hiBack',key:c+(into<1.5?'h':'H')})
  if(into<talk)return res('talk',stand)
  const after=into-talk
  if(after<life.bye)return res('bye',stand,{by:after<1.4?first:(first+1)%count,kind:after<1.4?'bye':'byeBack',key:c+(after<1.4?'b':'B')})
  const left=after-life.bye
  return left<life.walk?res('leave',{out:life.speed*left,face:'out',shown:true,walking:true,side:-side}):res('empty',{out:0,face:'out',shown:false,walking:false,side})
}
function pairMeeting(seed,t){
  const talk=spanOf(life.talk,frac(hash(seed,11))),empty=spanOf(life.empty,frac(hash(seed,13)))
  const period=life.come+talk+life.bye+life.walk+life.alone+empty,shifted=t+frac(hash(seed,7))*period
  const c=Math.floor(shifted/period),u=shifted-c*period,h=hash(seed,c),early=h%3===0,first=(h>>>4)&1
  const stand={out:0,face:'in',shown:true,walking:false},gone={out:0,face:'out',shown:false,walking:false}
  const going=since=>since>=life.walk?gone:{out:life.speed*since,face:'out',shown:true,walking:true}
  const res=(phase,people,say=null)=>({phase,c,since:t-u,next:t-u+period,early,people,together:phase==='talk',say:say&&{...say,by:say.kind.endsWith('Back')?1-say.k:say.k}})
  if(u<life.come){const o={out:life.speed*(life.come-u),face:'in',shown:true,walking:true};return res('come',[o,o])}
  const into=u-life.come
  if(into<life.greet)return res('greet',[stand,stand],{k:first,kind:into<1.5?'hi':'hiBack',key:c+(into<1.5?'h':'H')})
  // The early leaver goes after three fifths of the talk; the other stays alone, then walks off too.
  const stop=early?Math.round(talk*.6):talk
  if(into<stop)return res('talk',[stand,stand])
  const after=into-stop,who=early?(h>>>5)&1:first
  if(!early){
    if(after<life.bye)return res('bye',[stand,stand],{k:who,kind:after<1.4?'bye':'byeBack',key:c+(after<1.4?'b':'B')})
    const g=going(after-life.bye);return res(g.shown?'leave':'empty',[g,g])
  }
  const other=1-who,people=[null,null]
  if(after<life.bye){people[who]=people[other]=stand;return res('bye',people,{k:who,kind:after<1.4?'early':'earlyBack',key:c+(after<1.4?'e':'E')})}
  const left=after-life.bye
  people[who]=going(left)
  people[other]=left<life.alone?{...stand,alone:true}:going(left-life.alone)
  return res(people[0].shown||people[1].shown?'alone':'empty',people)
}
// What they say meeting and parting, by language; kind: hi (the first greets), hiBack, bye, byeBack, early (the one
// who must go at once), earlyBack (the one left behind). A line goes to the one who speaks it: the first greeter and
// the leaver say hi, bye and early, the other the replies.
export const partings={
  et:{hi:['Tere-tere!','Oo, tere! Kaua pole näinud!','Tšau! Kuidas läheb?','No tere! Kas sa ka siin?'],hiBack:['Tere! Hästi läheb.','Oi, tere! Mis teed?','Tervist! Just sinust mõtlesin.'],
    bye:['Noh, mina lähen siis. Head aega!','Pean minema, buss tuleb. Nägemist!','Okei, kohtume! Ole tubli!'],byeBack:['Head aega!','Nägemist, hoia end!','Tšau-tšau!'],
    early:['Oi, telefon … Pean kohe minema!','Ah, mu buss! Pean jooksma!','Issand, ma unustasin pliidi sisse!'],earlyBack:['No hästi siis …','Oot, aga lugu jäi pooleli!','Helista siis hiljem!']},
  ru:{hi:['Привет!','О, привет! Сколько лет!','Здравствуй! Как дела?'],hiBack:['Привет! Всё хорошо.','О, привет! Ты как?'],bye:['Ну, я пошёл. Пока!','Мне пора. До встречи!'],byeBack:['Пока!','Давай, до встречи!'],
    early:['Ой, звонят … Мне надо бежать!','Мой автобус! Бегу!'],earlyBack:['Ну ладно …','Позвони потом!']},
  lv:{hi:['Sveiki!','Čau! Kā iet?'],hiBack:['Sveiki! Labi iet.','Čau! Viss kārtībā.'],bye:['Nu, es eju. Uz redzēšanos!','Man jāiet. Atā!'],byeBack:['Atā!','Uz redzēšanos!'],
    early:['Ak, zvana … Man jāskrien!'],earlyBack:['Nu labi …']},
  fi:{hi:['Moi!','Hei! Mitä kuuluu?'],hiBack:['Moi! Hyvää kuuluu.','Hei hei!'],bye:['No niin, minä lähden. Nähdään!','Pitää mennä. Hei hei!'],byeBack:['Nähdään!','Hei hei!'],
    early:['Voi, puhelin … Pitää lähteä heti!'],earlyBack:['No, okei …']}
}
export const parting=(lang,kind,seed,c)=>pick((partings[lang]||partings.et)[kind],hash(seed,c*31+kind.length))
