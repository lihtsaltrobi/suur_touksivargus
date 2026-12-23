// B1280: the signs of the generic ground-floor shops (the shop strip of facades.js, its awnings) and the street plates
// on the houses. Pure: shop-signs.js draws them, city.js and addresses.js place the plates, the tests check the rules.
// Over each shop of a front a fascia board with a made-up name (parody-names.js signNames) of its kind: the kind of a
// mapped shop (OSM shop=* or amenity, tools/pack-shops.mjs) where one stands on the wall, else one picked by the seed
// and the district. A mapped shop has its own sign at its door (places.js), so its fascia shows only the plain word of
// its kind. Some shops get a blade sign by the fascia (a pharmacy its green cross), stickers on the glass (the hours,
// AVATUD/SULETUD by the kind's opening hours, a sale, the card mark), and after dark some boards or letters glow.
// A single-storey service building gets big letters on its roof edge instead. The boards are facade kit boxes
// (facade-kits.js), the texts quads of one mesh a tile over one shared atlas (shop-signs.js).
import {hoursOn,isOpen} from './daypart-rules.js'
import {hash} from './facade-kits-rules.js'
import {fits} from './utility-rules.js'
import {piers} from './posters-rules.js'
import {hash as adHash} from './ads-rules.js'
import {signWords,signNames,chains} from './parody-names.js'

// The kinds, their order fixed (the shader's open table is indexed by it).
export const KINDS=Object.keys(signWords)
export const kindIndex=kind=>KINDS.indexOf(kind)
// How often each kind is picked for a shop without a mapped one, and how the districts (ads-rules.js tagsOf) lean.
const BASE={toit:3,kohvik:2.2,juuksur:1.6,riided:1.4,apteek:1,lilled:1,ilu:1,kiosk:.8,pagar:.8,remont:.8,kalts:.7,alko:.7,
  kingsepp:.6,optika:.6,raamat:.5,elektroonika:.5,sisustus:.5,restoran:.6,baar:.5,kingad:.5,raud:.4,sport:.4,loom:.3}
const LEAN={
  kesklinn:{riided:1.6,kohvik:1.5,ilu:1.3,optika:1.3,restoran:1.4,toit:.7,kalts:.6,raud:.3},
  vanalinn:{kohvik:2,restoran:2,baar:1.6,riided:1.3,toit:.5,raud:0,remont:.4},
  kalamaja:{kohvik:1.6,kalts:1.8,lilled:1.3,pagar:1.4,baar:1.3,raud:.5},
  pohja:{kohvik:1.3,kalts:1.4,pagar:1.2},
  kopli:{toit:1.4,kiosk:1.4,alko:1.3},
  lasnamae:{toit:2,kiosk:1.5,juuksur:1.4,apteek:1.4,remont:1.5,alko:1.4,riided:.6,kohvik:.7,restoran:.5},
  mustamae:{toit:1.6,juuksur:1.5,apteek:1.4,remont:1.3,kingsepp:1.6,kalts:1.2},
  nomme:{lilled:1.4,pagar:1.4,apteek:1.2,kohvik:1.2},
  town:{toit:2,raud:1.6,apteek:1.2,riided:.7},
  country:{toit:2.4,raud:2,kohvik:.6,riided:.4}
}
export function weightsOf(tags=[]){
  const w={...BASE}
  for(const t of tags)for(const [k,f] of Object.entries(LEAN[t]||{}))w[k]*=f
  return w
}
// A kind for a shop by r (0–1) and the district's tags.
export function pickKind(r,tags){
  const list=Object.entries(weightsOf(tags)).filter(([,w])=>w>0),sum=list.reduce((s,[,w])=>s+w,0)
  let at=r*sum
  for(const [k,w] of list){if(at<w)return k;at-=w}
  return list.at(-1)[0]
}
// The kind of a mapped place (places.js: a shop from the map, a pharmacy, an eatery), or null for one that is no shop.
const SHOP={toit:'toit',kiosk:'kiosk',riided:'riided',kingad:'kingad',apteek:'apteek',ilu:'ilu',elektroonika:'elektroonika',
  raud:'raud',sisustus:'sisustus',pagar:'pagar',lilled:'lilled',raamat:'raamat',alko:'alko',kalts:'kalts',loom:'loom',
  sport:'sport',keskus:'toit'}
