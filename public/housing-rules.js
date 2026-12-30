// B1444: the Estonian housing types and which house gets which. Soviet five-storey blocks ("hruštšovka"), the nine-
// storey panel blocks of Lasnamäe and Mustamäe, the wooden "Tallinna maja" with its stone stair tower, small wooden
// houses with steep roofs (Nõmme, Supilinn, Karlova), the plastered functionalist blocks of the 1930s centre and
// new developments in glass and dark cladding (Rotermann, Kalasadam, Ülemiste). What decides it: the storeys and roof
// shape and year mapped in OSM (server/housing.json.gz), the roof the LoD2 model has (its eaves), the footprint's
// size and proportions, the height, the building tag and material from the address archive, and the district and
// quarter the house stands in. Pure: public/housing.js looks the facts up, public/facades.js draws the type.

import {isHome,BOX} from './building-kind-rules.js'
import {countryTypes,countryType} from './country-house-rules.js' // B2262

// Codes of tools/pack-housing.mjs.
export const ROOFS=['','flat','gabled','hipped','skillion','pitched','round']
export const MATERIALS=['','wood','brick','concrete','glass','stone','plaster','metal']

// Wall strips of the shared facade atlas (facades.js draws them): each one storey high and four bays wide.
export const STRIP={brick5:17,panel9:18,balcony:19,boards:20,stoneGround:21,stair:22,battens:23,plaster30:24,cladding:25,curtain:26,barn:27,ribbon:28,
  sheet:29,planks:30,logs:31} // B2262: corrugated roofing (eternit, profiled sheet), a shed's upright planks, a log wall
// B1786: the works' cladding of the general looks (facades.js strip 12); a shop box shows only the ribs over its windows.
export const METAL=12
// Roof strips of the atlas: dark felt or tin, red tin or tiles, green tin.
export const ROOF={dark:7,red:14,green:15,sheet:STRIP.sheet}

