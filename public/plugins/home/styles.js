// B2076: a home, or one room of it, furnished in a style: rules for what each room needs and where it goes, so that any home that is
// for sale, Korter 62 and a self-built house get a layout of their own. Pure and always the same for one home and style: the
// server makes the furniture of a home bought furnished with it, the page shows it and its price before (tests/styles.test.mjs).
//
// A room is furnished in groups: the kitchen's row along a wall, a sofa facing its television over a rug, a table with its chairs.
// A group is tried in many places, the best first; it stands where the rules of layout.js let every piece stand, no tall thing is
// before a window, and one can still walk from the door to every room and to what was there before (walk()).
import {catalog,room,fresh,limitOf,bounds,whyNot,facesOf,doorSpot,terraceOf,high,HIGH} from './layout.js'
import {rooms as lampsOf} from './ceiling.js'
import {countPaid,priceOf} from './price-rules.js'

// What each style takes for each purpose. A list: the first that fits, or, for pictures and toys, one after another.
export const homeStyles={
  pohja:{name:'Põhjamaine',words:'Hele kask, lina ja lambanahk',wall:'#eef0ec',floor:'wood',tint:'#d9bf98',
    fridge:'slimfridge',work:'worktop',stove:'stove',sink:'counter',hood:'hood',sofa:'linensofa',chair:'linenchair',coffee:'glass',tv:'lighttv',rug:'greyrug',lamp:'lamp',shelf:'whiteshelf',
    big:'birchdining',table:'birchtable',small:'cafe',seat:'birchchair',bed:'whitebed',single:'singlebed',night:'nightstand',wardrobe:'whitewardrobe',dresser:null,desk:'standdesk',deskchair:'officechair',
    pend:'paperlamp',curtain:'linencurtain',short:'whiteblind',bedrug:'sheepskin',kidrug:'roundrug',plants:['bigplant','plant','palm'],art:['mondaypicture','picture','skylinepicture'],over:['fruitbowl','mug'],onCoffee:['books','mug'],onWork:['breadbox','toaster'],onNight:['tablelamp','books'],onDesk:['laptop','mug'],
    kitchenWall:['wallshelf'],kids:['giraffe','beanbag'],extra:['rocker','speaker'],bath:['bathtub','sink','bigplant'],terrace:['lounger','parasoltable','lounger','cornflowers','juniper'],pets:'sleepcat'},
  klassika:{name:'Klassikaline',words:'Tume puit, käokell ja vanaema plüüsdiivan',wall:'#ead9b8',floor:'wood',tint:'#8a5a38',
    fridge:'retrofridge',work:'greentop',stove:'stove',sink:'greensink',hood:null,sofa:'floralsofa',chair:'rocker',coffee:'glass',tv:'retrotv',rug:'redrug',lamp:'lamp',shelf:'shelf',
    big:'dining',table:'table',small:'cafe',seat:'chair',bed:'quiltbed',single:'singlebed',night:'side',wardrobe:'wardrobe',dresser:'dresser',desk:'desk',deskchair:'chair',
    pend:'pendant',curtain:'linencurtain',short:'folkcurtain',bedrug:'ragrug',kidrug:'ragrug',plants:['plant','juniper'],art:['bogpicture','cuckoo','picture','kannel'],over:['samovar','sprats'],onCoffee:['books','mug'],onWork:['breadbox','pickles'],onNight:['tablelamp','books'],onDesk:['books'],
    kitchenWall:['spices','roosterclock'],kids:['bigbear','rocker'],extra:['fireplace','coatrack'],bath:['bathtub','sink','plant'],terrace:['swingbench','firepit','cornflowers','woodpile','gnome'],pets:'sleepcat'},
  toostus:{name:'Tööstuslik',words:'Betoon, must metall, vana nahk ja neoon',wall:'#8d9194',floor:'concrete',tint:'#74787b',
    fridge:'steelfridge',work:'blacktop',stove:'blackstove',sink:'blacksink',hood:'hood',sofa:'leathersofa',chair:'leatherchair',coffee:'glass',tv:'blacktv',rug:'greyrug',lamp:'lamp',shelf:'blackshelf',
    big:'blackdining',table:'blacktable',small:'cafe',seat:'blackchair',bed:'ironbed',single:'singlebed',night:'ironside',wardrobe:'blackwardrobe',dresser:'filecabinet',desk:'standdesk',deskchair:'officechair',
    pend:'blackpendant',curtain:'blackblind',short:'blackblind',bedrug:'greyrug',kidrug:'eggrug',plants:['bigplant','cactus'],art:['neon','wallscooter','skylinepicture','caseboard'],over:['fruitbowl','mug'],onCoffee:['books','mug'],onWork:['coffeemaker','toaster'],onNight:['lavalamp','books'],onDesk:['monitor','mug'],
    kitchenWall:['wallshelf'],kids:['arcade','beanbag'],extra:['speaker','arcade','filecabinet'],bath:['shower','sink','cactus'],terrace:['grill','lounger','flamingo','bigplant'],pets:null},
  luksus:{name:'Luksus',words:'Samet, kuld ja marmor',wall:'#e6dfe8',floor:'tile',tint:'#e6ddcf',
    fridge:'winefridge',work:'navytop',stove:'stove',sink:'navysink',hood:'hood',sofa:'velvetsofa',chair:'velvetchair',coffee:'boulder',tv:'fireplace',overTv:'walltv',rug:'grandrug',lamp:'lamp',shelf:'shelf',
    big:'marbledining',table:'marbledining',small:'cafe',seat:'velvetseat',bed:'canopybed',single:'bed',night:'goldside',wardrobe:'velvetwardrobe',dresser:'vanity',desk:'bossdesk',deskchair:'bosschair',
    pend:'chandelier',lowpend:'goldpendant',curtain:'velvetcurtain',short:'shortvelvet',bedrug:'sheepskin',kidrug:'roundrug',plants:['palm','bigplant'],art:['potatopicture','catpicture','mirror','bogpicture'],over:['samovar','fruitbowl'],onCoffee:['bonsai'],onWork:['fruitbowl','coffeemaker'],onNight:['tablelamp','books'],onDesk:['laptop'],
    kitchenWall:[],kids:['bigbear','giraffe'],extra:['piano','aquarium','globebar'],bath:['goldtub','sink','palm'],terrace:['hottub','lounger','fountain','palm','lounger'],pets:null}
}
export const styleIds=Object.keys(homeStyles)
export const isStyle=s=>typeof s==='string'&&Object.hasOwn(homeStyles,s)
// The pictures of the styles (dev/style-photos.mjs): for each class of home its rooms; tubapilt.webp of a style is the small one.
export const styleShots={peldik:['tuba','nurk'],keskmine:['elutuba','magamistuba','lastetuba'],luksus:['elutuba','magamistuba','terrass']}
export const stylePhoto=(style,cls,kind)=>'/styles/'+style+'-'+cls+'-'+kind+'.webp?'+photoStamp
export const stylePicture=style=>'/styles/'+style+'.webp?'+photoStamp
export const photoStamp='1' // a new number when the pictures are taken anew
export const roomNames={tuba:'Tuba',elutuba:'Elutuba ja köök',magamistuba:'Magamistuba',lastetuba:'Lastetuba',terrass:'Terrass',kontor:'Töönurk'}