export function kindOfPlace(p){
  if(!p)return null
  if(p.sign!==undefined)return p.sign||null // B1902: a shop of the map (shop-place-rules.js)
  if(p.kind==='pood')return SHOP[p.shop]||null
  if(p.kind==='apteek')return 'apteek'
  if(p.kind==='toitlustus'||p.kind==='ooklubi'){
    if(p.type==='kohvik')return 'kohvik'
    if(p.type==='baar ja pubi'||p.kind==='ooklubi')return 'baar'
    return 'restoran'
  }
  return null
}
// The opening hours of a kind, as daypart-rules.js knows them (a place of that kind).
const HOURS={toit:{kind:'pood',shop:'toit'},kiosk:{kind:'pood',shop:'kiosk'},apteek:{kind:'pood',shop:'apteek'},
  lilled:{kind:'pood',shop:'lilled'},juuksur:{kind:'pood',shop:'ilu'},ilu:{kind:'pood',shop:'ilu'},
  kohvik:{kind:'toitlustus',type:'kohvik'},restoran:{kind:'toitlustus',type:'restoran'},baar:{kind:'toitlustus',type:'baar ja pubi'},
  pagar:{kind:'pood',shop:'pagar'},alko:{kind:'pood',shop:'alko'},raud:{kind:'pood',shop:'raud'},loom:{kind:'pood',shop:'loom'},
  sport:{kind:'pood',shop:'sport'}}
export const hoursPlace=kind=>HOURS[kind]||{kind:'pood',shop:''}
const pair=n=>String(Math.floor(n%24)).padStart(2,'0')+(n%1?':'+String(Math.round(n%1*60)).padStart(2,'0'):'')
const span=q=>q?(q[1]-q[0]>=24?'24 h':pair(q[0])+'–'+pair(q[1])):'suletud'
// The hours sticker of a kind: Monday to Friday, Saturday, Sunday.
export const hoursText=kind=>{const p=hoursPlace(kind);return ['E–R '+span(hoursOn(p,1)),'L '+span(hoursOn(p,6)),'P '+span(hoursOn(p,7))].join('\n')}
// Whether each kind is open now (1) or shut (0), in KINDS order, for the shader's AVATUD and SULETUD stickers.
export function openTable(minutes,day,into=new Array(KINDS.length).fill(0)){
  KINDS.forEach((k,i)=>{into[i]=isOpen(hoursPlace(k),minutes,day)?1:0})
  return into
}

