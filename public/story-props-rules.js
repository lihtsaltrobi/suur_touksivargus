// B1283: the small things that tell a story of the people who live in the town. At the doors a mat, the mailboxes and
// the stairwell's notice board; on the balconies of the blocks flower boxes, washing, a bicycle, or skis and a sled
// in winter; in the windows the advent candles and strings of lights of winter nights, a window left open in summer;
// in the yards behind the blocks a washing line, a sandpit with the children's toys, the bins with an old sofa or
// cupboard and a bag of empty bottles beside them, a snowman in winter and raked leaves in autumn; on the street a bike
// rack with locked bikes, one with only its back wheel left and a cut lock (tõuksivargus!), an abandoned shopping cart,
// a lost glove or hat put on a bollard, a bag of bottles by a bin. How much a place gets follows its kind of house
// (utility-rules.js utilityKind) and its district (ads-rules.js tags): Kopli, Kalamaja and Lasnamäe the most, the Old
// Town and the offices the least. Every choice is hashed from the place, so every game shows the same stories. Pure:
// story-props.js draws them into the facade kits (facade-kits.js), the tests check these rules.
import {hash,openings,STRIP_WINDOWS,RANGES} from './facade-kits-rules.js'
import {utilityKind,fits,OPAQUE} from './utility-rules.js'
import {litterPalettes} from './leaves-rules.js'
export {hash}

// Sizes in metres. mat: a doormat (out: its middle from the door's face); mail: one mailbox (a stairwell has a block of
// cols × rows), y its bottom over the house's foot; board: the stairwell's notice board, y its middle; rack: a bike
// rack along the pavement's outer edge, a hoop every step metres, the bikes either side of it, across its whole depth,
// inset off the pavement's edge, least the narrowest pavement that takes one and leaves walk metres to walk past; bike:
// its wheels and wheelbase; the rest their footprints and heights.
export const STORY={
  mat:{w:.85,d:.55,h:.025,out:.45},
  mail:{w:.3,h:.26,d:.12,y:1.15,cols:3,rows:2},
  board:{w:.36,h:.5,d:.025,y:1.6},
  rack:{step:1.9,hoop:.8,high:.82,across:1.1,inset:.3,least:3.1,walk:1.6},
  bike:{wheel:.66,base:1.05},
  cart:{w:.56,l:.92,h:1},
  sofa:{w:1.9,d:.85,h:.82},
  cupboard:{w:.9,d:.5,h:1.8},
  bin:{w:1.37,d:1.1,h:1.3},
  bag:{w:.38,d:.24,h:.4},
  line:{span:5,high:1.85,bar:1},
  sandpit:{size:2.4,h:.22},
  snowman:[.66,.48,.34],
  pile:{r:.8,h:.34},
  glove:{w:.1,l:.17},
}
// The colours: made-up, no brand on any of it.
export const PAINTS={
  mats:['#4a3b30','#5a5f63','#7b2f2a','#3c4a3a','#8a6a3e'],
  mail:['#5d7c8a','#6f7a62','#a8a59c','#3f5a73'],
  board:'#b58e5b',notes:['#f2efe6','#f5e27a','#e9b8c4','#cfe3f0'],
  frames:['#1f3d73','#a5282b','#1e1f22','#2f6b45','#d9d6cf','#2a7f86','#c86c1e','#6b3f7a'],
  tyre:'#1e1f21',metal:'#8d9398',saddle:'#232427',hoop:'#6d7378',lock:'#e0a21b',
  cart:'#b9c0c5',rim:'#5f666c',handle:'#c8462e',
  sofas:['#6b4a37','#5b6b4a','#b08a3a','#7a3036','#56606e'],wood:'#7a5636',
  bins:['#3f6b45','#5b6166'],lids:['#2f5236','#45494d'],
  bag:'#e4e2d8',bottles:['#3f6b3a','#6b4a24','#a9c0c8'],
  wash:['#f1efe9','#9fc2e0','#e8b4b8','#f3d77a','#7fa36b','#d9dde2','#c46b5a','#5d7fb3'],
  pole:'#8a9196',sand:'#d8c48f',boards:'#9a6b3f',toys:['#d63b2f','#f2c230','#2f78c4','#3aa457'],
  snow:'#f4f6f8',coal:'#1b1b1c',carrot:'#e0742a',stick:'#5a3d24',
  flowerBox:['#a5532f','#5e6b3c','#e6e4de'],leaves:'#4f7a35',flowers:['#d6334a','#f08cb4','#f4f1ea','#f2c230','#8a4fc0'],
  skis:['#d63b2f','#2f78c4','#f2f2f2','#f2c230'],sled:['#d63b2f','#2f78c4','#2fa04a'],
  bulbs:['#ffd28a','#ffb347','#ff5a3c','#6fe07f','#7fb0ff'],candle:'#ffcf8a',arch:'#3a2a1e',
  gap:'#1d2226',gloves:['#b8322c','#27406b','#6e6e6e','#e0b52a','#2f6b45'],
  piles:litterPalettes.autumn,
}
// LOD: the distance factor (facade-kits.js kitFar) of a part that should go at about m metres at the best detail
// tier (it goes with the walls at the kits' range, RANGES[0], never later): a glove near, a sofa with the walls.
export const farAt=m=>Math.max(1,RANGES[0]*.93/m)
export const pickOf=(list,r)=>list[Math.min(list.length-1,Math.floor(r*list.length))]

