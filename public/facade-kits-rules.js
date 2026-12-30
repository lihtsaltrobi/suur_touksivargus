// B960: the houses' walls get real depth near the camera: framed windows with sills, deep stone reveals, entrance
// doors under canopies, stairwells with their landing windows, balcony slabs and loggia walls, wooden balcony stacks,
// porches, gates, office fins and roof details (copings, vents, chimneys, lift room lids). Each kit is chosen by the
// house's look: its housing type (housing-rules.js, B1444) or the general style of facades.js architecture(), and
// the Old Town's rows (oldtown-rules.js). Every part is placed from the painted facade itself (the strip's window
// grid in facades.js's and oldtown.js's atlases), so a frame sits round its painted window. Pure, no imports:
// facade-details.js places the parts, facade-kits.js draws them as instances, the tests check the rules.

// Distance: the parts flatten into the wall between NEAR × range and range metres from the camera and are gone
// beyond it, where the painted facade alone is left. The range follows the quality tier (quality.js: 0 the full
// picture … 4 a slow graphics card).
// B2322: the two sharpest see them further; but a part with a range of its own (kitFar over 1: thin,
// or it would shimmer) goes where it did, by at most BASE.
export const RANGES=[175,150,98,78,62],BASE=110
export const ownScale=range=>Math.max(1,range/BASE) // on top of kitFar; the shader has the same
export const detailRange=tier=>RANGES[Math.max(0,Math.min(RANGES.length-1,Math.round(tier)||0))]
export const NEAR=.78
// How much of a part's depth shows at d metres (1 near, 0 gone); the shader runs the same curve.
export function depthShown(d,range){
  const a=range*NEAR,t=Math.max(0,Math.min(1,(d-a)/(range-a))),f=1-t*t*(3-2*t)
  return f<.2?0:f
}
// The parts of a tile come in squares of this many metres (as art.js batch()), so a far square is not drawn at all.
export const CELL=100
export const cellOf=(x,z)=>Math.floor((x+CELL/2)/CELL)+','+Math.floor((z+CELL/2)/CELL)
// The most instances one tile may hold: past it no more windows are framed (entrances come first).
export const MOST=36000

// A storey of an atlas strip is 128 px high and its quad shows v .02 to .98 of it (facades.js wall, oldtown.js quad).
export const BAY=128
// B1964: what stands out of a wall at a door ends on the pavement. space: metres from there to the nearest carriageway.
// A stairwell leaves pass metres to walk by it, a step or a mat stays short of the kerb's stone; 0: no room for one.
export const DOORSTEP={pass:1.2,least:.3,kerb:.2}
export const stairOut=(space,out)=>Math.max(DOORSTEP.least,Math.min(out,space-DOORSTEP.pass))
export const stepDepth=(space,d)=>{const k=Math.min(d,space-DOORSTEP.kerb);return k>=DOORSTEP.least?k:0}
// The top of a landing on ground low at a house whose foot is y: a hand over y, or over a pavement that lies higher.
export const stepTop=(y,low)=>Math.min(y+.16,Math.max(y+.1,low+.05))
export const heightAt=(px,low,high)=>low+(high-low)*(125.44-px)/122.88

// Frame kits: f the frame's face width, d how far it stands out of the wall (metres); a sill under it reaches
// f/.1 × .06 past the frame's sides, is f/.1 × .07 high and d/.1 × .08 deeper than the frame (facade-kits.js).
// colour: a fixed one, or 'wall' for the house's own tint times shade.
export const KITS={
  plain:{f:.07,d:.07,colour:'#efe9dd'},
  brick:{f:.06,d:.06,colour:'#efe6d6'},
  panel:{f:.05,d:.06,colour:'wall',shade:.93},
  brick5:{f:.05,d:.05,colour:'wall',shade:.95},
  boards:{f:.08,d:.05,colour:'#fbfaf6'},
  stone:{f:.1,d:.1,colour:'#ddd4c0'},
  plaster:{f:.06,d:.08,colour:'wall',shade:1.03},
  frameBox:{f:.12,d:.3,colour:'#34373b'},
  slim:{f:.04,d:.04,colour:'#2c2f33'},
  metal:{f:.05,d:.04,colour:'#8d949a'},
  barn:{f:.05,d:.05,colour:'#d7d4cc'},
  stair:{f:.06,d:.06,colour:'#e7e1d4'},
  door:{f:.09,d:.1,colour:'#e2ddd2'},
  gate:{f:.14,d:.16,colour:'#6f7a82'},
  oldSash:{f:.13,d:.2,colour:'#e6dcc4'},
  oldStone:{f:.12,d:.24,colour:'#c9bea6'},
}
// Colours of the other parts.
export const PAINT={glass:'#2a3a4c',door:'#5b3a2a',steel:'#4e6576',oak:'#4a3023',iron:'#24221f',concrete:'#c9c7c1',
  coping:'#9da3a8',lamp:'#ffd890',gate:'#7d8a93',wood:'#f4f1ea',deck:'#8a6a4e',chimney:'#9c5a46',vent:'#b8b6b0',
  felt:'#4f535a',railBlue:'#5399b4',railBrown:'#d39966',cap:'#f3f1ec',stone:'#cfc6b0'}