// Colours [board, letters] by kind; a neon sign has a dark board and bright letters.
export const PALETTES={
  toit:[['#2f7d4a','#ffffff'],['#c8312a','#ffffff'],['#f2c230','#1d2a36'],['#1f4f8f','#ffffff']],
  kiosk:[['#1d5fa8','#ffffff'],['#ffd23f','#1d2a36']],
  apteek:[['#0b8f6c','#ffffff'],['#ffffff','#0b8f6c']],
  lilled:[['#3f7f4a','#fff6e8'],['#f3e6ef','#b4456e']],
  juuksur:[['#1d1f24','#f2c6d8'],['#7a3f62','#ffffff'],['#f6efe9','#2b2b2b']],
  kohvik:[['#5b3a29','#f6deb0'],['#1f3a33','#f2c230'],['#f4efe6','#6b2f3a']],
  restoran:[['#3a1f1f','#f6deb0'],['#1d2a36','#e9c46a']],
  baar:[['#1d1f24','#ffb347'],['#5a1f2c','#ffffff']],
  kingsepp:[['#2a2f36','#ffffff'],['#8a5a3b','#fff4da']],
  riided:[['#151515','#ffffff'],['#f4efe9','#151515'],['#b04a5a','#ffffff']],
  kingad:[['#2a1d14','#f6deb0'],['#ffffff','#2b4c7e']],
  raamat:[['#6b2f3a','#ffe7b8'],['#14283b','#ffffff']],
  pagar:[['#8a4b25','#fbf0dc'],['#fbf0dc','#8a4b25']],
  kalts:[['#5f7a3a','#ffffff'],['#e0c27a','#3d2410']],
  optika:[['#1c4f9c','#ffffff'],['#ffffff','#1d2a36']],
  remont:[['#e46b1c','#ffffff'],['#1d2a36','#ffffff']],
  ilu:[['#b4456e','#ffffff'],['#fbf1f4','#b4456e']],
  alko:[['#5a1f2c','#f6deb0'],['#2f5a2a','#ffffff']],
  elektroonika:[['#1c4f9c','#ffffff'],['#e9452f','#ffffff']],
  raud:[['#e46b1c','#ffffff'],['#2c5e8f','#ffffff']],
  sisustus:[['#58704f','#ffffff'],['#eae3d6','#3d4b5c']],
  loom:[['#2f7d8a','#ffffff']],
  sport:[['#1d6fd8','#ffffff'],['#151515','#f2c230']]
}
export const NEON={board:'#1b1e24',inks:['#ff4fa3','#4ff0ff','#ffd35a','#7dff8a','#ff7a3d']}
export const CROSS='#16c25a'
// After dark: none (only the street lamps light it), box (the board glows in its own colour, lit-rules.js SIGN), letters
// (the letters shine a little) or neon (dark board, bright letters that bloom). gain: the letters' emissive gain.
export const GLOW={none:{share:.36,gain:0},box:{share:.3,gain:0},letters:{share:.2,gain:1.4},neon:{share:.14,gain:4}}
const NIGHTLIFE=new Set(['kohvik','baar','restoran'])
export function glowOf(kind,r){
  // Pharmacies and food shops have light boxes; bars and cafés lean to neon.
  if(kind==='apteek'||kind==='toit')return r<.6?'box':r<.8?'letters':'none'
  if(NIGHTLIFE.has(kind))return r<.4?'neon':r<.6?'box':r<.75?'letters':'none'
  let at=r
  for(const [k,g] of Object.entries(GLOW)){if(at<g.share)return k;at-=g.share}
  return 'none'
}
export function colours(kind,glow,r){
  if(glow==='neon')return {paint:NEON.board,ink:NEON.inks[Math.floor(r*NEON.inks.length)%NEON.inks.length]}
  const list=PALETTES[kind]||PALETTES.toit,[board,ink]=list[Math.floor(r*list.length)%list.length]
  return {paint:board,ink}
}
// A made-up name of a kind by r.
export function nameOf(kind,r){
  const list=signNames[kind]||signNames.toit
  return list[Math.floor(r*list.length)%list.length]
}
// Real shops and chains that must never show up on a sign (with the chains' own patterns in parody-names.js).
export const BRANDS=['rimi','selver','maxima','prisma','coop','konsum','lidl','grossi','benu','apotheka','euroapteek',
  'südameapteek','hesburger','mcdonald','statoil','circle k','neste','olerex','alexela','r-kiosk','apollo','rahva raamat',
  'sportland','euronics','expert','telia','elisa','tele2','swedbank','seb','lhv','luminor','pepco','jysk','bauhof',
  'ikea','h&m','zara','reserved','lindex','kaubamaja','stockmann','depo','k-rauta','ehituse abc','rademar','sinsay',
  'emili','kristiine','solaris','viru keskus','fazer','espak','biltema','clas ohlson']
export const branded=name=>{
  const n=String(name).toLowerCase()
  return BRANDS.some(b=>new RegExp('(^|[^a-zõäöüšž])'+b.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'($|[^a-zõäöüšž])').test(n))||chains.some(c=>c.match.test(name))
}