// How much each kind of house (utility-rules.js utilityKind) gets: at its doors the shares with a mat, mailboxes and a
// notice board; balcony the share of its balconies with something on them; lights the share of its windows lit for
// Christmas in winter, open the share open in summer; yard how full its yard is (1 a block of flats').
export const AMOUNTS={
  panel:{door:{mat:.7,mail:.35,board:.9},balcony:.22,lights:.16,open:.05,yard:1},
  block:{door:{mat:.75,mail:.5,board:.85},balcony:.26,lights:.18,open:.06,yard:1},
  thirties:{door:{mat:.6,mail:.4,board:.6},balcony:.2,lights:.14,open:.05,yard:.7},
  tallinn:{door:{mat:.8,mail:.9,board:.3},lights:.2,open:.07,yard:.9},
  wood:{door:{mat:.85,mail:.95},lights:.25,open:.08,yard:.8},
  flats:{door:{mat:.4},lights:.1,open:.04},
  house:{door:{mat:.5,mail:.5},lights:.14,open:.05},
  newbuild:{door:{mat:.3},lights:.05,open:.02},
  office:{door:{mat:.2}},
  shop:{},works:{},old:{},farm:{},substation:{},none:{},
  country:{door:{mat:.7,mail:.3},lights:.15,open:.08}, // B2262
}
export const storyKind=look=>utilityKind(look)
export const amountsOf=look=>AMOUNTS[storyKind(look)]||{}
// The yards' kinds of house: the blocks of flats get the lot, the wooden houses' gardens a line, a snowman and leaves.
export const BLOCKS=new Set(['panel9','khrushchovka','functionalist','kortermaja','paneelmaja']),GARDENS=new Set(['tallinnamaja','woodhouse','taluhoone','laudmaja','palkmaja','krohveramu','silikaatmaja'])