// The windows of each strip of facades.js's atlas: openings [x, y, w, h] in px of a 128 px bay (the painted window
// with its own frame), which bays of four hold them (a mask over bay % 4) and the kit round them; head: a board or
// hood over the window [x, y, w, h].
const all=0b1111,odd=0b1010,even=0b0101
const general=[0,1,2,3,5,8,9,10,11,12,13],widths=[64,54,76,45,115,84,104,0,51,59,38,47,94,83]
// B1713: the plain general strips pair their windows, so a wall reads as fewer, larger units than one window a bay:
// the window of an even bay moves this many px right and that of an odd bay as far left (facades.js draws them so).
// Not the balcony strips (5, 13: their balconies already go every other bay) nor the works' band of windows (12).
export const PAIR=Object.fromEntries([0,1,2,3,8,9,10,11].map(s=>[s,Math.min(14,Math.floor((128-widths[s])/2-14))]))
export const pairShift=(strip,k)=>(PAIR[strip]||0)*(k%2?-1:1)
export const STRIP_WINDOWS={}
for(const s of general){
  const w=widths[s],y=s===12?30:25,h=s===12?32:s>=10?81:69,left=64-w/2
  STRIP_WINDOWS[s]={kit:s===12?'metal':s===10||s===11?'stone':s===8||s===9?'boards':s===0?'brick':'plain',shift:PAIR[s]||0,
    open:[[left-6,y-7,w+12,h+13,all]],head:s===10||s===11?[left-13,y-8,w+26,7]:null,
    // Strips 5 and 13 paint a balcony on every other bay: a real one stands there from the first floor up.
    balcony:s===5||s===13?{mask:odd,x:4,w:120,top:74,bottom:115,colour:s===5?PAINT.railBrown:PAINT.railBlue}:null}
}
// The housing types' strips (housing-rules.js STRIP): brick5 17, panel9 18, boards 20, stoneGround 21, stair 22,
// battens 23, plaster30 24, cladding 25, barn 27. 19 (balcony) has no windows; 26 (curtain) and 4 (office) get fins.
Object.assign(STRIP_WINDOWS,{
  17:{kit:'brick5',open:[[34,28,60,68,all]]},
  18:{kit:'panel',open:[[26,30,76,64,all]]},
  20:{kit:'boards',open:[[36,22,56,82,all]],head:[27,14,74,8]},
  21:{kit:'stone',open:[[38,26,52,66,all]]},
  22:{kit:'stair',open:[[48,48,32,54,all]]},
  23:{kit:'boards',open:[[36,22,56,82,all]],head:[27,14,74,8]},
  24:{kit:'plaster',open:[[14,36,100,58,all]]},
  25:{kit:'frameBox',open:[[12,8,104,112,odd]],more:{kit:'slim',open:[[42,8,44,112,even]]}},
  27:{kit:'barn',open:[[36,18,56,34,even]]},
  31:{kit:'boards',open:[[38,30,52,62,all]]}, // B2262: a log wall
})
// Strips with fins instead of frames: the office's piers and its spandrel ledge (px 94), the curtain wall's mullions
// and the ledge over its spandrel (px 108). fin: how far they stand out.
export const FINS={4:{ledge:94,fin:.32},26:{ledge:108,fin:.18}}
// The Old Town's rows (oldtown-rules.js row): the same for its own atlas. door: the vaulted door of the ground floor
// (bay mask, its leaf's x and width, the px where its pointed arch springs).
export const OLD_WINDOWS={
  1:{kit:'oldSash',open:[[40,25,48,76,all]]},
  2:{kit:'oldSash',open:[[39,23,50,82,all]],head:[35,14,58,7]},
  3:{kit:'oldStone',open:[[40,34,48,56,all]]},
  4:{kit:'oldSash',open:[[45,29,38,68,all]]},
  5:{kit:'oldStone',open:[[44,41,40,54,0b1101]],door:{mask:0b0010,x:41,w:46,spring:59}},
  7:{kit:'oldStone',open:[[49,38,30,56,even]]},
}