// ---- The rooms: a home's own by its plan; one open room is shared out, so that it has a corner to sleep, to work and to live in.
export function zonesOf(rm=room){
  const list=(rm.plan?.zones||[]).filter(z=>z.kind!=='saun'&&z.kind!=='köögiNurk')
  if(list.length)return list
  const W=rm.width,D=rm.depth
  if(W*D<36||W<7)return [{kind:'tuba',x:0,z:0,w:W,d:D}]
  const b=Math.min(5,Math.max(3.4,Math.round(W*.8)/2)),h=Math.round(D*1.1)/2,x=W/2-b/2
  return [{kind:'magamistuba',x,z:-D/2+h/2,w:b,d:h,open:true},{kind:'elutuba',x:-b/2,z:0,w:W-b,d:D,open:true},{kind:'kontor',x,z:h/2,w:b,d:D-h,open:true}]
}
export const inZone=(o,z)=>Math.abs(o.x-z.x)<=z.w/2+.001&&Math.abs(o.z-z.z)<=z.d/2+.001
const tidy=v=>Math.round(v*1000)/1000||0,sign=r=>r<2?1:-1
const again=/plant|palm|juniper|cornflowers|lounger/ // what a long terrace may have twice
// The stretches of wall that belong to a room, and the rail of a terrace, along which one can put things too.
function sidesOf(rm,zone){
  const hut=rm.keep?.find(k=>k.sauna),out=[],x0=zone.x-zone.w/2,x1=zone.x+zone.w/2,z0=zone.z-zone.d/2,z1=zone.z+zone.d/2
  const faces=facesOf(rm).concat(zone.kind==='terrass'?[{r:0,at:-rm.depth/2,lo:-rm.width/2,hi:rm.width/2,rail:true}]:[])
  for(const f of faces){
    const side=f.r%2,[a,b]=side?[z0,z1]:[x0,x1],[c,d]=side?[x0,x1]:[z0,z1],front=f.at+sign(f.r)*.1
    if(front<c-.01||front>d+.01)continue
    let lo=Math.max(f.lo,a),hi=Math.min(f.hi,b)
    if(hut){ // not inside the sauna
      const [p,q,u,v]=side?[hut.x-hut.w/2,hut.x+hut.w/2,hut.z-hut.d/2,hut.z+hut.d/2]:[hut.z-hut.d/2,hut.z+hut.d/2,hut.x-hut.w/2,hut.x+hut.w/2]
      if(front>p&&front<q){if(u<=lo+.01)lo=Math.max(lo,v+.06);else if(v>=hi-.01)hi=Math.min(hi,u-.06)}
    }
    if(hi-lo>.3)out.push({...f,lo,hi})
  }
  return out
}
// ---- Can one walk? A grid over the home; what stands on the floor is swollen by the walker's girth.
const CELL=.2,GIRTH=.31
export function walk(items,rm,spots=[]){
  const W=rm.width/2,D=rm.depth/2,nx=Math.ceil(rm.width/CELL),nz=Math.ceil(rm.depth/CELL),shut=new Uint8Array(nx*nz)
  const bar=(x,z,w,d,by)=>{
    const a=Math.max(0,Math.ceil((x-w/2-by+W)/CELL-.5)),b=Math.min(nx-1,Math.floor((x+w/2+by+W)/CELL-.5)),c=Math.max(0,Math.ceil((z-d/2-by+D)/CELL-.5)),e=Math.min(nz-1,Math.floor((z+d/2+by+D)/CELL-.5))
    for(let i=a;i<=b;i++)for(let j=c;j<=e;j++)shut[j*nx+i]=1
  }
  for(const o of items){const c=catalog[o.t];if(c.at!=='floor'||c.flat||c.h<.12)continue;const q=bounds(o);bar(o.x,o.z,q.w,q.d,GIRTH)}
  for(const q of rm.walls||[])bar(q.x,q.z,q.w||.12,q.d||.12,GIRTH)
  const at=(x,z)=>{const i=Math.round((x+W)/CELL-.5),j=Math.round((z+D)/CELL-.5);return i<0||j<0||i>=nx||j>=nz?-1:j*nx+i}
  const seen=new Uint8Array(nx*nz),line=[at(rm.spawn.x,rm.spawn.z)];if(shut[line[0]])return false
  seen[line[0]]=1
  for(let n=0;n<line.length;n++){const c=line[n],i=c%nx;for(const [k,go] of [[c-1,i>0],[c+1,i<nx-1],[c-nx,true],[c+nx,true]])if(go&&k>=0&&k<nx*nz&&!shut[k]&&!seen[k]){seen[k]=1;line.push(k)}}
  const near=(x,z,by)=>{for(let u=-by;u<=by+.01;u+=CELL)for(let v=-by;v<=by+.01;v+=CELL){const k=at(x+u,z+v);if(k>=0&&seen[k])return true}return false}
  const door=doorSpot(items,rm)
  if(door===null||!near(door,D-.5,.2))return false
  for(const k of rm.keep||[])if(k.pass){const [a,b]=k.w===1&&!k.d<1&&rm.walls.some(q=>!q.w&&Math.abs(q.x-k.x)<.01)?[.5,0]:[0,.5];if(!near(k.x+a,k.z+b,0)||!near(k.x-a,k.z-b,0))return false}
  return spots.every(s=>near(s[0],s[1],.4))
}
// ---- Furnishing.
const tallFrom=1 // higher than this (a sill is at .9) nothing stands before a window or the glass wall
function shades(o,rm){
  const c=catalog[o.t];if(c.at!=='floor'||c.h<=tallFrom)return false
  const {w,d}=bounds(o)
  return facesOf(rm).some(f=>f.glass?Math.abs(o.z-f.at)-d/2<.7&&o.x+w/2>f.lo&&o.x-w/2<f.hi:f.holes?.some(([a,b])=>o.z-d/2<f.at+.8&&o.x+w/2>a-.03&&o.x-w/2<b+.03))
}
function furnisher(rm,items,seed){
  const spots=[],door=doorSpot(items,rm)??0,most=limitOf(rm)
  let roll=seed*7919%2147483647||1
  const dice=()=>(roll=roll*16807%2147483647)/2147483647
  // Before the front door there is room to come in: 1.2 m, and nobody sits with the back to it.
  const inDoor=o=>{const c=catalog[o.t];if(c.at!=='floor'||c.flat)return false;const {w,d}=bounds(o);return Math.abs(o.x-door)<w/2+.55&&o.z+d/2>rm.depth/2-1.25}
  // parts: [t, u along the wall, v out from it, turn (quarters, .5 is 45°), {y, opt, zone}] in the frame {r, at, u}: the wall at 0, its front +v.
  function build(frame,parts,zone){
    const q=frame.r*Math.PI/2,cs=Math.round(Math.cos(q)),sn=Math.round(Math.sin(q)),[X,Z]=frame.r%2?[frame.at,frame.u]:[frame.u,frame.at],made=[]
    for(const [t,u,v,turn=0,o={}] of parts){
      if(!t)continue
      const n=((Math.round((frame.r+turn)*6)%24)+24)%24,item={t,r:Math.floor(n/6),x:tidy(X+u*cs+v*sn),z:tidy(Z-u*sn+v*cs)}
      if(n%6)item.a=n%6
      if(o.y!==undefined)item.y=tidy(o.y)
      const all=[...items,...made],no=whyNot(item,all,rm)||(catalog[t].at!=='top'&&!inZone(item,zone)?'väljas':'')||(shades(item,rm)?'aken':'')||(inDoor(item)?'uks':'')||(catalog[t].at==='wall'&&item.r===2&&item.z>rm.depth/2-1&&item.y<2.15&&Math.abs(item.x-door)<catalog[t].w/2+.6?'uks':'')
      if(no){if(o.opt)continue;return null}
      made.push(item)
    }
    return items.length+made.length<=most?made:null
  }
  const spot=(frame,[u,v])=>{const q=frame.r*Math.PI/2,cs=Math.round(Math.cos(q)),sn=Math.round(Math.sin(q)),[X,Z]=frame.r%2?[frame.at,frame.u]:[frame.u,frame.at];return [X+u*cs+v*sn,Z-u*sn+v*cs]}
  // list: [{frame, parts, spots, score}]; the best that stands and leaves the ways free is put down. Returns it, or null.
  function best(list,zone){
    list.sort((a,b)=>b.score-a.score)
    let floods=0
    for(const c of list){
      const made=build(c.frame,c.parts,zone);if(!made?.length)continue
      const want=(c.spots||[]).map(s=>spot(c.frame,s))
      if(made.some(o=>catalog[o.t].at==='floor'&&!catalog[o.t].flat)){if(++floods>60)return null;if(!walk([...items,...made],rm,[...spots,...want]))continue}
      items.push(...made);spots.push(...want);return {...c,made}
    }
    return null
  }
  return {items,best,build,dice,spots,most}
}
const size=t=>catalog[t]
// Places along the walls of a room: the frame, how far u is from the ends, the wall.
function* along(sides,w,step=.25,ok=()=>true){
  for(const f of sides){
    if(f.hi-f.lo<w||!ok(f))continue
    const a=f.lo+w/2+.02,b=f.hi-w/2-.02,n=Math.max(1,Math.floor((b-a)/step))
    for(let i=0;i<=n;i++){const u=b>a?a+(b-a)*i/n:(a+b)/2;yield {f,frame:{r:f.r,at:f.at,u},u,end:Math.min(u-a,b-u),mid:Math.abs(u-(f.lo+f.hi)/2)}}
  }
}
const holeAt=(f,u,w)=>!!f.glass||!!f.holes?.some(([a,b])=>u+w/2>a-.03&&u-w/2<b+.03)
const worldOf=(f,u,v)=>f.r%2?[f.at+sign(f.r)*v,u]:[u,f.at+sign(f.r)*v]