// How each district or quarter (ads-rules.js tags) changes it, by what: yard (washing lines, toys, snowmen), junk (the
// sofa, the cart, the bottles, the stripped bikes), door, balcony, lights, rack. A quarter's comes on top of its
// district's (Kopli and Kalamaja are in Põhja-Tallinn).
export const LEAN={
  kopli:{yard:1.3,junk:1.5,balcony:1.1},
  kalamaja:{yard:1.2,junk:1.1,balcony:1.2,lights:1.2,rack:1.6},
  pohja:{yard:1.2,junk:1.3,door:1.1,balcony:1.1},
  lasnamae:{yard:1.5,junk:1.6,balcony:1.4,lights:1.2},
  mustamae:{yard:1.35,junk:1.3,balcony:1.3},
  haabersti:{yard:1.15,junk:1.1,balcony:1.2},
  kristiine:{yard:1.1},
  kesklinn:{yard:.6,junk:.55,balcony:.8,rack:1.3},
  kadriorg:{junk:.35,rack:1.2,lights:1.2},
  nomme:{junk:.4,yard:1.1,lights:1.3},
  pirita:{junk:.4},
  tartu:{rack:1.7,junk:1.1},
  vanalinn:{yard:0,junk:0,door:.5,balcony:.3,rack:.5},
  town:{junk:.7,rack:.8},
  country:{junk:.3,rack:.25,yard:.7},
}
export const leanOf=(tags=[],what)=>tags.reduce((r,t)=>r*(LEAN[t]?.[what]??1),1)
const share=(p,most=.95)=>Math.max(0,Math.min(most,p))

// Picks a key of weights {key: weight} by r (0–1); null where none weighs anything.
export function pick(weights,r){
  const list=Object.entries(weights||{}).filter(([,w])=>w>0),sum=list.reduce((s,[,w])=>s+w,0)
  if(!sum)return null
  let at=r*sum
  for(const [k,w] of list){if(at<w)return k;at-=w}
  return list.at(-1)[0]
}

// --- the seasons ------------------------------------------------------------------------------------------------
// What stands on a balcony, by season: skis and a sled in winter, flowers in summer, washing and a bike but in winter.
export const BALCONY={
  winter:{skis:3,sled:2,wash:.4,bike:.3},
  spring:{flowers:1.5,wash:2,bike:2,skis:.3},
  summer:{flowers:3.5,wash:2.5,bike:2},
  autumn:{flowers:.8,wash:1.6,bike:1.6},
}
// The windows: Christmas lights in winter, open ones the rest of the year (most in summer); most a house's.
export const WINDOW={winter:{lights:1},spring:{open:.4},summer:{open:1},autumn:{open:.25},most:14}
// The yards' share of each story by season: the washing (winter: freeze-drying, a few), the toys, a snowman, leaves.
export const YARD={
  laundry:{share:.5,wash:{winter:.3,spring:.85,summer:1,autumn:.7}},
  sandpit:{share:.45,toys:{winter:0,spring:.8,summer:1,autumn:.6}},
  waste:{share:.55,junk:{sofa:1,cupboard:.6,bag:1.1,none:.6}},
  snowman:{share:.5,seasons:['winter']},
  leaves:{share:.7,seasons:['autumn'],most:3},
}
// The street's: a rack by a shop, a cart near one, a glove on a bollard (rarely in summer), a bag of bottles by a bin, a
// leaf pile by a tree in autumn; most: a tile's.
export const STREET={rack:.45,cart:.16,glove:.07,bag:.12,pile:.035,racks:1/160,
  gloves:{winter:1,spring:.7,summer:.15,autumn:.8},
  most:{yards:18,racks:7,carts:3,gloves:6,bags:8,piles:10}}
// A rack's slots: a whole bike, one stripped to its back wheel, only the cut lock left, or empty.
export const SLOTS={bike:5,oneWheel:1.3,lock:1,empty:3}