// Sizes in metres; y over the house's foot.
export const SIGN={
  margin:.9,    // the fronts keep this off a wall's ends (its downpipes)
  corner:2.15,  // and this off the end with a corner plate (walls of at least cornerWall metres)
  cornerWall:9,
  board:{low:.36,high:.72,depth:.09,lift:.04,minW:1.6,mostW:7,pad:.42,fill:.92},
  roof:{h:.82,depth:.14,most:12,lift:.1,share:.6}, // lift: over the parapet's top, clear of its coping (facade-details.js)
  blade:{w:.62,h:.56,out:.12,d:.06,share:.38,mount:.12},
  cross:{s:.62,bar:.2,d:.12,flat:.46},
  // The distances (m) between which each kind of text fades out, at the full quality range (facade-kits-rules.js
  // RANGES[0] 115): the fascia letters before the boards themselves flatten into the wall, the stickers early.
  fade:{fascia:[62,86],roof:[84,108],blade:[36,54],sticker:[12,20]},
  unitBays:[2,3]
}
export const FADES=['fascia','roof','blade','sticker']
// How much of a text shows at d metres (1 near, 0 gone); the shader runs the same curve (scale: range / 115).
export function shownAt(kind,d,scale=1){
  const [a,b]=SIGN.fade[kind].map(v=>v*scale),t=Math.max(0,Math.min(1,(d-a)/(b-a)))
  return 1-t*t*(3-2*t)
}