// What each type looks like. storey: metres a floor; wall/ground: strips of the upper floors and the ground floor;
// tints: wall colours, one per house (the strips are drawn pale so the tint shows); roof: flat, gable (low) or steep,
// with its strips; balconies: a column every so many bays on the long walls from the first floor up; tower: the stairwell
// in the middle of the long street wall, gable the rise of its own low gable over the eaves (stairGable); setback: the top floor stands this far in; machine: lift rooms on
// the roof.
export const TYPES={
  khrushchovka:{name:'hruštšovka',storey:2.75,wall:STRIP.brick5,ground:STRIP.brick5,tints:['#f2f0ea','#dedad2','#ebe0c8','#cfcac0','#ece4bd','#d6dbd8'],
    roof:'flat',roofs:[ROOF.dark],parapet:.35,balconies:{every:2,depth:.95,width:2.5,rail:1.05,both:false},machine:false},
  panel9:{name:'üheksakordne paneelmaja',storey:2.8,wall:STRIP.panel9,ground:STRIP.panel9,tints:['#ebe8e1','#d8d5cd','#cdd1d4','#e6dece','#d9d2c3'],
    roof:'flat',roofs:[ROOF.dark],parapet:.6,balconies:{every:3,depth:1.15,width:3,rail:1.1,both:true},machine:true},
  tallinnamaja:{name:'Tallinna maja',storey:3.1,wall:STRIP.boards,ground:STRIP.stoneGround,tints:['#ead79c','#aac4a2','#a3bccd','#d9a57f','#e9e2d2','#cf9a76','#c7cfa0'],
    groundTints:['#ddd7cb','#cfc3ab','#d6cdbd'],roof:'gable',roofs:[ROOF.dark,ROOF.green,ROOF.red],tower:{w:3.4,out:1.1,gable:.95,strip:STRIP.stair,tint:'#d9d2c4'}},
  woodhouse:{name:'puumaja',storey:2.9,wall:STRIP.battens,ground:STRIP.battens,tints:['#e7c973','#93b08d','#b7c9d8','#c9785a','#f0eadc','#aab68e','#d8b48c'],
    roof:'steep',roofs:[ROOF.red,ROOF.dark,ROOF.green]},
  functionalist:{name:'funktsionalistlik kivimaja',storey:3.2,wall:STRIP.plaster30,ground:STRIP.plaster30,tints:['#f3eee2','#ebdfc2','#dadcd6','#ecd5b6','#d3dbd1','#e9e4d6'],
    roof:'flat',roofs:[ROOF.dark],parapet:.5,balconies:{every:3,depth:.8,width:2.2,rail:1,both:false}},
  newbuild:{name:'uusarendus',storey:3.15,wall:STRIP.cladding,ground:STRIP.curtain,tints:['#ffffff','#ece6dd','#dfe4e8'],
    roof:'flat',roofs:[ROOF.dark],parapet:.4,setback:{d:2,top:STRIP.curtain}},
  // B1609: a long low farm building (a kolhoos cowshed) in silicate brick with a few small high windows under a low
  // eternit roof. Never picked by classify(): only a block marked style:'farmbuilding' (farm-yard-rules.js) gets it.
  // low: one storey up to the eaves even where the roof gives none; corners: a hipped roof over plans this complex.
  farmbuilding:{name:'laut',storey:3.6,wall:STRIP.barn,ground:STRIP.barn,tints:['#e9e7e1','#dedbd2','#d5d2ca'],
    roof:'gable',roofs:[ROOF.dark],low:true,corners:48},
  // B2031: the countryside and the small towns, where the LoD2 model gives a house its eaves and nothing else is known of it:
  // a farmhouse of boards, a plastered or brick family house, a shed or a barn, a stone house of two or three storeys.
  talumaja:{name:'talumaja',storey:2.8,wall:STRIP.battens,ground:STRIP.battens,tints:['#a39482','#b0604a','#d9b86f','#e8e1d0','#8d9a80','#b8a283','#857a6d','#c9b48c'],
    roof:'steep',roofs:[ROOF.dark,ROOF.red,ROOF.dark],low:true},
  eramu:{name:'eramu',storey:2.9,wall:STRIP.plaster30,ground:STRIP.plaster30,tints:['#f1ece0','#e6d9bd','#dcdcd4','#ecd3b4','#d5d9cb','#e8dfce','#d9c3a5'],
    roof:'gable',roofs:[ROOF.dark,ROOF.red,ROOF.dark],low:true},
  kuur:{name:'kuur',storey:3,wall:STRIP.barn,ground:STRIP.barn,tints:['#a99b88','#8f8374','#b9a88d','#9c6a55','#c9c3b6'],
    roof:'gable',roofs:[ROOF.dark],low:true,corners:48},
  kivimaja:{name:'väikelinna kivimaja',storey:3.1,wall:STRIP.plaster30,ground:STRIP.plaster30,tints:['#efe3c4','#e6c9a0','#d8dccd','#f0ebdf','#e2b99a','#cfd6d8'],
    roof:'gable',roofs:[ROOF.red,ROOF.dark]},
  // B1793: a school, a university or a hospital: long window bands between plain spandrels, a glass main entrance.
  // B1786: a big low shop: blank metal cladding in one storey, a glass front under a wide sign.
  // hall: its entrance is drawn on the biggest piece of a house measured in several; box: the shop box's walls.
  teach:{name:'õppehoone',storey:3.5,wall:STRIP.ribbon,ground:STRIP.ribbon,tints:['#efeae0','#e4ddcf','#dcdad3','#eadfc9','#e6d3c1'],
    roof:'flat',roofs:[ROOF.dark],parapet:.6,hall:true},
  bigshop:{name:'suur kauplus',storey:4,wall:METAL,ground:METAL,tints:['#ffffff','#efeae2','#dfe6ea'],
    roof:'flat',roofs:[ROOF.dark],parapet:.7,hall:true,box:true},
  ...countryTypes(STRIP,ROOF,METAL), // B2262: outside the big cities
}
export const typeNames=Object.keys(TYPES)