// --- the doors --------------------------------------------------------------------------------------------------
// Which kind of entrance (facade-details.js houseDetails doors: stair, tower, porch, lobby) gets which.
export const DOORS={mat:new Set(['stair','tower','porch','lobby']),mail:new Set(['stair','tower','porch']),board:new Set(['stair','tower'])}
// B1964: how deep a door's mat may be on a landing that reaches so far before the door (undefined: open ground), 0 where
// less than MAT_LEAST of it would lie on the landing.
const MAT_LEAST=.35
export function matDepth(landing=Infinity){const M=STORY.mat,k=Math.min(M.d,landing-.04-(M.out-M.d/2));return k>=MAT_LEAST?k:0}
export function doorPlan(kind,{mat=0,mail=0,board=0}={},lean=1,seed=0){
  return {
    mat:DOORS.mat.has(kind)&&hash(seed,1,93)<share(mat*lean,1),
    mail:DOORS.mail.has(kind)&&hash(seed,2,94)<share(mail*lean,1),
    board:DOORS.board.has(kind)&&hash(seed,3,95)<share(board*lean,1),
  }
}
// The mailboxes beside a door on its wall (u along it, rects utility-rules.js keepClear's and the utilities'): the
// first place out from the door's sides, the seeded side first, where a block w wide from y0 to y1 keeps clear of the
// windows, pipes, the meter, the house number and the posters. null where none fits within reach.
export function besideDoor(rects,door,{w,y0,y1},first=1,reach=1.4){
  const hard=rects.filter(r=>!(r[4]==='door'&&Math.abs((r[0]+r[1])/2-door.u)<.05))
  for(const s of [first,-first])for(let d=door.w/2+.12+w/2;d<=door.w/2+reach;d+=.05){
    const u=Math.round((door.u+s*d)*100)/100
    if(fits(hard,u-w/2-.05,u+w/2+.05,y0,y1))return u
  }
  return null
}
// The notice board on a stairwell's face beside its door leaf: the offset from the door's middle, or null where the
// shaft (sw wide, the leaf dw) leaves no room.
export function boardSpot(sw,dw,first=1){
  const B=STORY.board,off=dw/2+.14+B.w/2
  return off+B.w/2<=sw/2-.03?first*off:null
}

// --- the balconies ----------------------------------------------------------------------------------------------
// What stands on each balcony of a wall's columns (utility-rules.js balconyColumns) from floor 1 up: [{c (column),
// j (floor), what}], share of them by season.
export function balconyPlan(columns,floors,{season='summer',share:p=0,seed=0}={}){
  const out=[],w=BALCONY[season]||{}
  if(!(p>0))return out
  columns.forEach((c,ci)=>{
    for(let j=1;j<floors;j++){
      if(hash(c.u+seed,j,91)>=p)continue
      const what=pick(w,hash(c.u,j+seed,92))
      if(what)out.push({c:ci,j,what})
    }
  })
  return out
}

// --- the windows ------------------------------------------------------------------------------------------------
// The windows of a wall that may take a story: its framed openings (facade-kits-rules.js) on storeys [{low, high,
// strip, bays}], not on a glass or shop front, clear of the doors, balconies and the utilities (rects: keepClear's and
// what the utilities added, all but the windows themselves): [{u, y, w, h, j}].
export function windowsOf(len,storeys,rects,{shop=false}={}){
  const hard=rects.filter(r=>r[4]!=='window'),out=[]
  storeys.forEach((s,j)=>{
    if(OPAQUE.has(s.strip)||j===0&&shop)return
    for(const o of openings(STRIP_WINDOWS,s.strip,len,s.bays,s.low,s.high)){
      if(o.w<.5||o.h<.6)continue
      if(fits(hard,o.u-o.w/2-.1,o.u+o.w/2+.1,o.y-.1,o.y+o.h+.1))out.push({u:o.u,y:o.y,w:o.w,h:o.h,j})
    }
  })
  return out
}
// Which of them get a story: [{...window, what}]: 'candles' (an advent arch on the sill) or 'string' (a string of
// coloured lights along its top) in winter; 'tilt' (the sash tilted in, a dark gap at its top) or 'open' (a casement
// swung in, half the window dark) the rest of the year, never on the ground floor; at most most of them.
export function windowPlan(list,{season='summer',lights=0,open=0,lean=1,seed=0,most=WINDOW.most}={}){
  const w=WINDOW[season]||{},out=[]
  const pl=share(lights*lean*(w.lights||0),.6),po=share(open*(w.open||0),.6)
  for(const o of list){
    if(out.length>=most)break
    const r=hash(o.u*7+seed,o.y,96)
    if(r<pl)out.push({...o,what:hash(o.u,o.y+seed,97)<.55?'candles':'string'})
    else if(r<pl+po&&o.j>0)out.push({...o,what:hash(o.u,o.y+seed,98)<.6?'tilt':'open'})
  }
  return out
}
// The lights of one window {u, y, w, h, what}: [{u, y, s (size), colour}] on the wall. The advent arch stands on the
// sill, seven candles stepping up to the middle one; a string hangs in a shallow sag along the window's top, its
// bulbs in turn.
export function lightsOf(o,seed=0){
  if(o.what==='candles'){
    const step=Math.min(.085,(o.w-.12)/7)
    return [-3,-2,-1,0,1,2,3].map(k=>({u:o.u+k*step,y:o.y+.11+(3-Math.abs(k))*.04,s:.05,colour:PAINTS.candle}))
  }
  const n=Math.max(3,Math.floor((o.w-.08)/.12)),from=o.u-o.w/2+.06,step=(o.w-.12)/(n-1),first=Math.floor(hash(o.u,seed,99)*5)
  return Array.from({length:n},(_,k)=>({u:from+k*step,y:o.y+o.h-.08-.06*Math.sin(Math.PI*k/(n-1)),s:.055,colour:PAINTS.bulbs[(first+k)%PAINTS.bulbs.length]}))
}