// The shop units of a wall len metres long of bays bays: groups of two or three bays between its margins.
// ends: [start margin, end margin]. Returns [{u0, u1}].
export function unitsOf(len,bays,seed,ends=[SIGN.margin,SIGN.margin]){
  const step=len/bays,out=[]
  if(len-ends[0]-ends[1]<2)return out
  if(len<8.5||bays<3)return [{u0:ends[0],u1:len-ends[1]}]
  let k=0
  while(k<bays){
    let n=SIGN.unitBays[hash(seed,k,131)<.5?0:1]
    if(bays-k-n===1)n++
    if(bays-k<n)n=bays-k
    out.push({u0:Math.max(ends[0],k*step),u1:Math.min(len-ends[1],(k+n)*step)})
    k+=n
  }
  return out.filter(o=>o.u1-o.u0>=1.8)
}
// Free stretches of [a, b] at heights y0..y1 among the rects (utility-rules.js keepClear), widest first.
export function freeRuns(rects,a,b,y0,y1){
  const cuts=rects.filter(r=>r[2]<y1&&r[3]>y0&&r[1]>a&&r[0]<b).map(r=>[r[0],r[1]]).sort((p,q)=>p[0]-q[0])
  const out=[];let at=a
  for(const [c0,c1] of cuts){if(c0>at)out.push([at,c0]);at=Math.max(at,c1)}
  if(b>at)out.push([at,b])
  return out.filter(([p,q])=>q-p>.01).sort((p,q)=>(q[1]-q[0])-(p[1]-p[0]))
}
// The fascia of a unit: the board over the awning in the band between the shop's storey and the windows above,
// clear of what is on the wall. rise: the shop storey; ratio: the text's width over its quad height (shop-signs.js
// measures it in the atlas). Returns {u, w, y, h, text: {w, h}} (y the board's bottom) or null.
export function fascia(unit,rects,rise,ratio){
  const B=SIGN.board,y=rise+B.lift
  const run=freeRuns(rects,unit.u0+.15,unit.u1-.15,y,y+B.low)[0]
  // Its top: under the first thing above the band over the run (the windows' frames and sills).
  let top=y+B.high
  if(run)for(const r of rects)if(r[0]<run[1]&&r[1]>run[0]&&r[2]>=y+B.low&&r[2]<top+.03)top=r[2]-.03
  const h=+(top-y).toFixed(3)
  // No room on the wall (tall windows down to the awning, balconies): the board stands on the awning's front edge.
  if(!run||run[1]-run[0]<B.minW||h<B.low)return awningBoard(unit,rise,ratio)
  return sized(run,unit,y,h,ratio)
}
function sized(run,unit,y,h,ratio,extra={}){
  run=[run[0]+.01,run[1]-.01] // a hair inside, so the rounding never touches a neighbour
  const B=SIGN.board,room=run[1]-run[0],want=Math.min(B.mostW,ratio*h*B.fill+B.pad),w=Math.max(Math.min(B.minW,room),Math.min(want,room))
  const mid=(unit.u0+unit.u1)/2,u=Math.max(run[0]+w/2,Math.min(run[1]-w/2,mid))
  const th=Math.min(h*B.fill,(w-B.pad*.8)/ratio)
  return {u:+u.toFixed(3),w:+w.toFixed(3),y:+y.toFixed(3),h,text:{w:+(th*ratio).toFixed(3),h:+th.toFixed(3)},...extra}
}
// The awning (facades.js canopy): .67 m out, its front .39 m under the storey's top; its valance hangs to .57.
export const AWNING={out:.67,front:.39,valance:.57,board:{out:.6,h:.5,depth:.06}}
export function awningBoard(unit,rise,ratio){
  const A=AWNING.board,run=[unit.u0+.15,unit.u1-.15]
  if(run[1]-run[0]<SIGN.board.minW)return null
  return sized(run,unit,rise-AWNING.front-.03,A.h,ratio,{awning:true})
}
// Big letters on the roof edge of a single-storey service building: one board over the middle of the wall.
export function roofBoard(len,top,ratio){
  const R=SIGN.roof,w=Math.min(len*.8,R.most,ratio*R.h*.9+.5)
  if(w<2.4)return null
  const th=Math.min(R.h*.9,(w-.4)/ratio)
  return {u:+(len/2).toFixed(3),w:+w.toFixed(3),y:+(top+R.lift).toFixed(3),h:R.h,text:{w:+(th*ratio).toFixed(3),h:+th.toFixed(3)}}
}
// The blade sign of a unit: out of the wall at the fascia's height beside its board, on the side with room, its mount
// clear of the rects; avoid: wall positions (u) taken by another blade (the adverts' one, ad-sites-rules.js).
export function bladeOf(unit,board,rects,avoid=[],y0=board.y){
  const B=SIGN.blade,y1=y0+B.h
  for(const side of [1,-1]){
    const u=side>0?board.u+board.w/2+.35:board.u-board.w/2-.35
    if(u<unit.u0||u>unit.u1)continue
    if(!fits(rects,u-B.mount/2,u+B.mount/2,y0,y1))continue
    if(avoid.some(v=>Math.abs(v-u)<1.2))continue
    return {u:+u.toFixed(3),y:+(y0+B.h/2).toFixed(3)}
  }
  return null
}
// A blade beside the board, or beside it made shorter by the blade's room (its letters shrink with it).
function bladeBeside(unit,board,rects,avoid,y0,ratio){
  const b=bladeOf(unit,board,rects,avoid,y0)
  if(b||board.w-.9<SIGN.board.minW)return b
  for(const side of [1,-1]){
    const w=board.w-.9,u=board.u-side*.45,th=Math.min(board.text.h,(w-SIGN.board.pad*.8)/ratio),short={...board,u:+u.toFixed(3),w:+w.toFixed(3),text:{w:+(th*ratio).toFixed(3),h:+th.toFixed(3)}}
    const q=bladeOf(unit,short,rects,avoid,y0)
    if(q){Object.assign(board,short);return q}
  }
  return null
}
// Where a pharmacy's flat cross (SIGN.cross.flat square) goes beside its board: {u (its middle), awning (it stands on
// the awning's front edge)} or null. On the wall where it fits there; else on the awning beside the board, or under a
// wall board's middle. A board on the awning made shorter by its room when the unit has none left.
export function crossBeside(unit,board,rects,ratio){
  const s=SIGN.cross.flat,y0=board.y+board.h/2-s/2,room=s+.16
  const at=(b,wall)=>{for(const side of [1,-1]){
    const u=b.u+side*(b.w/2+.08+s/2)
    if(u-s/2<unit.u0||u+s/2>unit.u1)continue
    if(wall&&!fits(rects,u-s/2,u+s/2,y0,y0+s))continue
    return +u.toFixed(3)
  }return null}
  if(!board.awning){
    const u=at(board,true)
    if(u!=null)return {u,awning:false}
    return {u:at(board,false)??board.u,awning:true}
  }
  const u=at(board,false)
  if(u!=null)return {u,awning:true}
  if(board.w-room<SIGN.board.minW)return null
  for(const side of [1,-1]){
    const w=board.w-room,th=Math.min(board.text.h,(w-SIGN.board.pad*.8)/ratio)
    const short={...board,u:+(board.u-side*room/2).toFixed(3),w:+w.toFixed(3),text:{w:+(th*ratio).toFixed(3),h:+th.toFixed(3)}},q=at(short,false)
    if(q!=null&&Math.sign(q-short.u)===side){Object.assign(board,short);return {u:q,awning:true}}
  }
  return null
}
// Where the adverts' blade sign (ad-sites-rules.js) would hang on edge [x0, z0]–… of a shop house: its pier's u.
export function adPierOf(x0,z0,width,style){
  const list=piers(width,style)
  return list.length?list[Math.floor(adHash(Math.round(x0),Math.round(z0))*list.length)].at:null
}
// The glass of bay k of the shop strip (facades.js strip 6: a 104 px window from px 12, 22 to 112 of 128): u from
// the wall's start, y over the storey's foot.
export function glassOf(k,step,rise){
  const px=step/128,at=p=>rise*(125.44-p)/122.88
  return {u0:(k*128+12)*px,u1:(k*128+116)*px,y0:at(112),y1:at(22)}
}
// The stickers on a shop's window: the hours, AVATUD or SULETUD (shown by the kind's hours), a sale and the card
// mark, as quads {u, y (middle), w, h, cell (an atlas cell or text), ink, mode (0 always, 1 when open, 2 when shut)}.
const SALE=new Set(['riided','kingad','sport','kalts','elektroonika','sisustus','raamat'])
export function stickersOf(kind,glass,r){
  const out=[],gw=glass.u1-glass.u0
  if(gw<1.2||glass.y1-glass.y0<1.6)return out
  // A column by the glass's edge at eye height, the sale burst by its other edge.
  const u=glass.u1-.36
  if(r(1)<.75){
    out.push({u,y:1.72,w:.6,h:.22,cell:'#white',ink:'#ffffff',mode:0})
    out.push({u,y:1.72,w:.54,h:.19,cell:'AVATUD',ink:'#1d7a3a',mode:1,text:true})
    out.push({u,y:1.72,w:.54,h:.19,cell:'SULETUD',ink:'#c8312a',mode:2,text:true})
  }
  if(r(2)<.65){
    out.push({u,y:1.34,w:.32,h:.4,cell:'#white',ink:'#f4f1ea',mode:0})
    out.push({u,y:1.34,w:.3,h:.37,cell:hoursText(kind),ink:'#1d2a36',mode:0})
  }
  if(r(3)<.6)out.push({u,y:1.03,w:.24,h:.17,cell:'#card',ink:'#2f4f86',mode:0})
  if(SALE.has(kind)&&r(4)<.5){
    const su=glass.u0+.45,big=r(5)<.5
    out.push({u:su,y:1.45,w:.52,h:.52,cell:'#disc',ink:'#d8232a',mode:0})
    out.push({u:su,y:1.45,w:.44,h:.2,cell:big?'-50%':'-30%',ink:'#ffffff',mode:0,text:true})
  }
  return out
}

