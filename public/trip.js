// B904: pick a destination anywhere in Estonia and follow the way there on both maps.
// The search is in trip-rules.js, the known places in spots.js, the hooks in city-trip.js.
import {networking,wayTo,waying,walks,joining,follow,find,goalText,stepScale,stepped,unpack} from './trip-rules.js'
import {straight,farText,distanceText} from './distance-rules.js'
import {kinds,spots} from './spots.js'
import {graphing,holds} from './taxi.js'
import {begin,finish} from './build-steps.js'
import {sharer} from './picture-share.js'
import {plain as plainText} from './address-search.js'
import {banks,atmName} from './bank-rules.js'
import * as W from './waypoints-rules.js'
import {starts,card} from './mission-starts.js'
import './mission-list.js'

// Asked for before the first tiles, which can hold every connection for half a minute. It is
// 400 kB and stays plain text until the map or a route needs it.
const ask=()=>fetch('/country',{priority:'high'}).then(r=>{if(!r.ok)throw Error('status '+r.status);return r.text()})
let early=ask();early.catch(()=>{})
// B1450: the parsed map, shared with the speed limits (speeding.js), which look for dual carriageways in it.
let parsed=null
export function countryData(){
  if(!parsed){parsed=(early||ask()).then(JSON.parse);early=null;parsed.catch(()=>{parsed=null})}
  return parsed
}
const $=id=>document.getElementById(id),gap=straight,blue='#2f8bff'
const roadInk=[['#c8402c',2.6],['#e98b2a',2],['#f2dc93',1.4],['#e9efe2',.8],['#bfe3f2',1.4]]
export function badge(c,u,v,kind,r=9,s=null){
  const [text,fill]=kinds[kind]
  if(kind==='story')return banner(c,u,v,r,s)
  c.fillStyle=fill;c.strokeStyle='#152033';c.lineWidth=3;c.beginPath()
  // Jobs are diamonds, shops squares and the rest round, so colour is not the only clue.
  if(kind==='job'){c.moveTo(u,v-r*1.3);c.lineTo(u+r*1.3,v);c.lineTo(u,v+r*1.3);c.lineTo(u-r*1.3,v);c.closePath()}
  else if(kind==='shop')c.roundRect(u-r,v-r,r*2,r*2,3)
  else c.arc(u,v,r,0,Math.PI*2)
  c.fill();c.stroke()
  // B1079: a hospital is a red cross on white.
  if(kind==='hospital'){const a=r*.62,b=r*.22;c.fillStyle='#d5262b';c.fillRect(u-a,v-b,a*2,b*2);c.fillRect(u-b,v-a,b*2,a*2);return}
  // B1070: a health point is a white cross on teal.
  if(kind==='health'){const a=r*.62,b=r*.22;c.fillStyle='#ffffff';c.fillRect(u-a,v-b,a*2,b*2);c.fillRect(u-b,v-a,b*2,a*2);return}
  c.fillStyle='#152033';c.font='900 '+Math.round(r*1.5)+'px DM, sans-serif';c.textAlign='center';c.textBaseline='middle'
  c.fillText(text,u,v+1);c.textAlign='start';c.textBaseline='alphabetic'
}
function label(c,text,u,v,size=16){
  c.font='900 '+size+'px DM';c.lineWidth=4;c.strokeStyle='#152033';c.fillStyle='#fff';c.strokeText(text,u,v);c.fillText(text,u,v)
}

