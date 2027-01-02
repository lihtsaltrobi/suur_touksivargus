// B2162: what of all there is stands on the big map, and with a name. Pure (big-map.js draws it).
// The kinds of places, each with its sign: a list in the column at the left (map-kinds.js) and a switch for showing it. `more` holds what one seldom looks for. Towns, players and the way have none.
export const groups=[['story','Lugu','?'],['job','Tööd','!'],['game','Mängud','◆'],['shop','Poed','€'],['home','Kodud','⌂'],['station','Jaamad','R'],['sight','Vaated','★'],['more','Muu','+']]
const own=new Set(groups.map(g=>g[0]))
export const groupOf=kind=>kind==='town'?'':own.has(kind)?kind:'more'
// B2435: the nearest places of a group to q: [{s, far}]. Of one name at one spot there is one.
export function nearestOf(list,group,q,most=24){
  const seen=new Set()
  return list.filter(s=>s.name&&s.found!==false&&groupOf(s.kind)===group).map(s=>({s,far:Math.hypot(s.x-q.x,s.z-q.z)})).sort((a,b)=>a.far-b.far)
    .filter(({s})=>{const k=s.name+Math.round(s.x/40)+','+Math.round(s.z/40);return !seen.has(k)&&seen.add(k)}).slice(0,most)
}
export const store='mapKinds'
// The kinds switched off, as kept in the browser.
export const readOff=text=>{try{const l=JSON.parse(text);return new Set(Array.isArray(l)?l.filter(k=>own.has(k)):[])}catch{return new Set()}}
export const writeOff=off=>JSON.stringify([...off])
// Names at once: 12 at first sight, more the closer one looks. scale: CSS pixels a metre.
export const FIRST=12
export const namesAt=scale=>scale<.006?FIRST:scale<.25?FIRST+6:scale<=1.3?FIRST:Math.min(30,Math.round(FIRST+(scale-1.3)*7))
// What the map opens at: about a kilometre over the shorter side.
export const opening=(w,h)=>Math.max(.45,Math.min(1,Math.min(w,h)/1000))
// The view that holds all the points, with room (px) at the edges: {x,z,scale}. The nearest it goes is `most`.
// left, right: px covered at the sides besides (the panel).
export function fitted(points,w,h,{top=0,bottom=0,side=0,left=0,right=0,most=1.6}={}){
  const xs=points.map(q=>q.x),zs=points.map(q=>q.z),a=Math.min(...xs),b=Math.max(...xs),c=Math.min(...zs),d=Math.max(...zs)
  const scale=Math.max(.0007,Math.min(most,Math.max(80,w-2*side-left-right)/(b-a||1),Math.max(80,h-top-bottom)/(d-c||1)))
  return {x:(a+b)/2+(right-left)/2/scale,z:(c+d)/2+(bottom-top)/2/scale,scale}
}
// The part of a name that fits a map: "Kalapüük · Harku järv" is told in full under the pointer.
export const short=name=>name.split(' · ')[0]
// Signs at once; the rest are dots till one looks closer.
export const signsAt=scale=>Math.round(namesAt(scale)*2.2)
const hit=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1]
// Things {key,u,v,name,rank,street,icon} in screen pixels, the lowest rank first. Each gets its sign, or a dot where there is no room,
// and its name while there are names left: n at most, a third of them streets'. taken: boxes [left,top,right,bottom] the
// window covers. gap: px more between a sign and its name. kept: the keys that had a name before; they keep it, so that names do not blink while the map moves.
export function laidOut(things,{w,h,n,signs=n*2.2,measure,taken=[],kept=new Set(),sign=26,line=20}){
  const boxes=taken.map(b=>b),spots=[],used=new Set(),out=[];let names=0,streets=0,tiles=0
  const free=b=>!boxes.some(q=>hit(b,q)),inside=b=>b[0]>2&&b[2]<w-2&&b[1]>2&&b[3]<h-2
  const order=things.map((t,i)=>[t.rank-(kept.has(t.key)?.6:0),i,t]).sort((a,b)=>a[0]-b[0]||a[1]-b[1])
  for(const [,,t] of order){
    const {u,v}=t,r=sign/2
    if(t.street){
      if(names>=n||streets>=Math.ceil(n/3)||used.has(t.name))continue
      const half=measure(t.name,true)/2+4,c=Math.abs(Math.cos(t.turn)),s=Math.abs(Math.sin(t.turn)),x=half*c+8*s,y=half*s+8*c,b=[u-x,v-y,u+x,v+y]
      if(!inside(b)||!free(b))continue
      boxes.push(b);used.add(t.name);names++;streets++;out.push({t,named:true});continue
    }
    if(u<-r||v<-r||u>w+r||v>h+r)continue
    const b=[u-r,v-r,u+r,v+r]
    if(!t.top&&(t.dot||tiles>=signs||!free(b))){if(!spots.some(q=>Math.abs(q[0]-u)<9&&Math.abs(q[1]-v)<9)&&!taken.some(q=>hit([u-3,v-3,u+3,v+3],q))){spots.push([u,v]);out.push({t,dot:true})}continue}
    boxes.push(b);tiles++;const q={t};out.push(q)
    if(!t.name||names>=n||used.has(t.name))continue
    const wide=measure(t.name,false)+6
    for(const left of [false,true]){
      const e=r+(t.gap||0),l=left?[u-e-4-wide,v-line/2,u-e-1,v+line/2]:[u+e+1,v-line/2,u+e+4+wide,v+line/2]
      if(!inside(l)||!free(l))continue
      boxes.push(l);used.add(t.name);names++;q.named=true;q.left=left;break
    }
  }
  return out
}
// B2418: from far off the missions of a story are one badge, "Hiiumaa · 2/7", where the one to do now begins: {...that start, name, badge,
// group: all its starts}. GATHER: CSS pixels a metre; nearer than that each stands by itself.
export const GATHER=.012
export function gathered(spots){
  const by=new Map(),out=[]
  for(const s of spots){if(!s.story){out.push(s);continue}const l=by.get(s.story.key);l?l.push(s):by.set(s.story.key,[s])}
  return [...[...by.values()].map(l=>{const s=l.find(s=>s.next)||l.find(s=>!s.done)||l.at(-1),g=s.story;return {...s,name:g.name+' · '+g.done+'/'+g.all,badge:true,done:g.done===g.all,group:l}}),...out]
}
// How much a kind matters (lower: sooner), with the way to the player in screen pixels: what is near comes first.
const matter={story:1,game:3,job:2.5,home:3,station:3.5,sight:4,shop:4.5,place:7,hospital:5,health:6,atm:8,hall:6,school:7.5,door:8.5,stop:9}
export const rankOf=(kind,far,s={})=>(matter[kind]??6)+(s.part==='main'?-1:0)+(s.next||s.badge?-1.5:0)+(s.always?-.5:0)+(s.done?2:0)+Math.min(3,far/320)
// From what scale on (CSS pixels a metre) the small things are there at all: a street has dozens.
// B2411: of a known place: camera: its small camera in place of a dot, dots: a tiny one where there is no room, photo: its name.
export const from={camera:.004,dots:.03,photo:.3,atm:.7,school:.7,hall:.7,stop:1.5,door:2.5}
// The main button: [its text, whether it can be pressed, a line beside it].
export function taxiText(cab,goal,note=''){
  if(cab?.riding)return ['Sõidad taksoga',false,note]
  if(cab?.phase)return ['Tühista takso',true,note||'Takso on teel sinu juurde']
  if(!goal||!cab?.pin)return ['Takso siia',false,note||'Vali enne sihtkoht']
  if(cab.why)return ['Takso siia',false,note||cab.why]
  return ['Takso siia · €'+cab.quote,true,note]
}
