// B904: pick a destination anywhere in Estonia and follow the way there on both maps.
// The search is in trip-rules.js, the known places in spots.js, the hooks in city-trip.js.
import {network,wayTo,walks,joined,follow,find,goalText,stepScale,stepped,unpack} from './trip-rules.js'
import {straight,farText} from './distance-rules.js'
import {kinds,spots} from './spots.js'
import {graph} from './taxi.js'
import {plain as plainText} from './address-search.js'
import {banks,atmName} from './bank-rules.js'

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
export function badge(c,u,v,kind,r=9){
  const [text,fill]=kinds[kind]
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

// host: w, town (the city's tiles), plugins, toast, center() of the map.
export function trips({w,town,plugins,toast,center}){
  let data,net,loading,failed=0,goal=null,track=null,ferry=false,partial=false,planned=null,lost=0,step=0
  try{step=stepped(+localStorage.getItem('minimap')||0,0)}catch{}
  const known=()=>spots(plugins)
  let nation=[]
  function load(){
    if(data||loading||performance.now()<failed)return loading
    return loading=countryData().then(d=>{
      net=network(d);d.shapes=d.land.map(unpack)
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
      if(!goal||w.taxi?.riding)return
      route();w.taxi?.set(goal.x,goal.z,center())
    }).catch(()=>{asked=''})
  }
  const within=([x,z])=>wide.ways.length>0&&Math.max(Math.abs(x/300-wide.i),Math.abs(z/300-wide.j))<3.3
  // Joined into one graph, which is kept until a tile's streets change.
  let made
  function ways(){
    const parts=[...[...town.tiles.values()].map(t=>t.ways),wide.ways]
    if(made?.parts.length!==parts.length||parts.some((q,i)=>q!==made.parts[i]))made={parts,graph:graph(parts.flat())}
    return made
  }
  const loaded=([x,z])=>!!town.current(x,z)?.ways.length||within([x,z])
  const way=(from,to)=>wayTo({streets:ways().graph,net,loaded},{x:from.x,z:from.z},to)
  // On foot the way is the shortest one: footpaths count and one-way streets do not.
  const walking=()=>w.p.room==='city'&&!w.p.ride&&!w.p.seat
  function walk(from,to){
    const all=ways()
    if(!all.foot){const open=walks(all.parts.flat());all.foot=joined(graph(open,.5));all.roads=graph(open)}
    return wayTo({streets:all.foot,roads:all.roads,net,loaded,foot:true},{x:from.x,z:from.z},to)
  }
  function route(){
    const at=center();widen(at);planned={x:at.x,z:at.z,foot:walking()};lost=0;track=null;ferry=partial=false
    const r=(planned.foot?walk:way)(at,goal)
    if(r?.wait)load()
    if(!r?.points){partial=true;return}
    ferry=r.ferry;track=follow(r.points)
  }
  function choose(spot){
    goal={reach:spot.kind==='town'?120:spot.kind==='place'?45:22,...spot};route();w.taxi?.set(goal.x,goal.z,center())
  }
  function clear(note){goal=null;track=null;w.taxi?.unset?.();if(note)toast(note)}
  // The way left along the streets, from where the player is on it.
  const left=()=>track.now.left+track.now.off+Math.hypot(track.points.at(-1)[0]-goal.x,track.points.at(-1)[1]-goal.z)
  // B1506: the same straight-line distance as the map's list, then the way's length (trip-rules.js goalText).
  const summary=()=>goal?goalText(goal.name,center(),goal,track&&!partial?left():null,ferry):''

  // Both maps: the way as a line, from the player on.
  function line(c,scale,large){
    if(!goal)return
    const q=center(),width=(large?6:9)/scale
    c.save();c.lineJoin=c.lineCap='round'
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
  function badges(c,X,Y,large,x,z){
    const names=[]
    for(const s of known())if(s.badge!==false&&(large||s.always||Math.hypot(s.x-x,s.z-z)<90)){
      const u=X(s.x,s.z),v=Y(s.x,s.z);badge(c,u,v,s.kind,large?9:11)
      if(!large)continue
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
    for(const s of known()){
      const u=X(s.x),v=Z(s.z)
      if(!free(u-11,v-11,22,22))continue
      taken.push([u-11,v-11,22,22]);badge(c,u,v,s.kind,8)
      c.font='900 14px DM';const wide=c.measureText(s.name).width
      if(scale>.015&&free(u+12,v-10,wide,20)){taken.push([u+12,v-10,wide,20]);label(c,s.name,u+14,v+5,14)}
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
  // A tap on the map takes the named place under it, or the spot itself.
  function tap(x,z,scale){
    const near=Math.min(16/scale,6000);let best=null,range=near
    const far=scale<.2
    for(const s of [...known(),...nation]){
      if((s.kind==='place'||s.small)&&scale<.02)continue
      const d=Math.hypot(s.x-x,s.z-z)*(s.kind==='town'&&far?.5:1);if(d<range){range=d;best=s}
    }
    choose(best||{kind:'place',name:town.street?.(x,z)||'Valitud koht',x,z,reach:25})
  }

  // The bar over the big map: search, one chip for each kind, and the chosen way.
  const input=$('tripSearch'),results=$('tripResults'),chips=$('tripKinds'),info=$('tripInfo'),remove=$('tripClear')
  let shown=null
  function offer(list){
    const q=center();results.replaceChildren()
    for(const s of list){
      const b=document.createElement('button'),mark=document.createElement('i'),far=document.createElement('small')
      mark.textContent=kinds[s.kind][0];mark.style.background=kinds[s.kind][1];mark.style.color=kinds[s.kind][3]||'';far.textContent=farText(q,s)
      b.spot=s;b.append(mark,s.name,far);b.onclick=()=>{choose(s);fit();offer([]);input.value='';shown=null;mark_()};results.append(b)
    }
    results.hidden=!list.length
  }
  const mark_=()=>{for(const b of chips.children)b.setAttribute('aria-pressed',b.dataset.kind===shown)}
  for(const [kind,[text,color,name,ink]] of Object.entries(kinds))if(kind!=='place'){
    const b=document.createElement('button'),i=document.createElement('i');b.dataset.kind=kind;i.textContent=text;i.style.background=color;i.style.color=ink||''
    b.append(i,name);b.onclick=async()=>{
      shown=shown===kind?null:kind;mark_();input.value=''
      if(!shown)return offer([])
      await load();const q=center()
      if(shown===kind)offer([...known(),...nation].filter(s=>s.kind===kind).sort((a,b)=>gap(a,q)-gap(b,q)).slice(0,60))
    };chips.append(b)
  }
  mark_()
  input.onfocus=()=>load()
  // B1909: the names on the map; of the hundreds of cash machines, called alike, only the six nearest, nearest first.
  function named(text){
    const q=center(),atms=nation.filter(s=>s.kind==='atm').sort((a,b)=>gap(a,q)-gap(b,q)).slice(0,6)
    const found=find([...known(),...nation.filter(s=>s.kind!=='atm'),...atms],text,12),near=atms.filter(s=>found.includes(s))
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
    const q=center(),scale=Math.max(.0025,Math.min(4,700/(Math.abs(goal.x-q.x)||1),380/(Math.abs(goal.z-q.z)||1)))
    // A little lower than the middle, because the bar covers the map's lower edge.
    w.map.view((goal.x+q.x)/2,(goal.z+q.z)/2+50/scale,scale)
  }

  const api={
    get goal(){return goal},get route(){return track},get pin(){return goal},get partial(){return partial},get data(){return data},
    get scale(){return stepScale(step)},
    zoom(d){
      const next=stepped(step,d);if(next===step)return
      step=next;try{localStorage.setItem('minimap',step)}catch{}
    },
    load,choose,clear,tap,line,badges,country,roads,way,loaded,
    // B948: an ordered taxi's ride is the line on the map, followed from where the taxi is.
    show(points){const q=center();track=follow(points);planned={x:q.x,z:q.z,foot:walking()};lost=0;ferry=partial=false},
    status:()=>goal?'Sihtkoht · '+summary():'',
    open(){load();offer([]);input.value='';shown=null;mark_()},
    // Every frame while the big map is open: the list's distances follow the player, who may be riding.
    panel(){
      info.textContent=goal?summary():'Vali linn, koht või puuduta kaarti';remove.hidden=!goal
      if(results.hidden)return
      const q=center()
      for(const b of results.children){const text=b.spot&&farText(q,b.spot);if(text&&b.lastChild.textContent!==text)b.lastChild.textContent=text}
    },
    // A few times a second in the city: progress, arrival and a new way when the old one is left.
    update(dt){
      if(!goal||w.game)return
      const q=center(),speed=Math.abs(w.p.speed||0)
      // A taxi ride keeps its own line to the end: it only moves along it.
      const now=track?.at(q);lost=now&&now.off>45?lost+dt:0
      if(w.taxi?.riding)return
      if(gap(q,goal)<goal.reach&&speed<12)return clear('Kohal · '+goal.name)
      const moved=gap(q,planned)
      if(lost>1.5&&moved>30||moved>250||partial&&net&&moved>60||planned.foot!==walking())route()
    },
  }
  return api
}