// One shop wall: its units with their kind, words, boards, blades, crosses and stickers. w: {len, bays, rise, floors,
// flat, top (the parapet or eaves over the foot), rects, seed, tags, places ([{u, kind}] the mapped shops' doors on it),
// avoid (wall u of the adverts' blade), corners ([start, end]: whether a corner plate takes that end), roof (a roof
// board allowed)}; ratio(text): its width over its height in the atlas.
export function planWall(w,ratio){
  const {len,bays,rise,floors,rects,seed,tags=[]}=w,step=len/bays,out=[]
  const r=(k,salt=0)=>hash(seed,k*17+salt,133)
  // A single-storey service building with a flat roof: its kind's word in big letters on the roof edge.
  if(floors<2&&w.flat&&w.roof){
    const kind=w.places?.[0]?.kind||pickKind(r(0),tags),text=signWords[kind]
    const board=roofBoard(len,w.top,ratio(text))
    if(!board)return out
    const glow=glowOf(kind,r(1)),c=colours(kind,glow,r(2))
    // Its stickers on the window bay in the middle of the wall.
    const glass=glassOf(Math.floor(bays/2),step,rise)
    out.push({kind,text,word:text,roof:true,board,glow,...c,blade:null,cross:kind==='apteek',stickers:stickersOf(kind,glass,j=>r(9,10+j))})
    return out
  }
  const ends=[w.corners?.[0]&&len>=SIGN.cornerWall?SIGN.corner:SIGN.margin,w.corners?.[1]&&len>=SIGN.cornerWall?SIGN.corner:SIGN.margin]
  // B1902: units only along the bays that are shop front (runs of [from, to]).
  const units=!w.runs?unitsOf(len,bays,seed,ends):w.runs.flatMap(({from,to})=>{
    const own=[from?SIGN.margin:ends[0],to<bays?SIGN.margin:ends[1]]
    return unitsOf((to-from)*step,to-from,seed+from,own).map(o=>({u0:o.u0+from*step,u1:o.u1+from*step}))
  })
  units.forEach((unit,k)=>{
    const place=w.places?.find(p=>p.u>=unit.u0-.5&&p.u<=unit.u1+.5)
    const kind=place?.kind||pickKind(r(k,1),tags)
    // A mapped shop's own sign hangs at its door: its fascia says only what it is.
    // B1902: one only from the map has no door of ours, so its made-up name goes there.
    const text=place&&!place.mapped?signWords[kind]:nameOf(kind,r(k,2))
    // A single storey has no wall over its awning: the board stands on the awning.
    const board=floors<2?awningBoard(unit,rise,ratio(text)):fascia(unit,rects,rise,ratio(text))
    if(!board)return
    const glow=glowOf(kind,r(k,3)),c=colours(kind,glow,r(k,4))
    const cross=kind==='apteek',want=floors>=2&&(cross||r(k,5)<SIGN.blade.share),blade=want?bladeBeside(unit,board,rects,w.avoid?[w.avoid]:[],board.awning?rise+SIGN.board.lift:board.y,ratio(text)):null
    // A pharmacy without room for its blade: its cross flat beside the board (on the wall, or on the awning with it).
    const flat=cross&&!blade?crossBeside(unit,board,rects,ratio(text)):null
    // The stickers on one window of the unit: the bay under its board.
    const bay=Math.max(0,Math.min(bays-1,Math.floor(board.u/step)))
    const glass=glassOf(bay,step,rise),mid=(glass.u0+glass.u1)/2
    const stickers=mid>unit.u0&&mid<unit.u1?stickersOf(kind,glass,j=>r(k,10+j)):[]
    out.push({kind,text,word:signWords[kind],board,glow,...c,blade,cross,flat,stickers,unit})
  })
  // A two-storey service building of the housing estates: the word of its main shop on its roof edge as well.
  if(floors===2&&w.flat&&w.roof&&tags.some(t=>ESTATES.has(t))&&r(7)<SIGN.roof.share){
    const kind=out[0]?.kind||pickKind(r(8),tags),text=signWords[kind],board=roofBoard(len,w.top,ratio(text))
    if(board){const glow=glowOf(kind,r(9)),c=colours(kind,glow,r(10));out.push({kind,text,word:text,roof:true,board,glow,...c,blade:null,cross:kind==='apteek',stickers:[]})}
  }
  return out
}
const ESTATES=new Set(['lasnamae','mustamae','town'])