// Quarters (asum) and districts (linnaosa) as areas.js labelsAt names them.
const q=s=>new Set(s.split(',').map(n=>n.trim()+' asum'))
// Wooden Tallinna maja quarters (Tallinn only).
export const tallinnWood=q('Kalamaja,Telliskivi,Pelgulinna,Kassisaba,Uue Maailma,Kitseküla,Kelmiküla,Raua,Kadrioru,Lilleküla,Kopli,Veerenni')
// Pre-war stone centres: a flat 3-5 storey house there is functionalist.
export const prewar=q('Südalinna,Kompassi,Tatari,Tõnismäe,Keldrimäe,Juhkentali,Sadama,Maakri,Torupilli,Kesklinna,Vanalinna,Kastani-Filosoofi,Toometaguse,Vaksali,Ülejõe')
// Where new building is the rule rather than the exception.
export const newQuarters=q('Ülemiste,Maakri,Sadama,Ülemistejärve')
// Small wooden houses in gardens.
export const woodDistricts=new Set(['Nõmme linnaosa'])
export const woodQuarters=q('Supilinna,Ees-Karlova,Taga-Karlova,All-Karlova,Vana-Tammelinna,Uus-Tammelinna,Tähtvere,Ropkamõisa,Variku,Merivälja,Kose,Mähe,Pirita')
// Building tags that are not homes: these keep the general look (facades.js architecture).
const notHomes=/^(church|cathedral|chapel|industrial|warehouse|garage|garages|shed|retail|commercial|office|school|university|college|hospital|kindergarten|public|civic|government|train_station|transportation|hotel|service|roof|kiosk|supermarket|sports_hall|stadium|hangar|barn|farm_auxiliary|greenhouse|carport|parking|toilets|hut|bunker|power|religious|ruins|construction)$/
// B1786, B1793: of those the ones big enough to be seen as blocks of flats, which the general look must not give
// balconies or flower boxes (facades.js architecture). A hotel may have balconies; sheds and the like stay as they are.
const publicKinds=/^(industrial|warehouse|garages|retail|commercial|office|school|university|college|hospital|kindergarten|public|civic|government|train_station|transportation|supermarket|sports_hall|stadium|hangar|parking)$/
export const publicKind=(tag,use)=>!isHome(tag||'')&&(!!use?.kind||publicKinds.test(tag||''))
// The types with flats' balconies.
const flats=new Set(['khrushchovka','panel9','functionalist'])

const area=l=>l.reduce((s,p,k)=>k?s+l[k-1][0]*p[1]-p[0]*l[k-1][1]:0,0)/2
// The plan's area, and the length and width of its tightest box turned to one of its walls.
export function plan(line){
  const pts=line.slice(0,-1)
  let best=null
  for(let i=0;i<pts.length;i++){
    const [a,b]=pts[i],[c,d]=pts[(i+1)%pts.length],len=Math.hypot(c-a,d-b)
    if(len<.5)continue
    const tx=(c-a)/len,tz=(d-b)/len
    let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity
    for(const [x,z] of pts){const u=x*tx+z*tz,v=-x*tz+z*tx;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)}
    const box=(u1-u0)*(v1-v0)
    if(!best||box<best.box)best={box,length:Math.max(u1-u0,v1-v0),width:Math.min(u1-u0,v1-v0)}
  }
  return {area:Math.abs(area(line)),length:best?.length??0,width:best?.width??0}
}
// The facts of the mapped house whose point stands in the plan: [dx,dz,storeys,roof,year,material] rows in decimetres
// from the tile centre (tx,tz). inside(line,x,z) is the plan test.
export function factsIn(rows,tx,tz,line,inside){
  if(!rows?.length)return null
  let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
  for(const [x,z] of line){if(x<x0)x0=x;if(x>x1)x1=x;if(z<z0)z0=z;if(z>z1)z1=z}
  for(let k=0;k+5<rows.length;k+=6){
    const x=tx+rows[k]/10,z=tz+rows[k+1]/10
    if(x<x0||x>x1||z<z0||z>z1||!inside(line,x,z))continue
    return {levels:rows[k+2],roof:ROOFS[rows[k+3]]||'',year:rows[k+4],material:MATERIALS[rows[k+5]]||''}
  }
  return null
}