// B2024: where a story or a mission starts: a crimson banner, gold round the main one, with a book, two heads for work with
// others, or a question mark while the player has not been there. One already done is pale.
function banner(c,u,v,r,s){
  c.save();c.translate(u,v);if(s?.done)c.globalAlpha=.5
  if(s?.part==='main')r*=1.2
  c.beginPath();c.moveTo(-r,-r);c.lineTo(r,-r);c.lineTo(r,r*.45);c.lineTo(0,r*1.35);c.lineTo(-r,r*.45);c.closePath()
  c.lineJoin='round';c.strokeStyle='#152033';c.lineWidth=s?.part==='main'?6:4;c.stroke()
  if(s?.part==='main'){c.strokeStyle='#ffd21f';c.lineWidth=3;c.stroke()}
  c.fillStyle=kinds.story[1];c.fill();c.fillStyle='#fff'
  if(s?.found===false){c.font='900 '+Math.round(r*1.7)+'px DM, Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('?',0,r*.08)}
  else if(s?.part==='crew')for(const d of [-1,1]){c.beginPath();c.arc(d*r*.42,-r*.42,r*.27,0,Math.PI*2);c.arc(d*r*.42,r*.42,r*.4,Math.PI,0);c.fill()}
  else for(const d of [-1,1]){c.beginPath();c.moveTo(d*r*.1,-r*.38);c.lineTo(d*r*.74,-r*.6);c.lineTo(d*r*.74,r*.28);c.lineTo(d*r*.1,r*.5);c.closePath();c.fill()}
  c.restore()
}
// host: w, town (the city's tiles), plugins, toast, center() of the map.
export function trips({w,town,plugins,toast,center}){
  let data,net,loading,failed=0,goal=null,points=[],legs=[],undo=null,held=null,track=null,ferry=false,partial=false,planned=null,lost=0,step=0
  try{step=stepped(+localStorage.getItem('minimap')||0,0)}catch{}
  // B2024: the ones a story starts from come first, so they keep their room; asked for twice a second at most.
  let story={at:-1e9,list:[],of:null,all:[]}
  function known(){
    const now=performance.now(),of=spots(plugins)
    if(now-story.at>500||of!==story.of){const list=starts();story={at:now,list,of,all:[...list,...of]}}
    return story.all
  }
  let nation=[]
  function load(){
    if(data||loading||performance.now()<failed)return loading
    return loading=countryData().then(async d=>{
      for(const roads=networking(d);;){begin();const {done,value}=roads.next();if(done){net=value;break}await new Promise(go=>setTimeout(go))} // B1982
      d.shapes=d.land.map(unpack)
      nation=[...d.towns.map(([name,x,z,people])=>({kind:'town',name,x,z,people})),...d.places.map(([name,x,z,shop])=>shop?{kind:'shop',name,x,z,small:true}:{kind:'place',name,x,z}),
        ...(d.atms||[]).map(([x,z,k])=>({kind:'atm',name:atmName(banks[k].id),x,z,small:true,reach:12}))] // B1909
      data=d;if(goal)route()
    }).catch(e=>{console.warn('Country map:',e);failed=performance.now()+15000}).finally(()=>{loading=null})
  }
  // Streets in the loaded tiles are exact; the country's roads lead on from there.
  // B1016: the car streets of about a kilometre around come along for planning, because the legal way
  // round a one-way street often leaves the loaded tiles.
  let wide={ways:[]},asked=''
  function widen(at){
    const i=Math.round(at.x/300),j=Math.round(at.z/300)
    const layer=walking()?'walks':'roads',enough=wide.layer===layer||wide.layer==='walks'
    if(enough&&Math.max(Math.abs(i-wide.i),Math.abs(j-wide.j))<2||asked===layer+'/'+i+'/'+j)return
    asked=layer+'/'+i+'/'+j
    fetch('/'+asked).then(r=>r.ok?r.json():[]).then(list=>{
      wide={i,j,layer,ways:list.map(([width,one,...flat])=>({width,oneway:!!one,line:flat.flatMap((v,k)=>k%2?[]:[[v,flat[k+1]]])}))}
      legs.length=0 // with more streets known the ways between the points may be better ones
      if(!goal||w.taxi?.riding)return
      ready();planned=null // B1982: update() goes on
    }).catch(()=>{asked=''})
  }
  const within=([x,z])=>wide.ways.length>0&&Math.max(Math.abs(x/300-wide.i),Math.abs(z/300-wide.j))<3.3
  // Joined into one graph, which is kept until a tile's streets change.
  // B1982: under way it is made in steps, two milliseconds a frame (knit()), and the way on the map waits for it: all of it
  // took 60 to 120 ms in one frame whenever the player had gone 250 m into new streets. One begun is always finished, and
  // good enough for LASTS ms though a tile may have come meanwhile.
  const LASTS=1500
  let made=null,job=null,since=0
  function* weave(parts,foot,old){
    const flat=parts.flat(),m=old||{parts,at:0,graph:yield* graphing(flat)}
    if(foot&&!m.foot){const open=walks(flat),paths=yield* joining(yield* graphing(open,.5));m.roads=yield* graphing(open);m.foot=paths}
    m.at=performance.now();return m
  }
  // Another tile has come or gone: the graph is still good when it holds the streets of all there are, on foot the paths too. It
  // was made anew for each one, ten thousand pieces, though the kilometre around (wide) had them all.
  function covers(parts,foot){
    if(parts.at(-1)!==made.parts.at(-1)||!wide.ways.length)return false
    for(const q of parts)if(!made.parts.includes(q)&&!(holds(made.graph,q)&&(!foot||!made.foot||holds(made.foot,q,.5))))return false
    if(!foot)made.foot=made.roads=undefined // made of these when it is asked for
    made.parts=parts;return true
  }
  const fresh=(parts,foot)=>!!made&&(performance.now()-made.at<LASTS||made.parts.length===parts.length&&parts.every((q,i)=>q===made.parts[i])||covers(parts,foot))
  const partsNow=()=>[...[...town.tiles.values()].map(t=>t.ways),wide.ways]
  function ways(foot=false){
    const parts=partsNow(),ok=fresh(parts,foot)
    if(!ok||foot&&!made.foot){job=null;made=finish(weave(ok?made.parts:parts,foot,ok&&made))}
    return made
  }
  // Whether the way may be worked out now; if not, its streets are on their way.
  function ready(){
    if(job)return false
    const foot=walking(),parts=partsNow(),ok=fresh(parts,foot)
    if(ok&&(!foot||made.foot))return true
    job=weave(ok?made.parts:parts,foot,ok&&made);since=performance.now();return false
  }
  // More of it in a frame when it lasts: a slow computer with few frames would wait for seconds.
  // B1982: out of what the rare jobs may take of a picture together (picture-share.js): with a tile's build beside it that was 5 ms and more.
  const turn=sharer(2)
  function knit(){
    if(!job&&!seek)return
    const ms=turn.part(job&&performance.now()-since>700?4:2);if(!ms)return
    const from=performance.now();let at=from
    do{
      begin()
      if(job){const {done,value}=job.next();if(done){made=value;job=null}}
      else if(seek.next().done)seek=null
      at=performance.now()
    }while((job||seek)&&at-from+.5<ms)
    turn.done(at-from)
  }
  const moving=()=>Math.abs(w.p.speed||0)>1&&!w.p.seat
  const loaded=([x,z])=>!!town.current(x,z)?.ways.length||within([x,z])
  const way=(from,to)=>wayTo({streets:ways().graph,net,loaded},{x:from.x,z:from.z},to)
  // On foot the way is the shortest one: footpaths count and one-way streets do not.
  const walking=()=>w.p.room==='city'&&!w.p.ride&&!w.p.seat
  function walk(from,to){
    const all=ways(true)
    return wayTo({streets:all.foot,roads:all.roads,net,loaded,foot:true},{x:from.x,z:from.z},to)
  }
  function route(){seek=null;track=null;ferry=partial=false;const had=finish(routing());if(goal&&cabHas!==goal)forTaxi(had)}
  // B1982: under way the way itself is looked for in steps too (knit()); the one there was is followed till it is found.
  let seek=null
  function* routing(){
    const c=center(),at={x:c.x,z:c.z},foot=walking(),to=goal;widen(c);planned={...at,foot};lost=0
    const all=ways(foot),r=yield* waying(foot?{streets:all.foot,roads:all.roads,net,loaded,foot}:{streets:all.graph,net,loaded},at,to)
    if(r?.wait)load()
    partial=!r?.points;ferry=!partial&&r.ferry;track=partial?null:follow(r.points)
    return foot?undefined:{at,to,way:r}
  }
  // B1982: the taxi's way is the car's own, or looked for in steps like it: all at once it took 18 ms of one picture.
  // cabHas: the destination whose way the taxi has. Whatever ends the search in steps (route()) tells it instead.
  let cabHas=null
  function forTaxi(had){cabHas=had?.way?.wait?null:goal;w.taxi?.set(goal.x,goal.z,had?had.at:center(),had?.way)}
  function* first(){
    let had=yield* routing()
    if(!goal||!w.taxi)return
    if(!had){const c=center(),at={x:c.x,z:c.z},to=goal;had={at,to,way:yield* waying({streets:(made||ways()).graph,net,loaded},at,to)}}
    if(goal===had.to)forTaxi(had)
  }
  // B2024: the points of the way in turn (waypoints-rules.js). goal is the first of them, so whatever reads the destination
  // (the taxi, the codriver, the phone's jobs, the line on the screen) goes on as with one. own: those the player put
  // there; only they are kept over a reload, for what a job or a game had set it sets again itself.
  const own=new WeakSet(),changed=[]
  function keep(){try{const l=points.filter(q=>own.has(q));l.length?sessionStorage.setItem(W.store,W.encode(l)):sessionStorage.removeItem(W.store)}catch{}}
  function put(list){
    points=list
    if((list[0]||null)!==goal){
      goal=list[0]||null;track=seek=cabHas=null;partial=ferry=false
      if(!goal)w.taxi?.unset?.()
      else if(moving()||!w.game){ready();planned=null;w.taxi?.aim?.(goal.x,goal.z)} // B1982: update() goes on, a moment later
      else route()
    }
    keep();strip();for(const fn of changed)fn(points)
  }
  // One destination in place of all there was. Several points are not lost by it: the map offers them back.
  function choose(spot){undo=points.length>1?points:null;put([W.point(spot)])}
  function clear(note){undo=points.length>1&&!note?points:null;put([]);if(note)toast(note)}
  // For a module that takes back or moves the destination it had set itself: the player's other points stay.
  function letGo(spot){if(points.includes(spot))put(points.filter(q=>q!==spot))}
  function swap(old,spot){const i=points.indexOf(old);i<0?choose(spot):put(W.replace(points,i,spot))}
  // A place picked on the map: the destination, or one more point at the end.
  function place(spot,more){
    if(more&&points.length){
      const why=W.refuse(points,spot);if(why)return say(why)
      const list=W.add(points,spot);own.add(list.at(-1));undo=null;put(list)
    }else{choose(spot);own.add(goal);keep()}
  }
  const change=(list,at)=>{if(list===points)return;for(const q of list)if(at&&!points.includes(q))own.add(q);undo=null;put(list)}
  // The ways between the points, one at a time, because a long one takes some milliseconds. Exact streets only where both
  // ends are loaded; the first way (route) is worked out anew from the player when its turn comes.
  function later(){
    if(points.length<2){legs.length=0;return}
    const foot=walking();legs.length=points.length
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],old=legs[i]
      const near=loaded([a.x,a.z])&&loaded([b.x,b.z])
      if(old&&old.a===a&&old.b===b&&old.foot===foot&&(old.near||!near)&&(old.metres!=null||old.streets===made))continue
      const same=legs.find(q=>q&&q.a===a&&q.b===b&&q.foot===foot&&(q.near||!near)&&q!==old);if(same){legs[i]=same;continue}
      if(moving()&&!ready())return // B1982
      const r=loaded([a.x,a.z])?(foot?walk:way)(a,b):wayTo({streets:ways().graph,net,loaded:()=>false,foot},a,b)
      if(r?.wait){legs[i]=null;load();return}
      const l=r?.points,box=[Math.min(a.x,b.x),Math.max(a.x,b.x),Math.min(a.z,b.z),Math.max(a.z,b.z)]
      const road=new Path2D(),bits=new Path2D()
      if(l){
        l.forEach(([x,z],k)=>{k?road.lineTo(x,z):road.moveTo(x,z);box[0]=Math.min(box[0],x);box[1]=Math.max(box[1],x);box[2]=Math.min(box[2],z);box[3]=Math.max(box[3],z)})
        for(const [q,[x,z]] of [[a,l[0]],[b,l.at(-1)]])if(Math.hypot(q.x-x,q.z-z)>8){bits.moveTo(q.x,q.z);bits.lineTo(x,z)}
      }else{bits.moveTo(a.x,a.z);bits.lineTo(b.x,b.z)}
      legs[i]={a,b,foot,near,streets:ways(),road,bits,box,ferry:!!r?.ferry,metres:l?r.metres+Math.hypot(a.x-l[0][0],a.z-l[0][1])+Math.hypot(b.x-l.at(-1)[0],b.z-l.at(-1)[1]):null}
      return
    }
  }
  const total=()=>W.whole(center(),points,points.map((_,i)=>i?legs[i]:track&&!partial?{metres:left()}:null))
  const all=()=>{const t=total();return (t.sure?'':'umbes ')+distanceText(t.metres)}
  // The way left along the streets, from where the player is on it.
  const left=()=>track.now.left+track.now.off+Math.hypot(track.points.at(-1)[0]-goal.x,track.points.at(-1)[1]-goal.z)
  // B1506: the same straight-line distance as the map's list, then the way's length (trip-rules.js goalText).
  const summary=()=>goal?goalText(goal.name,center(),goal,track&&!partial?left():null,ferry)+(points.length>1?' · kokku '+points.length+' punkti, '+all():''):''

  // Both maps: the way as a line, from the player on.
  function line(c,scale,large){
    if(!goal)return
    const q=center(),width=(large?6:9)/scale
    c.save();c.lineJoin=c.lineCap='round'
    // B2024: the ways after the first point, paler, those that reach into this map; the first one is drawn over them.
    if(points.length>1){
      const r=(large?700:300)/scale,at=large?w.map.at():q
      const some=legs.filter((l,i)=>l&&l.b===points[i]&&l.box[0]<at.x+r&&l.box[1]>at.x-r&&l.box[2]<at.z+r&&l.box[3]>at.z-r)
      c.strokeStyle='#10253699';c.lineWidth=width*1.5;for(const l of some)c.stroke(l.road)
      c.strokeStyle='#8fc1ff';c.lineWidth=width*.8;for(const l of some)c.stroke(l.road)
      c.setLineDash([width*1.6,width*1.9]);c.lineWidth=width*.7;for(const l of some)c.stroke(l.bits);c.setLineDash([])
    }
    const draw=(color,w)=>{
      c.strokeStyle=color;c.lineWidth=w
      if(track){
        const {i,x,z}=track.now,rest=track.points
        c.beginPath();c.moveTo(x,z);for(let k=i+1;k<rest.length;k++)c.lineTo(rest[k][0],rest[k][1]);c.stroke()
      }
    }
    draw('#10253699',width*1.7);draw(blue,width)
    // Off the roads the way is a guess: dashed straight lines.
    c.setLineDash([width*1.6,width*1.9]);c.lineWidth=width*.7;c.strokeStyle=blue;c.beginPath()
    if(track){
      const {x,z}=track.now,[u,v]=track.points.at(-1)
      if(Math.hypot(q.x-x,q.z-z)>8){c.moveTo(q.x,q.z);c.lineTo(x,z)}
      if(Math.hypot(u-goal.x,v-goal.z)>8){c.moveTo(u,v);c.lineTo(goal.x,goal.z)}
    }else{c.moveTo(q.x,q.z);c.lineTo(goal.x,goal.z)}
    c.stroke();c.restore()
  }
  // Job, shop and sight badges on both maps; other kinds have markers of their own.
  // B2024: a story's start is on the small map from 300 m on. Far out on the big map a badge needs room of its own.
  const inSight=new Set(),front=[]
  const stories=(c,large)=>{for(const [u,v,s] of front)badge(c,u,v,'story',large?9:11,s)}
  function badges(c,X,Y,large,x,z,scale=4){
    const names=[],placed=[],tight=large&&scale<.6
    if(large)inSight.clear();front.length=0
    for(const s of known())if(s.badge!==false&&(large||s.always||Math.hypot(s.x-x,s.z-z)<(s.kind==='story'?300:90))){
      const u=X(s.x,s.z),v=Y(s.x,s.z)
      if(tight){if(u<-20||v<-20||u>980||v>740||placed.some(([a,b])=>Math.abs(a-u)<20&&Math.abs(b-v)<20))continue;placed.push([u,v])}
      if(large)inSight.add(s.mission)
      if(s.kind==='story')front.push([u,v,s]);else badge(c,u,v,s.kind,large?9:11,s)
      if(!large||s.found===false)continue // its card tells more; a name in ten places tells nothing
      c.font='900 16px DM'
      const wide=c.measureText(s.name).width,at=[[16,0],[-16-wide,0],[16,20],[16,-20],[-16-wide,20],[-16-wide,-20]].find(([a,b])=>!names.some(([m,n,o])=>u+a<m+o&&u+a+wide>m&&Math.abs(v+b-n)<19))
      if(at){names.push([u+at[0],v+at[1],wide]);label(c,s.name,u+at[0],v+at[1]+5)}
    }
  }
  // The whole country, kept as a picture until the view changes.
  const sheet=document.createElement('canvas');let drawn=''
  function ground(W,H,x,z,scale){
    const key=[W,H,x.toFixed(),z.toFixed(),scale.toFixed(6),!!data].join()
    if(key===drawn)return sheet
    drawn=key;sheet.width=W;sheet.height=H
    const c=sheet.getContext('2d');c.fillStyle='#3d86a3';c.fillRect(0,0,W,H)
    if(!data)return sheet
    c.save();c.translate(W/2-x*scale,H/2-z*scale);c.scale(scale,scale);c.lineJoin='round'
    c.beginPath();for(const s of data.shapes)s.forEach(([u,v],i)=>i?c.lineTo(u,v):c.moveTo(u,v))
    c.fillStyle='#86a77f';c.fill();c.strokeStyle='#6f9069';c.lineWidth=1.2/scale;c.stroke()
    const a=x-W/2/scale,b=x+W/2/scale,d=z-H/2/scale,e=z+H/2/scale
    for(const k of [3,4,2,1,0]){
      if(k===3&&scale<.006)continue
      const [color,width]=roadInk[k];c.beginPath()
      for(const o of net.edges)if(o.c===k&&!(Math.max(o.line[0][0],o.line.at(-1)[0])<a-9000||Math.min(o.line[0][0],o.line.at(-1)[0])>b+9000||Math.max(o.line[0][1],o.line.at(-1)[1])<d-9000||Math.min(o.line[0][1],o.line.at(-1)[1])>e+9000))
        o.line.forEach(([u,v],i)=>i?c.lineTo(u,v):c.moveTo(u,v))
      c.setLineDash(k===4?[6/scale,5/scale]:[])
      c.strokeStyle=color;c.lineWidth=width*(scale>.03?1.8:1)/scale;c.stroke()
    }
    c.restore();return sheet
  }
  // B1882: the country's roads within r metres of x,z on a small map far out, where no streets are bundled.
  function roads(c,x,z,r,least){
    if(!net)return load()
    const by=line=>{let a=1e9,b=-1e9,d=1e9,e=-1e9;for(const [u,v] of line){a=Math.min(a,u);b=Math.max(b,u);d=Math.min(d,v);e=Math.max(e,v)}return [a,b,d,e]}
    c.beginPath()
    for(const o of net.edges)if(o.c<4){
      const [a,b,d,e]=o.box??=by(o.line)
      if(a<x+r&&b>x-r&&d<z+r&&e>z-r)o.line.forEach(([u,v],i)=>i?c.lineTo(u,v):c.moveTo(u,v))
    }
    c.lineWidth=Math.max(least,10);c.stroke()
  }
  function country(c,{X,Z,x,z,scale,W,H}){
    load();c.drawImage(ground(W,H,x,z,scale),0,0)
    c.save();c.translate(W/2-x*scale,H/2-z*scale);c.scale(scale,scale);line(c,scale,true);c.restore()
    if(!data){label(c,loading?'Laen Eesti kaarti…':'Eesti kaarti ei saanud laadida',30,H/2,20);return}
    // Names and badges where there is room: the destination, towns by size, then the rest.
    const taken=[],free=(u,v,w,h)=>u>-w&&u<W&&v>0&&v<H&&!taken.some(([a,b,m,n])=>u<a+m&&u+w>a&&v<b+n&&v+h>b)
    for(const t of nation){
      if(t.kind!=='town')break
      const u=X(t.x),v=Z(t.z);c.font='900 16px DM';const wide=c.measureText(t.name).width+20
      if(t.name!==goal?.name&&!free(u-6,v-11,wide,22))continue
      taken.push([u-6,v-11,wide,22]);c.fillStyle='#fff';c.strokeStyle='#152033';c.lineWidth=3
      c.beginPath();c.arc(u,v,t.people>40000?7:5,0,Math.PI*2);c.fill();c.stroke();label(c,t.name,u+11,v+5)
    }
    inSight.clear()
    for(const s of known()){
      const u=X(s.x),v=Z(s.z)
      if(!free(u-11,v-11,22,22))continue
      taken.push([u-11,v-11,22,22]);inSight.add(s.mission);badge(c,u,v,s.kind,8,s)
      c.font='900 14px DM';const wide=c.measureText(s.name).width
      if(scale>.015&&s.found!==false&&free(u+12,v-10,wide,20)){taken.push([u+12,v-10,wide,20]);label(c,s.name,u+14,v+5,14)}
    }
    // B1442: the shops from the map's data (server/shops.json.gz) as small squares of the shops' colour.
    if(scale>.02)for(const s of nation)if(s.kind==='place'||s.small){
      const u=X(s.x),v=Z(s.z)
      if(free(u-3,v-3,6,6)){
        c.fillStyle=kinds[s.kind][1];c.strokeStyle='#152033';c.lineWidth=1.5;c.beginPath()
        if(s.small)c.rect(u-3,v-3,6,6);else c.arc(u,v,3.5,0,Math.PI*2)
        c.fill();c.stroke()
      }
    }
  }
  // A place far away has no street loaded: the city's own word for that is „Eesti“.
  const streetAt=(x,z)=>{const s=town.street?.(x,z);return s==='Eesti'?'':s}
  // A tap on the map takes the named place under it, or the spot itself.
  function under(x,z,scale){
    const near=Math.min(16/scale,6000);let best=null,range=near
    const far=scale<.2
    for(const s of [...known(),...nation]){
      if((s.kind==='place'||s.small)&&scale<.02||s.kind==='story'&&!inSight.has(s.mission))continue
      const d=Math.hypot(s.x-x,s.z-z)*(s.kind==='town'&&far?.5:1);if(d<range){range=d;best=s}
    }
    return best||{kind:'place',name:streetAt(x,z)||'Valitud koht',x,z,reach:25}
  }
  // more: one more point (Ctrl, L or R1) also when the button „Lisa punkt“ is not down. A story's start tells of itself first.
  function tap(x,z,scale,more=adding){
    const spot=under(x,z,scale);adding_=more
    if(spot.kind==='story')return tell(spot)
    tell(null);place(spot,more)
  }

  const plainSpot=s=>s.kind==='story'?{...s,kind:'place'}:s
  // The bar over the big map: search, one chip for each kind, and the chosen way.
  const input=$('tripSearch'),results=$('tripResults'),chips=$('tripKinds'),info=$('tripInfo'),remove=$('tripClear')
  const add=$('tripAdd'),back=$('tripUndo'),row=$('tripPoints'),edit=$('tripEdit'),about=$('tripCard')
  let adding=false,adding_=false,chosen=null,told=null,word='',until=0
  const say=text=>{word=text;until=performance.now()+3000}
  const button=(text,fn,title)=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;if(title){b.title=title;b.setAttribute('aria-label',title)}return b}
  // B2024: two points or more stand in a row under the map. A tap on one (here or on the map) opens what can be done with it.
  function pick(q){chosen=chosen===q?null:q;strip()}
  function strip(){
    if(!points.includes(chosen))chosen=null
    const many=points.length>1
    if(!points.length)adding=false
    row.hidden=!many;edit.hidden=!many||!chosen
    if(many){
      const had=[...row.children].indexOf(document.activeElement)
      row.replaceChildren(...points.map((q,i)=>{
        const b=button('',()=>pick(q),i+1+'. '+q.name),n=document.createElement('i');n.textContent=i+1
        b.append(n,q.name);b.setAttribute('aria-pressed',q===chosen);return b
      }))
      if(had>=0)row.children[Math.min(had,points.length-1)].focus()
      row.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'})
    }
    if(many&&chosen){
      const i=points.indexOf(chosen),[sooner,after,,name]=edit.children
      name.textContent=i+1+'. '+chosen.name;sooner.disabled=!i;after.disabled=i===points.length-1
    }
    add.setAttribute('aria-pressed',adding);add.lastChild.textContent=adding?'Valmis':'Lisa punkt'
    remove.textContent=many?'Eemalda kõik':'Eemalda sihtkoht'
  }
  const shift=d=>{const i=points.indexOf(chosen);change(W.move(points,i,i+d))}
  edit.append(button('◀ Varem',()=>shift(-1),'Varem teel'),button('Hiljem ▶',()=>shift(1),'Hiljem teel'),button('Eemalda',()=>{
    change(W.remove(points,points.indexOf(chosen)));(row.hidden?add:row.firstChild).focus()},'Eemalda punkt'),document.createElement('b'))
  add.onclick=()=>{adding=!adding;strip()}
  back.onclick=()=>{const l=undo;undo=null;put(l)}
  // A story's start: what it is, how long, for how many and what one gets, and the way there.
  function tell(spot){
    told=spot;const t=spot&&card(spot);about.hidden=!t
    if(!t)return about.replaceChildren()
    const el=(tag,text,cls)=>{const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e},acts=el('div','','acts')
    if(t.go)acts.append(button(adding_&&points.length?'Lisa teele':'Näita teed',()=>{place(told,adding_);tell(null);fit()}))
    acts.append(button('Sulge',()=>tell(null)))
    about.replaceChildren(...[el('b',t.name),t.state&&el('em',t.state),el('p',t.line),el('small',t.facts.join(' · ')),el('small','Saad: '+t.gets),acts].filter(Boolean))
    if(document.body.classList.contains('padmenu'))acts.firstChild.focus()
  }
  let shown=null
  function offer(list){
    const q=center();results.replaceChildren()
    for(const s of list){
      const b=document.createElement('button'),mark=document.createElement('i'),far=document.createElement('small')
      mark.textContent=s.kind==='story'&&s.found?'✦':kinds[s.kind][0];mark.style.background=kinds[s.kind][1];mark.style.color=kinds[s.kind][3]||'';far.textContent=farText(q,s)
      b.spot=s;b.append(mark,s.rumour||s.name,far);b.onclick=()=>{
        if(s.kind==='story'){adding_=adding;w.map.view(s.x,s.z,Math.max(.6,w.map.at().zoom));tell(s)}else{tell(null);place(s,adding);fit()}
        offer([]);input.value='';shown=null;mark_()}
      if(s.done)b.className='done'
      results.append(b)
    }
    results.hidden=!list.length
  }
  const mark_=()=>{for(const b of chips.children)b.setAttribute('aria-pressed',b.dataset.kind===shown)}
  for(const [kind,[text,color,name,ink]] of Object.entries(kinds))if(kind!=='place'){
    const b=document.createElement('button'),i=document.createElement('i');b.dataset.kind=kind;i.textContent=text;i.style.background=color;i.style.color=ink||''
    b.append(i,name);b.onclick=async()=>{
      shown=shown===kind?null:kind;mark_();input.value=''
      tell(null)
      if(!shown)return offer([])
      await load();const q=center()
      if(shown===kind)offer([...known(),...nation].filter(s=>s.kind===kind).sort((a,b)=>gap(a,q)-gap(b,q)).slice(0,60))
      if(shown===kind&&kind==='story'&&!results.children.length)say('Praegu ei ole ühtegi avatud lugu')
    };chips.append(b)
  }
  mark_()
  input.onfocus=()=>load()
  // B1909: the names on the map; of the hundreds of cash machines, called alike, only the six nearest, nearest first.
  function named(text){
    const q=center(),atms=nation.filter(s=>s.kind==='atm').sort((a,b)=>gap(a,q)-gap(b,q)).slice(0,6)
    const found=find([...known().filter(s=>s.found!==false),...nation.filter(s=>s.kind!=='atm'),...atms],text,12),near=atms.filter(s=>found.includes(s))
    let k=0
    return found.map(s=>atms.includes(s)?near[k++]:s)
  }
  // B1530: addresses too, from the server's street index with OSM house numbers (B1460 address-search.js):
  // a house, a street or a town, with the town or the distance to it. Asked for once typing pauses.
  let typed=0,addresses
  async function lookup(text){
    const me=++typed,q=center()
    if(plainText(text).length<3)return
    await new Promise(r=>setTimeout(r,250))
    if(me!==typed)return
    try{
      const list=await fetch('/address?q='+encodeURIComponent(text)+'&x='+Math.round(q.x)+'&z='+Math.round(q.z)).then(r=>r.ok?r.json():[])
      if(me!==typed)return
      addresses=list.filter(a=>a.kind==='house'||a.kind==='street').slice(0,5)
        .map(a=>({kind:'place',name:a.name+(a.town?', '+a.town:''),x:a.x,z:a.z,reach:25,address:true,note:a.note}))
      offer([...addresses,...named(text)].slice(0,14))
    }catch{}
  }
  input.oninput=async()=>{shown=null;mark_();addresses=[];await load();offer(named(input.value));lookup(input.value)}
  // Typing must neither move the player nor zoom the map.
  input.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();results.firstChild?.click()}}
  remove.onclick=()=>clear()
  $('tripAll').onclick=()=>{load();w.map.view(55000,112000,.0025)}
  function fit(){
    const q=center(),xs=[q.x,...points.map(o=>o.x)],zs=[q.z,...points.map(o=>o.z)],mid=l=>(Math.min(...l)+Math.max(...l))/2,wide=l=>Math.max(...l)-Math.min(...l)||1
    const scale=Math.max(.0025,Math.min(4,700/wide(xs),380/wide(zs)))
    // A little lower than the middle, because the bar covers the map's lower edge.
    w.map.view(mid(xs),mid(zs)+50/scale,scale)
  }

  // The points kept over a reload; the way is worked out once the player stands in the city (update).
  try{points=W.decode(sessionStorage.getItem(W.store),kinds);for(const q of points)own.add(q);goal=points[0]||null}catch{}
  strip()

  const api={
    // B2024: the points in turn (goal is the first), who wants to hear of a change, and what the map does with them.
    get points(){return points},changed,get legs(){return legs},get held(){return held},get chosen(){return chosen},total,letGo,swap,pick,
    add(spot){place(spot,true)},
    move:(i,to)=>change(W.move(points,i,to)),remove:i=>change(W.remove(points,i)),
    // A point dragged on the map: held at x,z, then put down on the place under it.
    hold(i,x,z){held=points[i]?{i,x,z}:null},
    release(scale){const h=held;held=null;if(h&&points[h.i])change(W.replace(points,h.i,plainSpot(under(h.x,h.z,scale))),true)},
    unhold(){held=null},
    get goal(){return goal},get route(){return track},get pin(){return goal},get partial(){return partial},get data(){return data},
    get scale(){return stepScale(step)},
    zoom(d){
      const next=stepped(step,d);if(next===step)return
      step=next;try{localStorage.setItem('minimap',step)}catch{}
    },
    load,choose,clear,tap:(x,z,scale,more)=>tap(x,z,scale,adding||!!more),line,badges,stories,country,roads,way,loaded,
    // B948: an ordered taxi's ride is the line on the map, followed from where the taxi is.
    show(points){const q=center();track=follow(points);planned={x:q.x,z:q.z,foot:walking()};lost=0;ferry=partial=false},
    status:()=>goal?points.length>1?'Järgmine · '+goal.name+' · '+farText(center(),goal)+' · kokku '+points.length+' punkti, '+all():'Sihtkoht · '+summary():'',
    open(){load();adding=false;chosen=null;held=null;word='';tell(null);strip();offer([]);input.value='';shown=null;mark_()},
    // Every frame while the big map is open: the list's distances follow the player, who may be riding.
    panel(){
      later()
      const text=performance.now()<until?word:adding?'Puuduta järgmist kohta · '+points.length+'/'+W.most:goal?summary():'Vali linn, koht või puuduta kaarti'
      if(info.textContent!==text)info.textContent=text
      remove.hidden=!goal;add.hidden=!goal;add.disabled=!adding&&points.length>=W.most;back.hidden=!undo||adding
      if(results.hidden)return
      const q=center()
      for(const b of results.children){const text=b.spot&&farText(q,b.spot);if(text&&b.lastChild.textContent!==text)b.lastChild.textContent=text}
    },
    knit, // every frame
    // A few times a second in the city: progress, arrival and a new way when the old one is left.
    update(dt){
      if(!goal||w.game)return
      if((!planned||!track&&!partial)&&!seek){if(ready())seek=first()} // B1982: in steps standing still too: one carried along has no speed of his own, and all of it at once took 175 ms on a console
      if(!planned)return
      later()
      const q=center(),speed=Math.abs(w.p.speed||0)
      // A taxi ride keeps its own line to the end: it only moves along it.
      const now=track?.at(q);lost=now&&now.off>45?lost+dt:0
      if(w.taxi?.riding)return
      const end=track?.points.at(-1),last=points.length<2
      if(W.passed({goal,at:q,speed,last,now:partial?null:now,tail:end?Math.hypot(end[0]-goal.x,end[1]-goal.z):Infinity})){
        if(last)return clear('Kohal · '+goal.name)
        toast('Läbitud · '+goal.name+' · edasi '+points[1].name);undo=null
        return put(points.slice(1))
      }
      const moved=gap(q,planned)
      if(lost>1.5&&moved>30||moved>250||partial&&net&&moved>60||planned.foot!==walking())if(!seek&&ready())seek=routing()
    },
  }
  return api
}