// ---- The street plates on the houses: the address plate (the street's name over the house number) and a street
// plate on the corner of a house by a junction, in the street posts' colours and lettering (addresses.js).
export const PLATE={corner:{h:.42,y:2.86,gap:.32,reach:24,most:40},name:{size:.085,base:.6,most:2.1}}
// The width of a plate with a street name of n letters.
export const plateWidth=n=>+Math.min(PLATE.name.most,PLATE.name.base+n*PLATE.name.size).toFixed(3)
// The number plate (addresses.js frontage) as the house's address plate: its street over its number.
export function addressPlate(plate,street){
  if(!plate||!street)return plate
  return {...plate,street,w:+Math.max(plate.w,Math.min(1.9,.5+street.length*.075)).toFixed(3)}
}
// A street plate at the corner of the wall the number plate is on (plate), at the end nearer to another street (a
// name sample [x, z, name] of names within reach of that end), y: the house's foot, at: the height over it (a shop's
// fascia band). Returns a plate {x, y, z, nx, nz, w, h, text, corner: true} or null.
export function cornerPlate(line,plate,street,names,y,at=PLATE.corner.y){
  if(!plate||!street||!line?.length)return null
  // The wall the number plate stands on: the edge whose middle is next to it.
  let edge=null,best=Infinity
  for(let i=1;i<line.length;i++){
    const [x0,z0]=line[i-1],[x1,z1]=line[i],d=Math.hypot((x0+x1)/2-plate.x,(z0+z1)/2-plate.z)
    if(d<best){best=d;edge=[[x0,z0],[x1,z1]]}
  }
  if(!edge||best>.5)return null
  const [[x0,z0],[x1,z1]]=edge,len=Math.hypot(x1-x0,z1-z0)
  const w=plateWidth(street.length),C=PLATE.corner
  if(len<w+C.gap*2+1)return null
  let end=null,near=C.reach
  for(const [ex,ez,k] of [[x0,z0,0],[x1,z1,1]])for(const n of names||[]){
    if(n[2]===street)continue
    const d=Math.hypot(n[0]-ex,n[1]-ez)
    if(d<near){near=d;end=k}
  }
  if(end===null)return null
  const tx=(x1-x0)/len,tz=(z1-z0)/len,s=end===0?C.gap+w/2:len-C.gap-w/2
  return {x:+(x0+tx*s+plate.nx*.09).toFixed(3),y:+(y+at).toFixed(3),z:+(z0+tz*s+plate.nz*.09).toFixed(3),nx:plate.nx,nz:plate.nz,w,h:C.h,text:street,corner:true,end}
}