// The type of a house, or '' for the general look. h: height to the top (the roof's ridge for a LoD2 house with a
// pitched roof), measured: the house is a LoD2 model (so no eaves means a flat roof), eaves: the wall height its
// pitched roof starts at, levels/roof/year/material: the OSM facts (0 or '' unknown), kind/material from the address
// archive, place: the kind of place (place-rules.js) outside the big cities, else none, use: what the building is when it is no home (building-kind-rules.js), labels: [county, city, district, quarter], area/length/width: plan().
export function classify(facts){
  const {use,kind='',h,eaves,roof='',year=0,material='',place}=facts,known=isHome(kind)?'':use?.kind||''
  if(known==='store'&&h>=3&&h<=BOX.h)return 'bigshop'
  if(place!=null&&known!=='store'&&(known!=='teach'||h<=9||eaves))return countryType({...facts,use:known,shop:!!use?.shops?.length}) // B2262
  // An old school, a wooden one or one under a pitched roof keeps the general look, a wooden villa on a campus its own.
  const wooden=known==='teach'&&!publicKinds.test(kind)&&homeType(facts)
  if(wooden==='woodhouse'||wooden==='tallinnamaja')return wooden
  if(known==='teach'&&h>=3.5&&!eaves&&!['gabled','hipped','pitched'].includes(roof)&&material!=='wood'&&!(year>0&&year<1940))return 'teach'
  if(known==='store'||known==='teach')return ''
  const type=homeType(facts)
  return known&&flats.has(type)?'':type
}
// B2031: a house with measured eaves outside Tallinn, of which nothing more is known. Farms are of boards more often than the
// houses of a town; which one it is comes from its size, so it is the same in every game.
// The wall under a village house's roof where the model does not tell it.
export const wallOf=h=>Math.max(2.4,Math.min(h-1.2,h*.5))
const outbuildings=/^(garages?|shed|barn|farm_auxiliary|greenhouse|carport|warehouse)$/
function country({h,eaves,size,floors,length,width,year,material,village}){
  const dice=Math.round(size*7.3+length*13.7)%10
  if(floors<=1&&(size>320||length>26&&width>0&&length/width>2.4))return 'kuur' // a long low barn or cowshed
  if(floors<=2&&h<=11.5&&size<=320)return material==='wood'||material!=='brick'&&dice<(year>=1960?2:village?7:4)?'talumaja':'eramu'
  return floors<=4&&h<=20&&size<=1400?'kivimaja':''
}
function homeType({h,eaves,measured=false,levels=0,roof='',year=0,material='',kind='',labels=['','','',''],area:size,length,width}){
  const [,city,district,quarter]=labels
  if(kind&&notHomes.test(kind))return city!=='Tallinn'&&measured&&eaves&&outbuildings.test(kind)&&size>=8?'kuur':''
  if(measured&&city!=='Tallinn'&&size>=8&&size<60&&h>=2&&h<=(eaves?5.5:4.2))return 'kuur' // B2031
  if(!(size>=25)||!(h>=2.5))return ''
  const wall=eaves||h,floors=levels||Math.max(1,Math.round(wall/2.9))
  const pitched=!!eaves||['gabled','hipped','pitched'].includes(roof),flat=!pitched
  const long=width>0?length/width:1,core=prewar.has(quarter),wooden=tallinnWood.has(quarter)&&city==='Tallinn'
  const known=year>0
  // Where wooden houses stand and nothing says what the roof is, the mapped height likely runs to the ridge.
  const woodArea=woodDistricts.has(district)||woodQuarters.has(quarter)||wooden||material==='wood'
  const ridge=woodArea&&!measured&&!roof&&!levels
  // New: built this century, all glass, or a large flat-roofed block where new building is the rule.
  if(known&&year>=2000&&floors>=2)return 'newbuild'
  if(material==='glass'&&floors>=2)return 'newbuild'
  if(flat&&!known&&newQuarters.has(quarter)&&h>=10&&size>=250)return 'newbuild'
  if(flat&&!known&&!ridge&&(core||wooden)&&size>=900&&h>=12&&floors<=12)return 'newbuild'
  if(flat&&!known&&(core||wooden)&&h>=30)return 'newbuild'
  // The wooden Tallinn house: two or three storeys, a long plan, in the quarters it was built for (1890-1940).
  const old=!known||year<1945,timber=material!=='brick'&&material!=='concrete'&&material!=='glass'
  if(wooden&&old&&timber&&(floors>=2&&floors<=3&&h<=13.5||ridge&&h>=6&&h<=14.5)&&size>=90&&size<=700)return 'tallinnamaja'
  // Small wooden houses: Nõmme, Supilinn, Karlova and their like, or any small house mapped as wood.
  const small=size>=30&&size<=320&&(floors<=2&&h<=10.5||ridge&&h<=12.5)
  if(small&&woodArea&&(!known||year<1990)&&timber)return 'woodhouse'
  const guess=measured&&/ küla$/.test(city||'')&&h>4.2&&h<=10&&size<=700&&!levels?wallOf(h):0 // a village has next to no flat roofs
  if(measured&&(eaves||guess)&&city!=='Tallinn')return country({h,eaves:eaves||guess,size,floors:eaves?floors:Math.max(1,Math.round(guess/2.9)),length,width,year,material,village:/ küla$/.test(city||'')||!city})
  if(!flat||ridge)return ''
  // Soviet blocks: long flat-roofed slabs, nine storeys or more, or four to six.
  const soviet=!known||year>=1955&&year<=1992
  if(soviet&&floors>=7&&floors<=17&&length>=18&&long>=1.6&&!core)return 'panel9'
  if(soviet&&floors>=7&&floors<=17&&length>=30&&long>=2.5)return 'panel9'
  if(soviet&&floors>=4&&floors<=6&&length>=22&&width<=17&&long>=1.8&&!core&&!wooden)return 'khrushchovka'
  // Plastered functionalist blocks of the 1930s: three to five storeys in the old stone centres and wooden quarters.
  const thirties=!known||year>=1920&&year<1950
  if(thirties&&floors>=3&&floors<=5&&size>=120&&(core||wooden||known))return 'functionalist'
  if(soviet&&floors>=4&&floors<=6&&length>=22&&width<=17&&long>=1.8&&!core)return 'khrushchovka'
  return ''
}