// ---- The groups of each room.
function kitchen(F,S,zone,sides,rm,least=0){
  const wid=t=>size(t).w+.01,list=[],corner=rm.plan?.zones.find(z=>z.kind==='köögiNurk')
  const rows=[['fridge','work','stove','sink','work'],['fridge','work','stove','sink'],['fridge','stove','sink'],['fridge','stove','work']]
  rows.forEach((row,k)=>{if(k>=least)for(const flip of [false,true]){
    const ts=(flip?[...row].reverse():row).map(q=>S[q]),w=ts.reduce((s,t)=>s+wid(t),0)
    for(const p of along(sides,w,.25,f=>!f.glass&&!f.rail)){
      if(p.end>.3&&p.mid>.3)continue
      const parts=[],deep=Math.max(...ts.map(t=>size(t).d));let u=-w/2,works=0,stove=0
      for(const t of ts){
        const c=size(t),at=u+c.w/2
        // Kitchens differ in depth: the fronts are in one line, a gap behind is not seen.
        parts.push([t,at,deep>.6&&c.d<.6?c.d/2+.02:c.d/2+.02])
        if(t===S.work){const on=S.onWork[works++%S.onWork.length];if(on)parts.push([on,at,c.d/2+.02,0,{y:c.top,opt:true}])}
        if(t===S.stove){stove=at;if(S.hood)parts.push([S.hood,at,size(S.hood).d/2,0,{y:1.56,opt:true}])}
        u+=wid(t)
      }
      let h=0
      for(const t of S.kitchenWall)for(const [q,at] of parts.filter(q=>q[0]===S.work||q[0]===S.sink).map(q=>[q[0],q[1]]).slice(h++))parts.push([t,at,size(t).d/2,0,{y:1.5,opt:true,once:true}])
      const [x,z]=worldOf(p.f,p.u,.5)
      list.push({frame:p.frame,parts:once(parts),spots:[[stove,1.05]],score:-k*2.2+(p.f.r===0?2:0)-(p.f.front?3:0)-p.end+(corner?-Math.hypot(x-corner.x,z-corner.z)*.6:0)-(rm.spawn?Math.max(0,2-Math.hypot(x-rm.spawn.x,z-rm.spawn.z)):0)})
    }
  }})
  return F.best(list,zone)
}
// Of the small things on a wall only the first of a kind.
function once(parts){const had=new Set();return parts.filter(p=>!p[4]?.once||!had.has(p[0]+p[1])&&had.add(p[0]+p[1])).filter((p,i,l)=>!p[4]?.once||l.findIndex(q=>q[0]===p[0]&&q[4]?.once)===i)}