// The openings of one storey of a wall from a to b (width metres, bays of the atlas), low to high: {k (bay), u
// (middle, metres from a), y (bottom of the opening), w, h, kit, head?}. table: STRIP_WINDOWS or OLD_WINDOWS.
// shift: px the window of an even bay stands right of where its [x] says, and of an odd bay left (PAIR).
export function openings(table,strip,width,bays,low,high){
  const t=table[strip]
  if(!t||!(bays>=1)||!(high-low>=1.8))return []
  const step=width/bays,px=step/BAY,out=[]
  // A bay narrower than this gives windows too small to frame.
  if(step<1.8)return out
  for(let part=t;part;part=part===t?t.more:null)for(let k=0;k<bays;k++)for(let i=0;i<part.open.length;i++){
    const o=part.open[i];if(!(o[4]>>(k%4)&1))continue
    const x=o[0],y=o[1],w=o[2],h=o[3]
    const top=heightAt(y,low,high),bottom=heightAt(y+h,low,high),hd=part===t&&t.head,dx=(part.shift||0)*(k%2?-1:1)
    out.push({k,u:(k*BAY+x+dx+w/2)*px,y:bottom,w:w*px,h:top-bottom,kit:part.kit,
      head:hd?{u:(k*BAY+hd[0]+dx+hd[2]/2)*px,w:hd[2]*px,y:heightAt(hd[1]+hd[3],low,high),h:hd[3]*(high-low)/122.88}:null})
  }
  return out
}
// The balconies a strip paints (strips 5 and 13): {k, u, w, y (the slab's top), rail (its height), colour} a bay.
export function paintedBalconies(strip,width,bays,low,high){
  const b=STRIP_WINDOWS[strip]?.balcony,step=width/bays,out=[]
  if(!b||step<2.4)return out
  for(let k=0;k<bays;k++){
    if(!(b.mask>>(k%4)&1))continue
    const y=heightAt(b.bottom,low,high)
    out.push({k,u:(k*BAY+b.x+b.w/2)*step/BAY,w:b.w*step/BAY,y,rail:heightAt(b.top,low,high)-y,colour:b.colour})
  }
  return out
}

// What a house gets beyond its window frames, by its housing type or general style (look: {type} or {style}).
// stairs: stairwells on the 'front' or 'back' long wall, one a section of so many metres, each with a door, canopy
// and lamp at its foot, out: how far it stands out; band: one tall window up the stairwell instead of one a landing;
// fins: the balconies stand between loggia walls; caps: the balconies get a slab and rail caps; woodStack: wooden
// balcony stacks on the back wall; towerDoor, porch, lobby, gate: an entrance of that kind; coping, vents, chimney,
// lift: roof details.
// B2262: the countryside's (country-house-rules.js): a porch and a chimney on every home, stairwells with their doors on the blocks.
const cottage={porch:true,chimney:true},stairs=(section,more)=>({stairs:'front',section,stairWidth:2.3,out:.07,caps:true,...more})
const COUNTRY_KITS={taluhoone:cottage,laudmaja:cottage,palkmaja:cottage,krohveramu:cottage,silikaatmaja:cottage,alevimaja:cottage,
  kortermaja:stairs(16,{vents:true,coping:true,chimney:true}),krohvmaja:stairs(16,{chimney:true}),paneelmaja:stairs(18,{vents:true,coping:true}),laut:{gate:true},hall:{gate:true}}
