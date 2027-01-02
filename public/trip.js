// B904: pick a destination anywhere in Estonia and follow the way there on both maps.
// The search is in trip-rules.js, the known places in spots.js, the hooks in city-trip.js.
import {networking,wayTo,waying,walks,joining,follow,find,goalText,stepScale,stepped,unpack} from './trip-rules.js'
import {straight,farText,distanceText} from './distance-rules.js'
import {kinds,spots} from './spots.js'
import {graphing,holds} from './taxi.js'
import {begin,finish} from './build-steps.js'
import {sharer} from './picture-share.js'
import {cameraMark} from './sight-mark.js' // B2411
import {plain as plainText} from './address-search.js'
import {banks,atmName} from './bank-rules.js'
import * as W from './waypoints-rules.js'
import {starts,card} from './mission-starts.js'
import './mission-list.js'
import {layer as fetched} from './tile-pool.js'
import {bits} from './bit-by-bit.js'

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
const $=id=>document.getElementById(id),gap=straight,way0='#ffca28',casing='#172233'
// The streets of a layer about square i,j (300 m), as the way finder has them.
const roadsOf=async(layer,i,j)=>{
  const r=await fetched(layer,i,j);if(!r.ok)return []
  return bits(function*(pause){
    const ways=[]
    for(const row of r.data){
      if(pause())yield
      const line=[];for(let k=2;k<row.length;k+=2)line.push([row[k],row[k+1]])
      ways.push({width:row[0],oneway:!!row[1],line})
    }
    return ways
  })
}
export function badge(c,u,v,kind,r=9,s=null){
  const [text,fill]=kinds[kind]
  if(kind==='story')return banner(c,u,v,r,s)
  if(s?.photo)return cameraMark(c,u,v,r,s.taken) // B2411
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
    // B1982: read in a worker and put together a little in each picture: it was 10 ms and more of one on a console.
    roadsOf(layer,i,j).then(ways=>{
      wide={i,j,layer,ways}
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
    const q=center(),width=(large?7:9)/scale
    c.save();c.lineJoin=c.lineCap='round'
    // B2024: the ways after the first point, paler, those that reach into this map; the first one is drawn over them.
    if(points.length>1){
      const r=(large?Math.hypot(innerWidth,innerHeight)/2:300)/scale,at=large?w.map.at():q
      const some=legs.filter((l,i)=>l&&l.b===points[i]&&l.box[0]<at.x+r&&l.box[1]>at.x-r&&l.box[2]<at.z+r&&l.box[3]>at.z-r)
      c.strokeStyle=casing;c.lineWidth=width*1.4;for(const l of some)c.stroke(l.road)
      c.strokeStyle='#c3cede';c.lineWidth=width*.6;for(const l of some)c.stroke(l.road)
      c.setLineDash([width*1.6,width*1.9]);c.lineWidth=width*.7;for(const l of some)c.stroke(l.bits);c.setLineDash([])
    }
    const draw=(color,w)=>{
      c.strokeStyle=color;c.lineWidth=w
      if(track){
        const {i,x,z}=track.now,rest=track.points
        c.beginPath();c.moveTo(x,z);for(let k=i+1;k<rest.length;k++)c.lineTo(rest[k][0],rest[k][1]);c.stroke()
      }
    }
    draw(casing,width*1.9);draw(way0,width)
    // Off the roads the way is a guess: dashed straight lines.
    c.setLineDash([width*1.6,width*1.9]);c.lineWidth=width*.7;c.strokeStyle=way0;c.beginPath()
    if(track){
      const {x,z}=track.now,[u,v]=track.points.at(-1)
      if(Math.hypot(q.x-x,q.z-z)>8){c.moveTo(q.x,q.z);c.lineTo(x,z)}
      if(Math.hypot(u-goal.x,v-goal.z)>8){c.moveTo(u,v);c.lineTo(goal.x,goal.z)}
    }else{c.moveTo(q.x,q.z);c.lineTo(goal.x,goal.z)}
    c.stroke();c.restore()
  }
  // Job, shop and sight badges on the small map; other kinds have markers of their own there. The big map's are big-map.js's.
  // B2024: a story's start is on it from 300 m on.
  const inSight=new Set(),front=[]
  const stories=c=>{for(const [u,v,s] of front)badge(c,u,v,'story',11,s)}
  function badges(c,X,Y,x,z){
    front.length=0
    for(const s of known())if(s.badge!==false&&(s.always||Math.hypot(s.x-x,s.z-z)<(s.kind==='story'?300:90))){
      const u=X(s.x,s.z),v=Y(s.x,s.z)
      if(s.kind==='story')front.push([u,v,s]);else badge(c,u,v,s.kind,11,s.photo?{photo:s.photo,taken:w.photos?.has(s.photo)}:s)
    }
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
  // A place far away has no street loaded: the city's own word for that is „Eesti“.
  const streetAt=(x,z)=>{const s=town.street?.(x,z);return s==='Eesti'?'':s}
  // A tap on the map takes the named place under it, or the spot itself.
  function under(x,z,scale,name){
    const near=Math.min(20/scale,12000);let best=null,range=near
    const far=scale<.2
    for(const s of [...known(),...nation]){
      if((s.kind==='place'||s.small)&&scale<.02||s.kind==='story'&&!inSight.has(s.mission)||!api.shows(s))continue
      const d=Math.hypot(s.x-x,s.z-z)*(s.kind==='town'&&far?.5:1);if(d<range){range=d;best=s}
    }
    return best||{kind:'place',name:name||streetAt(x,z)||'Valitud koht',x,z,reach:25}
  }
  // more: one more point (Ctrl, L or R1) also when the button „Lisa punkt“ is not down. A story's start tells of itself first.
  function tap(x,z,scale,more=adding,name=''){ // name: of the sign the pad's cross rests on (B2428)
    const spot=under(x,z,scale,name);adding_=more;shut()
    if(spot.kind==='story'){tell(spot);return w.map.show(spot,spot.story?known().filter(s=>s.story?.key===spot.story.key):[spot])}
    tell(null);place(spot,more)
  }

  const plainSpot=s=>s.kind==='story'?{...s,kind:'place'}:s
  // On the big map: the way that is chosen, and the search. Its list opens with the kinds of places; one of them lists its
  // nearest, and what is typed finds towns, places and addresses.
  const input=$('tripSearch'),results=$('tripResults'),chips=$('tripKinds'),info=$('tripInfo'),remove=$('tripClear')
  const add=$('tripAdd'),back=$('tripUndo'),row=$('tripPoints'),edit=$('tripEdit'),about=$('tripCard'),title=$('mapGoal')
  const find_=$('mapFind'),shut=()=>{find_.classList.remove('open');chips.hidden=true;offer([])}
  let adding=false,adding_=false,chosen=null,told=null,asIs='',word='',until=0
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
  // A story's start: what it is, which part of its story, how long, for how many and what one gets, what can be done with it from here
  // (B2418) and the way there. The same card for one chosen on the map and in the panel beside it (map-panel.js), which hears of it.
  const toldOf=[],starting=id=>known().find(s=>s.kind==='story'&&s.mission===id)
  function tell(spot,focus=false){
    const was=told?.mission,had=about.contains(document.activeElement)
    told=spot;const t=spot&&card(spot);about.hidden=!t;asIs=''
    if(t)drawCard(t);else about.replaceChildren()
    if(was!==spot?.mission)for(const fn of toldOf)fn(spot?.mission||'',had||focus)
    if(t&&(focus||document.body.classList.contains('padmenu')))about.querySelector('.acts button').focus()
  }
  // Drawn anew while it is open only when something of it has changed: being near by now, a mission begun by a mate.
  function drawCard(t){
    const more=adding_&&points.length,is=JSON.stringify([t,t.acts.map(a=>a[0]),more]);if(is===asIs)return
    asIs=is;const at=[...about.querySelectorAll('.acts button')].indexOf(document.activeElement)
    const el=(tag,text,cls)=>{const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e},acts=el('div','','acts')
    for(const [text,fn] of t.acts)acts.append(button(text,()=>{tell(null);fn()}))
    if(t.go)acts.append(button(more?'Lisa teele':'Näita teed',()=>{place(told,adding_);tell(null);fit()}))
    acts.append(button('Sulge',()=>tell(null,true)))
    about.replaceChildren(...[el('b',t.name),t.state&&el('em',t.state),t.of&&el('small',t.of),el('p',t.line),el('small',t.facts.join(' · ')),el('small','Saad: '+t.gets),t.why&&el('small',t.why,'why'),acts].filter(Boolean))
    if(at>=0)acts.children[Math.min(at,acts.children.length-1)].focus()
  }
  // One chosen by its id: the map goes there.
  function start(id,focus=false){
    const s=starting(id);if(!s)return false
    adding_=adding;shut();tell(s,focus);w.map.see(s,Math.max(.6,w.map.at().zoom));return true
  }
  let shown=null
  function offer(list){
    const q=center();results.replaceChildren()
    for(const s of list){
      const b=document.createElement('button'),mark=document.createElement('i'),far=document.createElement('small')
      mark.textContent=s.kind==='story'&&s.found?'✦':kinds[s.kind][0];far.textContent=farText(q,s)
      b.spot=s;b.append(mark,s.rumour||s.name,far);b.onclick=()=>{
        if(s.kind==='story')start(s.mission);else{tell(null);place(s,adding);fit()}
        input.value='';shown=null;mark_();shut();$('big').focus({preventScroll:true})}
      if(s.done)b.className='done'
      results.append(b)
    }
    results.hidden=!list.length
  }
  const mark_=()=>{for(const b of chips.children)b.setAttribute('aria-pressed',b.dataset.kind===shown)}
  for(const [kind,[text,,name]] of Object.entries(kinds))if(kind!=='place'){
    const b=document.createElement('button'),i=document.createElement('i');b.dataset.kind=kind;i.textContent=text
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
  input.onfocus=()=>{load();find_.classList.add('open');chips.hidden=!!input.value}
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
  input.oninput=async()=>{shown=null;mark_();find_.classList.add('open');chips.hidden=!!input.value;addresses=[];await load();offer(named(input.value));lookup(input.value)}
  // Typing must neither move the player nor zoom the map.
  input.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();results.firstChild?.click()}}
  remove.onclick=()=>clear()
  $('tripAll').onclick=()=>{load();w.map.fit([{x:-135000,z:-20000},{x:210000,z:235000}])}
  const fit=()=>w.map.fit(points)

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
    // B2162: all there is to show on the big map; it says which kinds are switched on (shows) and which stories stand there (sight).
    known,get nation(){return nation},sight:inSight,shows:()=>true,shut,
    // B2418: the start told of now and who hears of it; one chosen by its id, one only looked at, and a place led to from the panel.
    get told(){return told?.mission||''},toldOf,start,untell(focus){tell(null,focus)},peek(id){const s=starting(id);if(!s||told?.mission===id)return;tell(null);w.map.see(s,Math.max(.6,w.map.at().zoom))},
    lead(spot){tell(null);choose(spot);fit()},
    load,choose,clear,tap:(x,z,scale,more,name)=>tap(x,z,scale,adding||!!more,name),line,badges,stories,roads,way,loaded,
    // B948: an ordered taxi's ride is the line on the map, followed from where the taxi is.
    show(points){const q=center();track=follow(points);planned={x:q.x,z:q.z,foot:walking()};lost=0;ferry=partial=false},
    // B2429: for the small sign in the corner (way-chip.js): along the streets where the way is known.
    from:center,far:()=>goal?distanceText(track&&!partial?left():straight(center(),goal))+(points.length>1?' · 1/'+points.length:''):'',
    open(){load();adding=false;chosen=null;held=null;word='';tell(null);strip();offer([]);input.value='';shown=null;mark_();shut()},
    // Every frame while the big map is open: the list's distances follow the player, who may be riding.
    panel(){
      later()
      const text=performance.now()<until?word:adding?'Puuduta järgmist kohta · '+points.length+'/'+W.most:goal?summary().replace(goal.name+' · ',''):'Puuduta kohta või otsi'
      title.hidden=!goal;info.hidden=!goal&&!adding&&performance.now()>=until // B2435: with nothing to say the map is whole
      const name=goal?goal.name:'Kaart';if(title.textContent!==name){title.textContent=name;title.classList.toggle('goal',!!goal);title.classList.toggle('long',name.length>16)}
      if(info.textContent!==text)info.textContent=text
      if(told){const s=starting(told.mission);if(s){told=s;drawCard(card(s))}else tell(null)}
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