function sitting(F,S,zone,sides,rm,o={}){
  const list=[],tv=size(S.tv),sofa=size(S.sofa),coffee=size(S.coffee),rug=size(S.rug),chair=size(S.chair)
  for(const p of along(sides,tv.w,.25,f=>!f.glass&&!f.rail)){
    const deep=(p.f.r%2?zone.w:zone.d)-(rm.walls?.length?.12:0),wide=p.f.r%2?zone.d:zone.w
    if(holeAt(p.f,p.u,tv.w)&&tv.h>tallFrom)continue
    const back=deep-sofa.d/2-.1,ways=[...new Set([back<=4.2?back:0,3.6,3.2,2.8,2.4].filter(v=>v&&v<=back+.001&&v>=1.8))]
    for(const v of ways)for(const rich of [3,2,1,0])for(const m of rich===3?[1,-1]:[1]){
      const mid=(v-sofa.d/2+tv.d)/2+.12,parts=[[S.tv,0,tv.d/2+.02],[S.overTv,0,S.overTv?size(S.overTv).d/2:0,0,{y:1.5,opt:true}],[S.sofa,0,v,2]]
      const gap=v-sofa.d/2-tv.d
      if(rich){
        parts.push([S.rug,0,Math.max(tv.d+.1+rug.d/2,v-sofa.d/2-rug.d/2+.25),0,{opt:true}])
        if(gap>1.35){parts.push([S.coffee,0,v-sofa.d/2-.42-coffee.d/2]);S.onCoffee.forEach((t,i)=>parts.push([t,i?.35:-.3,v-sofa.d/2-.42-coffee.d/2,i?1:.5,{y:coffee.top,opt:true}]))}
      }
      if(rich>1)parts.push([S.lamp,-m*(sofa.w/2+.32),v+.1,2,{opt:true}])
      if(rich===3)parts.push([S.chair,m*(sofa.w/2+chair.w/2+.25),(v+tv.d)/2+.1,m>0?3-.5:1.5-.0,{}])
      const [x,z]=worldOf(p.f,p.u,v/2),far=F.stove?Math.hypot(x-F.stove[0],z-F.stove[1]):0
      list.push({frame:p.frame,parts,spots:[],score:rich*1.4+Math.min(far,5)*.35-Math.abs(v-2.9)*.5-p.mid*.25+(v===back?.7:0)-Math.abs(wide/2-0)*0-(p.f.front?1.2:0)-Math.hypot(x-zone.x,z-zone.z)*(o.small?0:.05)})
    }
  }
  const out=F.best(list,zone);if(out)return out
  // No room for all that: the sofa by the wall, a picture over it, a small table and a lamp beside.
  const n=size(S.night),art=S.art.find(t=>high(t)<1.15&&!F.items.some(q=>q.t===t))
  for(const [w,more] of [[sofa.w+1.1,[[S.night,sofa.w/2+n.w/2+.04,n.d/2+.02],[S.onNight[0],sofa.w/2+n.w/2+.04,n.d/2+.02,0,{y:n.top,opt:true}],[S.lamp,-sofa.w/2-.29,.28,0,{opt:true}]]],[sofa.w,[]]]){
    const got=single2(F,zone,sides,w,[[S.sofa,0,sofa.d/2+.02],art&&[art,0,size(art).d/2,0,{y:1.3,opt:true}],...more].filter(Boolean),[]);if(got)return got
  }
  const c=size(S.chair);return single2(F,zone,sides,c.w,[[S.chair,0,c.d/2+.1]],[])
}
function dining(F,S,zone,rm,area){
  const list=[],sets=[]
  const seat=size(S.seat),y=t=>size(t).top
  const long=(t,n,ends)=>{ // the table along u, chairs at both long sides
    const c=size(t),parts=[[t,0,0]],gap=c.d/2+seat.d/2+.06
    for(let i=0;i<n;i++){const u=(i-(n-1)/2)*Math.min(.78,c.w/n);parts.push([S.seat,u,-gap,0],[S.seat,u,gap,2])}
    if(ends)parts.push([S.seat,-c.w/2-seat.w/2-.06,0,1],[S.seat,c.w/2+seat.w/2+.06,0,3])
    S.over.forEach((q,i)=>parts.push([q,i?-.45:.1,i?.2:0,i,{y:y(t),opt:true}]))
    parts.push([S.pend==='chandelier'||S.pend==='paperlamp'?S.pend:S.pend,0,0,0,{opt:true}])
    return {parts,w:c.w+(ends?1.2:0),d:c.d+seat.d*2+.2,spots:[[0,gap+.75]]}
  }
  if(area>45)sets.push([long(S.big,3,true),6],[long(S.big,3,false),5])
  if(area>22)sets.push([long(S.big,2,false),3.6],[long(S.table,2,false),3])
  sets.push([long(S.table,1,false),1.6],[long(S.small,1,false),1])
  for(const [s,worth] of sets)for(const r of [0,1]){
    const [w,d]=r?[s.d,s.w]:[s.w,s.d],nx=Math.floor((zone.w-w)/.25),nz=Math.floor((zone.d-d)/.25)
    for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
      const x=zone.x-zone.w/2+w/2+i*.25,z=zone.z-zone.d/2+d/2+j*.25,near=F.stove?Math.hypot(x-F.stove[0],z-F.stove[1]):0
      list.push({frame:{r,at:r?x:z,u:r?z:x},parts:s.parts,spots:s.spots,score:worth*1.5-Math.abs(near-2.6)*.6-(Math.abs(x-rm.spawn.x)<w/2+.7&&Math.abs(z-rm.spawn.z)<d/2+.9?2:0)})
    }
  }
  return F.best(list,zone)
}
// In a small room: a table for two with its side to the wall.
function nook(F,S,zone,sides){
  const list=[],seat=size(S.seat)
  for(const [t,k] of [[S.table.startsWith('marble')?S.small:S.table,1],[S.small,.6]]){
    const c=size(t)
    for(const p of along(sides,c.w+seat.w*2+.1,.25,f=>!f.glass))
      list.push({frame:p.frame,parts:[[t,0,c.d/2+.02],[S.seat,-c.w/2-seat.w/2-.03,c.d/2,1],[S.seat,c.w/2+seat.w/2+.03,c.d/2,3],[S.over[0],.05,c.d/2-.1,0,{y:c.top,opt:true}],[S.over[1],-.3,c.d/2+.15,1,{y:c.top,opt:true}],[S.lowpend||S.pend,0,c.d/2,0,{opt:true}]],spots:[[0,c.d+.5]],score:k+(holeAt(p.f,p.u,c.w)?.8:0)-(p.f.front?.5:0)})
    for(const p of along(sides,c.w,.25,f=>!f.glass)){
      list.push({frame:p.frame,parts:[[t,0,c.d/2+.02],[S.seat,-.05,c.d+seat.d/2+.06,2],[S.over[0],.05,c.d/2-.1,0,{y:c.top,opt:true}]],spots:[],score:k-1.2})
      for(const m of [1,-1])list.push({frame:p.frame,parts:[[t,0,c.d/2+.02],[S.seat,m*(c.w/2+seat.w/2+.03),c.d/2,m>0?3:1],[S.over[0],.05,c.d/2-.1,0,{y:c.top,opt:true}]],spots:[],score:k-1})
    }
  }
  return F.best(list,zone)
}
function sleeping(F,S,zone,sides,rm,o={}){
  const list=[]
  for(const [t,k] of o.single?[[o.single,0]]:[[S.bed,3.6],[t2(S),2.4],[S.single,1.2],['singlebed',0]]){
    const c=size(t),n=size(S.night)
    for(const p of along(sides,c.w,.25,f=>!f.glass))for(const nights of [2,1,-1,0]){
      if(high(t)>1.3&&holeAt(p.f,p.u,c.w))continue
      const parts=[[t,0,c.d/2+.02]],side=[]
      for(const m of nights===2?[1,-1]:nights?[nights]:[]){const u=m*(c.w/2+n.w/2+.04);side.push(m);parts.push([S.night,u,n.d/2+.02],[S.onNight[m>0?0:1],u,n.d/2+.02,0,{y:n.top,opt:true}])}
      if(!o.single)parts.push([S.bedrug,(side[0]||1)*(c.w/2+.55),c.d*.62,1,{opt:true}])
      const art=S.art.find(q=>!F.items.some(i=>i.t===q)&&high(q)<1.15)
      if(art&&high(t)<1.3)parts.push([art,0,size(art).d/2,0,{y:1.3,opt:true}])
      const m=side[0]||1,free=[[m*(c.w/2+.4),c.d*.75]],free2=[[-m*(c.w/2+.4),c.d*.75]]
      // From the bed one sees the way in, and nobody sleeps right beside a door gap.
      const [x,z]=worldOf(p.f,p.u,1),pass=Math.min(9,...(rm.keep||[]).filter(q=>q.pass).map(q=>Math.hypot(q.x-x,q.z-z))),open=Math.hypot(rm.spawn.x-x,rm.spawn.z-z)
      list.push({frame:p.frame,parts,spots:nights===2?[...free,...free2]:free,score:k+Math.abs(nights)*.5+Math.min(pass,3)*.3+Math.min(open,4)*.2-(p.f.front?1:0)-(nights===2?p.mid*.3:p.end*.5)-(holeAt(p.f,p.u,c.w)?.6:0)})
    }
  }
  return F.best(list,zone)
}
const t2=S=>S.bed==='canopybed'?'bed':S.bed
// One thing with its back to a wall, with what stands on it, hangs over it or stands before it.
function single(F,zone,sides,t,o={}){
  if(!t)return null
  const c=size(t),list=[]
  for(const p of along(sides,c.w,.25,f=>!f.glass||c.h<=tallFrom)){
    if(c.h>tallFrom&&holeAt(p.f,p.u,c.w))continue
    const parts=[[t,0,c.d/2+.02,0],...(o.with||[]).map(([q,u,v,r=0,w={}])=>[q,u,v,r,w])]
    const [x,z]=worldOf(p.f,p.u,c.d/2),near=o.near?Math.hypot(x-o.near[0],z-o.near[1]):0
    // Two of a kind do not stand side by side.
    const twin=F.items.reduce((s,q)=>catalog[q.t].kind===c.kind&&inZone(q,zone)?s+Math.max(0,3-Math.hypot(q.x-x,q.z-z)):s,0)
    list.push({frame:p.frame,parts,spots:o.use?[[0,c.d+(o.use===true?.45:o.use)]]:[],score:(o.corner?-p.end*.8:-p.end*.25)-near*.3-(p.f.front&&o.back!==false?.8:0)+(o.light&&holeAt(p.f,p.u,c.w)?1.2:0)-(o.far?-Math.min(4,Math.hypot(x-o.far[0],z-o.far[1]))*.3:0)-twin*.35+F.dice()*.2})
  }
  return F.best(list,zone)
}
const working=(F,S,zone,sides)=>{
  const d=size(S.desk),c=size(S.deskchair)
  // A desk with a front (the director's) stands off the wall with its chair behind it.
  if(S.desk==='bossdesk'){
    const out=single2(F,zone,sides,d.w,[[S.deskchair,0,c.d/2+.12,0],[S.desk,0,c.d+.3+d.d/2,0]],[[-d.w/2-.4,c.d]]);if(out)return out
    return single(F,zone,sides,'desk',{light:true,use:.7,with:[['velvetseat',0,.5+.3,2]]})
  }
  return single(F,zone,sides,S.desk,{light:true,use:.75,with:[[S.deskchair,.1,d.d+c.d/2+.08,2],...d.top?S.onDesk.map((t,i)=>[t,i?-.5:0,d.d/2-.03,0,{y:d.top,opt:true}]):[]]})||single(F,zone,sides,'desk',{light:true,use:.7,with:[[S.seat,0,.5+.33,2]]})
}
function single2(F,zone,sides,w,parts,spots){
  const list=[];for(const p of along(sides,w,.25,f=>!f.glass))list.push({frame:p.frame,parts,spots,score:-p.mid*.3-(p.f.front?1:0)+(holeAt(p.f,p.u,w)?.5:0)})
  return F.best(list,zone)
}
// Something on a free stretch of wall, over what is low there, at the height of the eyes.
function hangUp(F,zone,sides,t,want=null){
  const c=size(t),h=high(t),list=[]
  for(const f of sides){
    if(f.glass||f.rail||f.hi-f.lo<c.w+.2)continue
    const under=F.items.filter(o=>['floor'].includes(catalog[o.t].at)&&!catalog[o.t].flat&&Math.abs((f.r%2?o.x:o.z)-f.at)<.9&&high(o.t)<1.25&&catalog[o.t].w>=.9)
    const us=[(f.lo+f.hi)/2,...under.map(o=>f.r%2?o.z:o.x)]
    for(let u=f.lo+c.w/2+.15;u<=f.hi-c.w/2-.15;u+=.5)us.push(u)
    us.forEach((u,i)=>{for(const mid of [1.62,1.8]){
      const y=Math.min(HIGH-.15-h,Math.max(1.05,mid-h/2)),over=i>0&&i<=under.length
      // Not close over or beside something tall, which would hide it.
      const crowd=F.items.some(o=>{const q=catalog[o.t];if(q.at==='ceiling'||q.flat)return false;const {w,d}=bounds(o),a=f.r%2?o.z:o.x,b=f.r%2?o.x:o.z,wide=f.r%2?d:w,deep=f.r%2?w:d;return Math.abs(b-f.at)-deep/2<.5&&Math.abs(a-u)<(wide+c.w)/2+.12&&high(o.t)+(o.y||0)>y-.06&&(o.y||0)<y+h+.1})
      if(crowd)continue
      const others=F.items.filter(o=>catalog[o.t].at==='wall'&&o.r===f.r).length
      list.push({frame:{r:f.r,at:f.at,u},parts:[[t,0,c.d/2,0,{y}]],score:(over?1.6:0)+(i===0?.5:0)-others*.7-(mid>1.7?.4:0)-(f.front?.6:0)+(want===f.r?1:0)+F.dice()*.3})
    }})
  }
  return F.best(list,zone)
}
const curtains=(F,S,rm,zone)=>{
  for(const f of facesOf(rm))for(const [a,b] of f.holes||[]){
    const u=(a+b)/2;if(!inZone({x:u,z:f.at+.1},zone))continue
    for(const t of [S.curtain,S.short,'blind'])if(F.best([{frame:{r:0,at:f.at,u},parts:[[t,0,catalog[t].d/2,0,{y:catalog[t].window-high(t)}]],score:0}],{x:0,z:0,w:99,d:99}))break
  }
}
// The home's own lamps are plain: one of the style's in the middle of the room.
const light=(F,S,zone,rm)=>{
  if(F.items.some(o=>catalog[o.t].at==='ceiling'&&inZone(o,zone)))return
  const all=lampsOf(rm,rm.plan).lamps.filter(q=>inZone(q,zone)).sort((a,b)=>Math.hypot(a.x-zone.x,a.z-zone.z)-Math.hypot(b.x-zone.x,b.z-zone.z)),big=zone.w*zone.d>16
  for(const q of all)for(const t of big?[S.pend]:[S.lowpend||S.pend])if(F.best([{frame:{r:0,at:q.z,u:q.x},parts:[[t,0,0]],score:0}],zone))return
}
const green=(F,S,zone,sides,n)=>{for(let i=0;i<n;i++)single(F,zone,sides.filter(f=>!f.glass),S.plants[i%S.plants.length],{corner:true})}
const mean=made=>{const l=made.filter(o=>catalog[o.t].at==='floor');return [l.reduce((s,o)=>s+o.x,0)/l.length,l.reduce((s,o)=>s+o.z,0)/l.length]}