// One house's look: the type's parameters with its own wall tint, roof strip and for a Tallinna maja its ground
// floor colour, picked by seed (the same house looks the same in every game).
export function look(type,seed){
  const t=TYPES[type]
  if(!t)return null
  const pick=(list,k)=>list[(seed>>>k)%list.length]
  return {type,...t,tint:pick(t.tints,0),groundTint:t.groundTints?pick(t.groundTints,5):null,roofStrip:pick(t.roofs,9),...t.roofPaints&&{roofPaint:pick(t.roofPaints,13)}}
}
// B1964: a Tallinna maja's stairwell ends at the eaves, under a low gable of its own whose ridge runs level back into the
// house's roof. roofAt(d): the main roof's height d metres in from the front wall at the stairwell's middle, null where
// there is none; eaves and top: that roof's lowest and highest. Returns {rise, back}: the gable's rise over the eaves and
// how far in its ridge goes, or null under a flat roof.
export function stairGable({gable},eaves,top,roofAt){
  const rise=Math.min(gable,(top-eaves)*.8)
  if(!(rise>=.25))return null
  let low=eaves
  for(let d=.15;d<=9;d+=.15){
    const h=roofAt(d)
    if(h==null)return null
    if(h>=eaves+rise)return {rise,back:d-.15*(h-eaves-rise)/Math.max(h-low,1e-6)}
    low=h
  }
  return null
}
// The seed facades.js architecture uses: from the plan's first corner.
export const seedOf=([x,z])=>Math.abs(Math.imul(Math.round(x*10),73856093)^Math.imul(Math.round(z*10),19349663))

// Why a type's parameters are wrong, or '' (the tests check every type).
export function invalid(t){
  const colour=/^#[0-9a-f]{6}$/i,strips=[...Object.values(STRIP),METAL],roofs=Object.values(ROOF)
  if(!(t.storey>=2.4&&t.storey<=4))return 'storey must be 2.4-4 m'
  if(!strips.includes(t.wall)||!strips.includes(t.ground))return 'wall and ground must be wall strips'
  if(!t.tints?.length||!t.tints.every(c=>colour.test(c)))return 'tints must be #rrggbb colours'
  if(t.groundTints&&!t.groundTints.every(c=>colour.test(c)))return 'groundTints must be #rrggbb colours'
  if(!['flat','gable','steep'].includes(t.roof))return 'roof must be flat, gable or steep'
  if(!t.roofs?.length||!t.roofs.every(r=>roofs.includes(r)))return 'roofs must be roof strips'
  if(t.roofPaints&&!t.roofPaints.every(c=>colour.test(c)))return 'roofPaints must be #rrggbb colours'
  if(t.country&&!(t.over>=0&&t.over<=1&&t.roofPaints))return 'a countryside type needs its eaves (over) and roofPaints'
  if(t.roof==='flat'&&!(t.parapet>=0&&t.parapet<=1.5))return 'a flat roof needs a parapet of 0-1.5 m'
  const b=t.balconies
  if(b&&!(Number.isInteger(b.every)&&b.every>=1&&b.depth>=.5&&b.depth<=2&&b.width>=1.2&&b.width<=3.3*b.every&&b.rail>=.8&&b.rail<=1.4))return 'balconies need every (bays), depth, width and rail in metres'
  const w=t.tower
  if(w&&!(w.w>=2&&w.w<=6&&w.out>=.3&&w.out<=3&&w.gable>=.3&&w.gable<=2&&strips.includes(w.strip)&&colour.test(w.tint)))return 'tower needs w, out, gable, strip and tint'
  const s=t.setback
  if(s&&!(s.d>=.8&&s.d<=5&&strips.includes(s.top)))return 'setback needs d 0.8-5 m and a top strip'
  return ''
}