// --- the yards --------------------------------------------------------------------------------------------------
// The stories of one yard behind a long wall len metres long of a house of type (housing-rules.js), in the yard's
// own frame (along the wall from its middle, out from it): [{what, slots: [[along, out]], …}] in the order to place
// them; the drawing tries each one's slots in turn and takes the first that is free. lean: the district's yard and
// junk (leanOf).
export function yardPlan({type,season='summer',len=20,lean=1,junk=1,seed=0}={}){
  const out=[],block=BLOCKS.has(type),garden=GARDENS.has(type)
  if(!block&&!garden||len<(block?18:8))return out
  const end=Math.max(0,len/2-5),r=k=>hash(seed,k,100+k)
  // After its own slots, more along the wall at the item's distances, in a seeded order: a yard full of paths and
  // trees still has room somewhere.
  const more=(k,outs)=>{
    const list=[]
    for(const o of outs)for(const f of [-.4,-.28,-.16,-.05,.05,.16,.28,.4])list.push([Math.round(f*len*10)/10,o])
    return list.sort((p,q)=>hash(p[0]+seed,p[1],k)-hash(q[0]+seed,q[1],k))
  }
  if(block&&r(1)<share(YARD.waste.share*junk*lean)){
    const s=r(2)<.5?1:-1
    out.push({what:'waste',slots:[[s*end,6],[-s*end,6],[s*end,7.5],[0,6.5],...more(1,[6,7.5])],junk:pick(YARD.waste.junk,r(3)*.999),turn:r(4)})
  }
  if(r(5)<share(YARD.laundry.share*lean*(garden?.8:1))){
    const a=block?len*.2:Math.min(2,len*.15)
    out.push({what:'laundry',slots:[[a,9],[-a,9],[0,10.5],[a,7],...more(2,block?[8,10,12]:[5,7])],washing:r(6)<YARD.laundry.wash[season],seed:Math.floor(r(7)*1e4)})
  }
  if(block&&r(8)<share(YARD.sandpit.share*lean)){
    const a=len*.15
    out.push({what:'sandpit',slots:[[-a,12.5],[a,12.5],[0,14],[-a,10.5],...more(3,[9,11,13])],toys:r(9)<YARD.sandpit.toys[season],seed:Math.floor(r(10)*1e4)})
  }
  if(YARD.snowman.seasons.includes(season)&&r(11)<share(YARD.snowman.share*lean))
    out.push({what:'snowman',slots:[[len*.05,10],[-len*.3,8],[len*.3,8],[0,6],...more(4,[5,8,11])],turn:r(12)})
  if(YARD.leaves.seasons.includes(season)&&r(13)<share(YARD.leaves.share*lean)){
    const n=1+Math.floor(r(14)*YARD.leaves.most)
    for(let k=0;k<n;k++){const a=(r(15+k)-.5)*Math.min(len,30);out.push({what:'pile',slots:[[a,4+r(20+k)*6],[a+3,5],[a-3,7],...more(5+k,[4.5,7,10])],seed:Math.floor(r(25+k)*1e4),rake:k===0&&r(30)<.5})}
  }
  return out
}
// The washing on a line span metres long: [{line (0 near the wall to 2), at (its middle along the line from the
// start), w, h, colour}] with a gap between pieces; a line with washing on it has one piece at least.
// B2262: none hangs lower than .95 m, where the tour takes it for a thing one walks through (docs/solids.md).
export function laundryPieces(span,seed=0,lines=3){
  const out=[]
  for(let l=0;l<lines;l++){
    let at=.3+hash(seed,l,101)*.5
    while(at<span-.4){
      const r=hash(seed+l,at,102),kind=r<.25?'sheet':r<.6?'shirt':'towel'
      const w=kind==='sheet'?1.3:kind==='shirt'?.5:.55,h=kind==='sheet'?.8:kind==='shirt'?.6:.75
      if(at+w>span-.3)break
      if(!out.some(p=>p.line===l)||hash(seed,at+l,103)<.78)out.push({line:l,at:at+w/2,w,h,colour:pickOf(PAINTS.wash,hash(at,seed+l,104))})
      at+=w+.15+hash(seed,at,105)*.4
    }
  }
  return out
}