export function kitFor(look){
  const type=look?.type
  if(type==='panel9')return {stairs:'front',section:21,stairWidth:2.5,out:.16,fins:true,caps:true,vents:true,coping:true,lift:true}
  if(type==='khrushchovka')return {stairs:'back',section:16,stairWidth:2.3,out:.07,caps:true,vents:true,coping:true}
  if(type==='functionalist')return {stairs:'front',section:17,stairWidth:2.8,out:.1,band:true,caps:true,coping:true,vents:true}
  if(type==='tallinnamaja')return {towerDoor:true,woodStack:true,chimney:true}
  if(type==='woodhouse')return {porch:true,chimney:true}
  if(type==='newbuild')return {lobby:true,coping:true}
  if(type==='farmbuilding')return {gate:true}
  if(type==='teach')return {lobby:true,coping:true,vents:true} // B1793
  if(type==='bigshop')return {lobby:true,coping:true} // B1786
  const own=COUNTRY_KITS[type];if(own)return own // B2262
  if(type)return {}
  const style=look?.style
  if(style===12)return {gate:true,coping:true,vents:true}
  if(style===4)return {lobby:true,coping:true,vents:true}
  if(style===16)return {}
  return {coping:true,chimney:style!==5&&style!==13,vents:style===5||style===13}
}

// The stairwell bays of a long wall of bays bays step metres wide: one in the middle of each section (section metres
// long), never an end bay nor a bay with a balcony (balconies: one every so many bays from bay 1, as facades.js
// draws them; null for none).
export function stairBays(bays,step,section,balconies){
  if(bays<3)return []
  const n=Math.max(1,Math.round(bays*step/section)),out=[]
  const free=k=>k>0&&k<bays-1&&!(balconies&&(k-1)%balconies===0)&&!out.includes(k)
  for(let s=0;s<n;s++){
    const want=(s+.5)*bays/n-.5
    let best=-1
    for(let k=0;k<bays;k++)if(free(k)&&(best<0||Math.abs(k-want)<Math.abs(best-want)))best=k
    if(best>=0&&Math.abs(best-want)<=bays/n/2+.5)out.push(best)
  }
  return out.sort((a,b)=>a-b)
}

// Whether a door at x, z on a house with plan line keeps clear of the doors the game itself puts on the walls: the
// walk-in shops and places (places.js entrances(), B1442, B795) stand where a place's point meets its house's wall,
// or on the nearest wall when the point is outside. places: [{x,z}]; inside(line,x,z) the plan test.
export function clearOfPlaces(x,z,line,places,inside,room=3.5){
  for(const p of places||[]){
    if(Math.abs(p.x-x)>40||Math.abs(p.z-z)>40)continue
    if(Math.hypot(p.x-x,p.z-z)<room+1)return false
    const door=nearestWallPoint(line,p.x,p.z)
    if(door&&(inside(line,p.x,p.z)||door.d<24)&&Math.hypot(door.x-x,door.z-z)<room)return false
  }
  return true
}
// The point of the plan's walls nearest to x, z, at least .8 m from a corner (as places.js frontageFor).
export function nearestWallPoint(line,x,z){
  let d=Infinity,at=0,bx=0,bz=0
  for(let i=1;i<line.length;i++){
    const ax=line[i-1][0],az=line[i-1][1],dx=line[i][0]-ax,dz=line[i][1]-az,len=Math.sqrt(dx*dx+dz*dz)
    if(len<1.6)continue
    const f=Math.max(.8/len,Math.min(1-.8/len,((x-ax)*dx+(z-az)*dz)/(len*len))),X=ax+dx*f,Z=az+dz*f,q=(X-x)*(X-x)+(Z-z)*(Z-z)
    if(!at||q<d){d=q;at=i;bx=X;bz=Z}
  }
  return at?{x:bx,z:bz,d:Math.sqrt(d)}:null
}
// A number 0..1 for a place (the same in every game), to pick among a kit's variants.
export function hash(x,z,k=0){
  let h=Math.imul(Math.round(x*10)|0,0x27d4eb2d)^Math.imul(Math.round(z*10)|0,0x165667b1)^Math.imul(k+1,0x9e3779b1)
  h=Math.imul(h^(h>>>15),0x85ebca6b);h=Math.imul(h^(h>>>13),0xc2b2ae35)
  return ((h^(h>>>16))>>>0)/4294967296
}
// The middles of a stairwell's landing windows: half a storey above each floor from the first to the last but one,
// so they sit between the flats' rows of windows.
export const landings=(y,rise,floors)=>Array.from({length:Math.max(0,floors-1)},(_,j)=>y+(j+1.5)*rise)
// Vents on a flat roof: places along its length, every gap metres, centred.
export function ventSpots(length,gap=13){
  const n=Math.max(1,Math.floor(length/gap)),out=[]
  for(let k=0;k<n;k++)out.push((k-(n-1)/2)*gap)
  return out
}