function living(F,S,zone,sides,rm,alone){
  const area=zone.w*zone.d-(rm.keep?.some(k=>k.sauna&&inZone(k,zone))?7.5:0),k=kitchen(F,S,zone,sides,rm)
  F.stove=k&&mean(k.made)
  if(alone)sleeping(F,S,zone,sides,rm)
  const sit=sitting(F,S,zone,sides,rm)
  const eat=area>19&&dining(F,S,zone,rm,area)||nook(F,S,zone,sides)
  if(area>30)for(const t of S.extra.slice(0,area>50?3:2))single(F,zone,sides,t,{use:size(t).w>.7?.5:0,far:F.stove})
  if(area>40&&sit){
    // A corner to read in: a shelf, a chair turned to the room, a lamp.
    single(F,zone,sides,S.shelf,{use:.5,far:mean(sit.made)})
    const c=size(S.chair);single2(F,zone,sides,c.w+.7,[[S.chair,-.25,c.d/2+.15,.5],[S.lamp,c.w/2+.2,.3,0,{opt:true}],[S.night,c.w/2+.25,.85,0,{opt:true}]],[[0,1.5]])
  }else if(area>14)single(F,zone,sides,S.shelf,{use:.5})
  if(area>40&&!(zone.open&&F.all))parlour(F,S,zone,rm)||rugIn(F,zone,S.kidrug)
  curtains(F,S,rm,zone);light(F,S,zone,rm)
  const n=area>50?4:area>24?3:area>12?2:1,seen=F.seed%S.art.length
  for(let i=0;i<n;i++){const t=S.art[(i+seen)%S.art.length];if(!F.items.some(o=>o.t===t))hangUp(F,zone,sides,t)}
  green(F,S,zone,sides,area>40?3:area>14?2:1)
  if(S.pets&&area>18)single(F,zone,sides,S.pets,{near:sit&&mean(sit.made)})
  return eat
}
const recipes={
  elutuba:(F,S,zone,sides,rm)=>living(F,S,zone,sides,rm,!zonesOf(rm).some(z=>z.kind==='magamistuba')),
  tuba(F,S,zone,sides,rm){
    // In a very small room the kitchen is short, or there is no place for a bed.
    const area=zone.w*zone.d,k=kitchen(F,S,zone,sides,rm,area<17?2:0);F.stove=k&&mean(k.made)
    const bed=sleeping(F,S,zone,sides,rm),near=bed&&mean(bed.made)
    if(area>30)sitting(F,S,zone,sides,rm)
    nook(F,S,zone,sides)
    if(area>=20)single(F,zone,sides,S.wardrobe,{use:.5,near})
    if(area>=15){const c=size(S.chair);single2(F,zone,sides,c.w,[[S.chair,0,c.d/2+.12,.5]],[])}
    curtains(F,S,rm,zone);light(F,S,zone,rm)
    for(const t of S.art.slice(0,2))if(!F.items.some(o=>o.t===t))hangUp(F,zone,sides,t)
    green(F,S,zone,sides,1)
    rugIn(F,zone,S.kidrug)
  },
  magamistuba(F,S,zone,sides,rm){
    const area=zone.w*zone.d,bed=sleeping(F,S,zone,sides,rm),near=bed&&mean(bed.made)
    single(F,zone,sides,S.wardrobe,{use:.5,near})
    if(area>30)bathing(F,S,zone,sides,near)
    if(S.dresser)single(F,zone,sides,S.dresser,{use:.5,with:size(S.dresser).top?[[S.onNight[0],-.4,.3,0,{y:size(S.dresser).top,opt:true}],['pottedplant',.4,.3,0,{y:size(S.dresser).top,opt:true}]]:[]})
    if(area>17&&!zonesOf(rm).some(z=>z.kind==='kontor'))working(F,S,zone,sides)
    curtains(F,S,rm,zone);light(F,S,zone,rm)
    hangUp(F,zone,sides,'mirror');if(area>20){const t=S.art.find(q=>!F.items.some(o=>o.t===q));if(t)hangUp(F,zone,sides,t)}
    green(F,S,zone,sides,area>20?2:1)
  },
  lastetuba(F,S,zone,sides,rm){
    const bed=sleeping(F,S,zone,sides,rm,{single:{pohja:'bunk',klassika:'singlebed',toostus:'taxibed',luksus:'taxibed'}[F.style]})||sleeping(F,S,zone,sides,rm,{single:'singlebed'}),near=bed&&mean(bed.made)
    const c=size(S.seat);single(F,zone,sides,'desk',{light:true,use:.7,with:[[S.seat,.05,.5+c.d/2+.08,2.0]]})
    single(F,zone,sides,S.shelf,{use:.5,near})
    for(const t of S.kids)single(F,zone,sides,t,{corner:true,use:t==='arcade'?.5:0})
    rugIn(F,zone,S.kidrug)
    curtains(F,S,rm,zone);light(F,S,zone,rm)
    hangUp(F,zone,sides,'catpicture');if(zone.w*zone.d>20)hangUp(F,zone,sides,'fairylights')
  },
  kontor(F,S,zone,sides,rm){
    working(F,S,zone,sides);single(F,zone,sides,S.shelf,{use:.5});single(F,zone,sides,S.extra[1],{use:.4})
    light(F,S,zone,rm);const t=S.art.find(q=>!F.items.some(o=>o.t===q));if(t)hangUp(F,zone,sides,t)
    green(F,S,zone,sides,1)
  },
  terrass(F,S,zone,sides){
    const rail=sides.filter(f=>f.rail||f.r%2)
    let n=0
    for(const t of zone.w>11?[...S.terrace,...S.terrace.filter(t=>again.test(t))]:S.terrace){
      const c=size(t);if(n>zone.w*zone.d*.36)break
      if(t==='parasoltable'){
        const g=c.d/2+.02;if(F.best([...along(rail,c.w,.5)].map(p=>({frame:p.frame,parts:[[t,0,g]],spots:[],score:-p.mid*.1})),zone))n+=c.w*c.d;continue
      }
      const turn=t==='lounger'?2:0,list=[];for(const p of along(rail,c.w,.25))list.push({frame:p.frame,parts:[[t,0,c.d/2+.05,turn]],spots:c.w>.9?[[0,c.d+.4]]:[],score:(c.w<.9?-p.end*.4:0)-(p.f.rail?0:.4)+F.dice()*2.5})
      if(F.best(list,zone))n+=c.w*c.d
    }
  }
}
// A bath in a large bedroom, as grand homes have it: the tub, the basin with its mirror, a mat.
function bathing(F,S,zone,sides,far){
  const [tub,basin]=S.bath,c=size(tub),b=size(basin)
  const one=single(F,zone,sides,tub,{far,use:.4,corner:true,with:[['sheepskin',0,c.d+.42,0,{opt:true}]]})
  if(one)single(F,zone,sides,basin,{near:mean(one.made),use:.45,with:[['mirror',0,.025,0,{y:1.2,opt:true}],['towelrail',b.w/2+.45,.045,0,{y:.9,opt:true}]]})
}
// In a grand room the open floor between has a round rug of its own, two chairs to talk in and a small table, a plant at the side.
function parlour(F,S,zone,rm){
  const c=size(S.chair),rug=size('roundrug'),n=size(S.night),list=[],stand=F.items.filter(o=>catalog[o.t].at==='floor'&&!catalog[o.t].flat)
  const parts=[['roundrug',0,0,0,{opt:true}],[S.chair,-1.15,0,1.5-.5],[S.chair,1.15,.1,3.5-.5],[S.night,0,-.35],[S.onCoffee[0],0,-.35,0,{y:n.top,opt:true}],['bigplant',0,-1.15,0,{opt:true}]]
  for(const r of [0,1,2,3])for(let x=zone.x-zone.w/2+1.8;x<=zone.x+zone.w/2-1.8;x+=.25)for(let z=zone.z-zone.d/2+1.6;z<=zone.z+zone.d/2-1.6;z+=.25){
    const free=Math.min(...stand.map(o=>{const b=bounds(o);return Math.hypot(Math.max(0,Math.abs(o.x-x)-b.w/2),Math.max(0,Math.abs(o.z-z)-b.d/2))}))
    if(free<1.9||Math.hypot(x-rm.spawn.x,z-rm.spawn.z)<1.7)continue
    list.push({frame:{r,at:r%2?x:z,u:r%2?z:x},parts,score:Math.min(free,3)-Math.hypot(x-zone.x,z-zone.z)*.2+(r===0?.2:0)})
  }
  return F.best(list,zone)
}
// A rug where the floor is most open.
function rugIn(F,zone,t){
  const c=size(t),list=[]
  for(let x=-zone.w/2+c.w/2+.1;x<=zone.w/2-c.w/2;x+=.25)for(let z=-zone.d/2+c.d/2+.1;z<=zone.d/2-c.d/2;z+=.25){
    const X=zone.x+x,Z=zone.z+z,hid=F.items.filter(o=>catalog[o.t].at==='floor'&&!catalog[o.t].flat).reduce((s,o)=>{const q=bounds(o);return s+Math.max(0,(q.w+c.w)/2-Math.abs(o.x-X))*Math.max(0,(q.d+c.d)/2-Math.abs(o.z-Z))},0)
    list.push({frame:{r:0,at:Z,u:X},parts:[[t,0,0]],score:-hid*3-Math.hypot(x,z)*.3})
  }
  return F.best(list,zone)
}
const order=['elutuba','tuba','magamistuba','lastetuba','kontor','terrass']
// The home in a style: a layout as layout.js keeps it. only: the index of one room in zonesOf(rm); what stands in the others in base stays, and so do
// the colours of the walls and the floor, which all the rooms share.
export function furnished(rm,style,{only=null,base=null}={}){
  const S=homeStyles[style],zones=zonesOf(rm),mine=only===null?zones:[zones[only]],start=only===null?fresh():base
  // What stood on a thing of this room goes with it.
  const items=only===null?[]:base.items.filter(o=>!inZone(o,mine[0]))
  const F=furnisher(rm,items,1+Math.round(rm.width*7+rm.depth*13));F.style=style;F.all=only===null;F.seed=Math.round(rm.width*3+rm.depth)
  for(const kind of order)for(const zone of mine)if(zone.kind===kind)recipes[kind](F,S,zone,sidesOf(rm,zone),rm)
  const out={wall:only===null?S.wall:start.wall,floor:only===null?S.floor:start.floor,tint:only===null?S.tint:start.tint,items}
  // In one big room the floor in the middle belongs to all its corners.
  if(only===null&&zones[0].open)parlour(F,S,{x:0,z:0,w:rm.width,d:rm.depth},rm)||rugIn(F,zones[1],S.kidrug)
  if(base?.aside?.length)out.aside=base.aside
  return out
}
export const worth=layout=>Object.entries(countPaid(layout)).reduce((s,[t,n])=>s+priceOf(t)*n,0)
// The same home and style again and again (a listing, its price, the purchase): made once.
const made=new Map()
export function packageOf(rm,style,key){
  const k=key+' '+style
  if(!made.has(k)){const layout=furnished(rm,style);made.set(k,{layout,price:worth(layout),count:layout.items.length})}
  return made.get(k)
}