// ---- The shared atlas: every text a sign may show and the small pictures, laid out once.
// Texts in slots of 512 × 64 px, pictures and the hours (three lines) in cells of 128 × 128 below them.
export const ATLAS={w:2048,slot:[512,64],cell:128}
export const PICTURES=['#white','#disc','#card','#cross']
export function atlasTexts(){
  const texts=new Set([...Object.values(signWords),...Object.values(signNames).flat(),'AVATUD','SULETUD','-50%','-30%'])
  const cells=new Set([...PICTURES,...KINDS.map(hoursText)])
  return {texts:[...texts],cells:[...cells]}
}
export function atlasLayout(){
  const {texts,cells}=atlasTexts(),[sw,sh]=ATLAS.slot,per=ATLAS.w/sw,C=ATLAS.cell,cper=ATLAS.w/C
  const at=new Map()
  texts.forEach((t,i)=>at.set(t,{x:(i%per)*sw,y:Math.floor(i/per)*sh,w:sw,h:sh,text:true}))
  const top=Math.ceil(texts.length/per)*sh
  cells.forEach((t,i)=>at.set(t,{x:(i%cper)*C,y:top+Math.floor(i/cper)*C,w:C,h:C,text:false}))
  const height=top+Math.ceil(cells.length/cper)*C
  return {width:ATLAS.w,height,at}
}