// --- the street -------------------------------------------------------------------------------------------------
// A rack's slots, two a hoop (+1 the street side, -1 the houses'): [{hoop, side, state}].
export function rackPlan(hoops,seed=0,junk=1){
  const w={...SLOTS,oneWheel:SLOTS.oneWheel*junk,lock:SLOTS.lock*Math.sqrt(junk)},out=[]
  for(let h=0;h<hoops;h++)for(const side of [1,-1])out.push({hoop:h,side,state:pick(w,hash(seed+h,side,106))})
  // A rack is never left empty: its first slot holds a bike.
  if(!out.some(s=>s.state==='bike'))out[0].state='bike'
  return out
}
// A rack's middle on a pavement W wide beside a way, at frame f (street-bins-rules.js frameOf) along metres on: its
// length runs along the street at the pavement's outer edge.
export function rackAt(f,along,W,hoops){
  const R=STORY.rack,o=(f.half??f.way.width/2)+W-R.inset-R.across/2
  return {x:f.x+f.tx*along+f.nx*o,z:f.z+f.tz*along+f.nz*o,tx:f.tx,tz:f.tz,nx:f.nx,nz:f.nz,len:hoops*R.step}
}
export const rackRoom=W=>W>=STORY.rack.least&&W-STORY.rack.across-STORY.rack.inset>=STORY.rack.walk
// Whether a spot at x, z (radius r) keeps clear of the doors [{x, z}], bus stops [{x, z}] and crossings [{p:[x,z],
// way}] near it: no story stands in anyone's way.
export const KEEP={door:2.4,stop:7,crossing:4}
export function keepsClear(x,z,r,{doors=[],stops=[],crossings=[]}={}){
  return !doors.some(d=>Math.hypot(d.x-x,d.z-z)<KEEP.door+r)&&!stops.some(s=>Math.hypot(s.x-x,s.z-z)<KEEP.stop+r)&&
    !crossings.some(c=>Math.hypot(c.p[0]-x,c.p[1]-z)<(c.way?.width||0)/2+KEEP.crossing+r)
}
// The glove or hat put on a post: which, by season and place.
export function lostThing(x,z,season='winter'){
  const r=hash(x,z,107)
  return {what:r<.62?'glove':'hat',colour:pickOf(PAINTS.gloves,hash(x,z,108)),turn:hash(x,z,109)*Math.PI*2,share:STREET.glove*(STREET.gloves[season]??.5)}
}
