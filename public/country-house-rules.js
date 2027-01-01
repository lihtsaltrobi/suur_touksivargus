// B2262: the houses outside the big cities, by what a building is (the Land Board's ETAK type: a home, an outbuilding, a ruin), its size,
// the walls and roof the LoD2 model has, and the kind of place it stands in (place-rules.js, the same hectares as the roads). What makes
// each recognisable, from photographs:
//  a farm: a long low dwelling of one storey, its roof as high as its walls or higher, of grey eternit; ochre, red, brown or grey boards or
//    logs, white windows, a chimney at the ridge, a small porch; unpainted sheds of upright planks round the yard, a long barn or a
//    cowshed of white silicate brick with small high windows under a low eternit roof;
//  a village: the same, with plastered and silicate brick family houses of the 1960s to 1980s among them;
//  a small town: family houses under pitched roofs of sheet, tile or eternit, wooden houses of two storeys, and blocks of flats of two to
//    five storeys in silicate brick, panel or grey plaster, mostly under a flat or a very low roof. Next to nothing new.
// Pure; housing-rules.js takes the types and asks countryType(), facade-walls.js draws them (their roofs: country-roof-rules.js).
import {OPEN,VILLAGE,SMALL,TOWN} from './place-rules.js'

export const ETAK={HOME:1,OUT:2,BASE:3,RUIN:4,NEW:5} // server/land.mjs
// Roof paints over the pale corrugated strip: eternit, weathered eternit with moss, red and brown profiled sheet or tile, green sheet, dark sheet.
const E='#aeb0ab',M='#8f938a',R='#a4523f',B='#6d4a3e',G='#5f7566',D='#5b5f63',Z='#a9b0b5'
const farm=[E,M,E,M,E,B,R,D],house=[E,R,D,M,B,E,G,R],shed=[E,M,M,E,D,Z,B]
// What each type looks like, as housing-rules.js TYPES has it, and country: its roof is a corrugated one with eaves (over: how far they
// stand out) in one of roofPaints, its gables are walls. attic: a window in a gable high enough; from: balconies only on so many storeys.
export const countryTypes=(STRIP,ROOF,METAL)=>{
  const wood=(name,wall,tints,more={})=>({name,storey:2.8,wall,ground:wall,tints,roof:'steep',roofs:[ROOF.sheet],roofPaints:farm,low:true,country:true,over:.45,attic:true,...more})
  return {
    // Upright boards, boards across, bare logs.
    taluhoone:wood('taluhoone',STRIP.battens,['#c79a4e','#8a4636','#a89c8c','#d3b061','#7d6a58','#e3dccd','#8c9a80','#b5a58c']),
    laudmaja:wood('laudmaja',STRIP.boards,['#d0a552','#8f4a3a','#9fb0b4','#e6dfcf','#7c8b72','#b99a74','#c98f5a','#87786a'],{roofPaints:house}),
    palkmaja:wood('palkmaja',STRIP.logs,['#8d7c68','#a08c72','#77695a','#97846a','#6d5f52']),
    // Plastered, and of white or yellowish silicate brick.
    krohveramu:wood('krohvitud eramu',STRIP.plaster30,['#e9e2d0','#d9cbab','#cfcfc6','#e2c7a4','#c9cebd','#d6cab4','#b9b5a8'],{storey:2.9,roof:'gable',roofPaints:house}),
    silikaatmaja:wood('silikaatmaja',STRIP.brick5,['#efece4','#e6e0cf','#dcd8cd','#e9dcbb','#c98d74'],{storey:2.85,roof:'gable',roofPaints:house}),
    // A small town's old stone house of two or three storeys.
    alevimaja:wood('väikelinna kivimaja',STRIP.plaster30,['#e4d8ba','#d9bd95','#cdd1c2','#e5e0d3','#d3ad8f','#c4cacb'],{storey:3.1,roof:'gable',roofPaints:house,low:false}),
    // Blocks of flats: silicate brick, grey plaster, panels. Balconies from the third storey on.
    kortermaja:{name:'silikaattellisest kortermaja',storey:2.8,wall:STRIP.brick5,ground:STRIP.brick5,tints:['#efece4','#e6e2d6','#dcd8cd','#ebe2c9','#d8d3c6'],
      roof:'flat',roofs:[ROOF.sheet],roofPaints:[M,E,D],parapet:.35,country:true,over:.4,balconies:{every:3,depth:.95,width:2.5,rail:1.05,both:false,from:3}},
    krohvmaja:{name:'krohvitud kortermaja',storey:2.9,wall:STRIP.brick5,ground:STRIP.brick5,tints:['#b9b29d','#c9bd9f','#a9a797','#d2c39a','#bcae98'],
      roof:'flat',roofs:[ROOF.sheet],roofPaints:[E,M,R],parapet:.3,country:true,over:.45},
    paneelmaja:{name:'maa-asula paneelmaja',storey:2.8,wall:STRIP.panel9,ground:STRIP.panel9,tints:['#dcd9d0','#cfccc3','#d8cfbb','#c6cacb'],
      roof:'flat',roofs:[ROOF.sheet],roofPaints:[D,M],parapet:.4,country:true,over:.3,balconies:{every:3,depth:1.05,width:2.8,rail:1.1,both:false,from:3}},
    // Outbuildings: a shed or a sauna of grey planks, a garage or a shed of bricks, a cowshed, a hall of sheet.
    laudkuur:{name:'laudadest kuur',storey:3,wall:STRIP.planks,ground:STRIP.planks,tints:['#94897a','#a3937d','#7f756a','#8b6a55','#87574a','#b0a48f'],
      roof:'gable',roofs:[ROOF.sheet],roofPaints:shed,low:true,country:true,over:.35,lean:true},
    kivikuur:{name:'silikaadist kuur või garaaž',storey:3,wall:STRIP.barn,ground:STRIP.barn,tints:['#dcd8cd','#cfc9ba','#c9b9a4','#b9b4a8'],
      roof:'gable',roofs:[ROOF.sheet],roofPaints:shed,low:true,country:true,over:.25,lean:true},
    laut:{name:'laut',storey:3.6,wall:STRIP.barn,ground:STRIP.barn,tints:['#e4e1d8','#d8d4c8','#cdc8bb','#c2a48f'],
      roof:'gable',roofs:[ROOF.sheet],roofPaints:[E,M,E,D],low:true,country:true,over:.4,lean:true},
    kuun:{name:'küün',storey:4,wall:STRIP.planks,ground:STRIP.planks,tints:['#94897a','#a3937d','#7f756a','#8b5a49'],
      roof:'gable',roofs:[ROOF.sheet],roofPaints:shed,low:true,country:true,over:.45,lean:true},
    hall:{name:'plekkhall',storey:4,wall:METAL,ground:METAL,tints:['#c9cfd2','#b9c4bd','#d6d2c6','#a9b4bd'],
      roof:'gable',roofs:[ROOF.sheet],roofPaints:[Z,D,Z],low:true,country:true,over:.2,lean:true},
  }
}
export const homes=new Set(['taluhoone','laudmaja','palkmaja','krohveramu','silikaatmaja','alevimaja'])
export const flats=new Set(['kortermaja','krohvmaja','paneelmaja'])
export const sheds=new Set(['laudkuur','kivikuur','laut','kuun','hall'])

// Of a hundred homes of one or two storeys, how many of each type, by the place. The first list is of houses nothing is known of, the
// tags' wood and brick choose among their own.
const mix={
  [OPEN]:[['taluhoone',44],['laudmaja',18],['palkmaja',16],['krohveramu',12],['silikaatmaja',10]],
  [VILLAGE]:[['taluhoone',34],['laudmaja',20],['palkmaja',8],['krohveramu',20],['silikaatmaja',18]],
  [SMALL]:[['taluhoone',16],['laudmaja',26],['palkmaja',2],['krohveramu',32],['silikaatmaja',24]],
  [TOWN]:[['taluhoone',10],['laudmaja',34],['palkmaja',0],['krohveramu',36],['silikaatmaja',20]],
}
const timber=new Set(['taluhoone','laudmaja','palkmaja'])
function draw(list,die){
  let sum=0;for(const q of list)sum+=q[1]
  let at=die*sum;for(const [k,n] of list){if(at<n)return k;at-=n}
  return list[0][0]
}
// 0..1 from a house's own measures: every player gets the same one, and it stays when the map is packed anew.
export const dieOf=(size,length,k=0)=>{let h=Math.imul(Math.round(size*10)+1,0x27d4eb2d)^Math.imul(Math.round(length*10)+k*977+1,0x165667b1);h=Math.imul(h^h>>>15,0x85ebca6b);h=Math.imul(h^h>>>13,0xc2b2ae35);return ((h^h>>>16)>>>0)/4294967296}
const outTag=/^(garages?|shed|barn|farm_auxiliary|greenhouse|carport|warehouse|hut|cowshed|stable|sty|hangar|industrial|service|outbuilding)$/
// Tags with a look of their own in the towns: a shop with its windows, a church, a station; and big ones that are no home.
const ownLook=/^(church|cathedral|chapel|retail|supermarket|train_station|transportation|stadium|sports_hall|greenhouse|bunker|tower|water_tower|lighthouse|windmill|hotel)$/

// The type of a house outside the cities, or '' for the general look. place: OPEN … TOWN; h, eaves, measured, levels, year, material, kind
// (the address's tag), area, length, width as classify() has them; etak: what the Land Board says it is (0 unknown); shop: a mapped shop in it.
export function countryType({place=VILLAGE,h,eaves,levels=0,year=0,material='',kind='',etak=0,area:size,length=0,width=0,shop=false,use=''}){
  if(ownLook.test(kind)||shop&&size<=1200&&h>=2.6)return ''
  if(!(size>=6)||!(h>=1.6))return ''
  if(h>=16&&size<140)return etak===ETAK.HOME?'krohvmaja':'kivikuur' // B2276: a water tower, a silo or a hotel's tower is masonry, not an office of glass
  const out=outTag.test(kind)||!kindIsHome(kind)&&(etak===ETAK.OUT||etak===ETAK.BASE||etak===ETAK.RUIN||use==='works'),die=dieOf(size,length)
  const wall=eaves||h,floors=levels||Math.max(1,Math.round(wall/2.9)),town=place>=SMALL
  if(out||size<28&&!levels)return outbuilding({h,wall,size,length,width,material,place,etak,die})
  // A home, or a public building: a village school, a shop that closed, a culture house stand in the same plaster and brick.
  if(size<=340&&floors<=2&&h<=12.5&&!(width>0&&length/width>=1.7&&length>=20&&floors>=2)){
    let list=mix[place]||mix[VILLAGE]
    if(material==='wood')list=list.filter(([k])=>timber.has(k))
    else if(material==='brick'||material==='concrete')list=[['silikaatmaja',1]]
    else if(material==='plaster'||material==='stone')list=[['krohveramu',1]]
    else if(year>=1955)list=[['krohveramu',45],['silikaatmaja',45],['laudmaja',10]]
    else if(year>0&&year<1940)list=list.filter(([k])=>timber.has(k))
    return draw(list,die)
  }
  // Flats: a long house of two storeys or more.
  if(floors>=2&&floors<=6&&length>=18&&width>=8&&width<=17&&length/width>=1.5&&size<=1600){
    if(floors>=4)return die<.55?'paneelmaja':'kortermaja'
    if(floors===3)return die<.3?'paneelmaja':'kortermaja'
    return die<.55?'krohvmaja':'kortermaja'
  }
  if(floors===1)return size<=700?(material==='wood'||die<(town?.35:.6)?'laudmaja':'silikaatmaja'):'laut'
  return floors<=4&&size<=2600?(die<.6?'alevimaja':'silikaatmaja'):floors<=6?'paneelmaja':''
}
const kindIsHome=k=>/^(apartments|residential|dormitory|house|detached|semidetached_house|terrace|bungalow|cabin|allotment_house|farm|school|kindergarten|public|civic|office|commercial|hospital)$/.test(k)
function outbuilding({h,wall,size,length,width,material,place,etak,die}){
  if(h>16)return size<400?'':'hall'
  if(size>=900&&h>=5||size>=340&&h>=8)return die<.45?'laut':'hall'
  if(size>=260||width>0&&length>=24&&length/width>=2.4)return die<(place>=SMALL?.75:.62)?'laut':'kuun'
  if(size>=110)return material==='wood'||die<.62?'kuun':'laut'
  // A shed or a sauna; in a settlement more of them are garages of brick.
  return material!=='wood'&&die<(place>=SMALL?.42:.14)&&size>=14?'kivikuur':'laudkuur'
}
// B2262: the eaves a house is drawn with: those measured, but a home's wall no lower than a door, a shed's no lower than a hatch.
export function eavesOf(type,h,eaves){
  if(!eaves)return undefined
  const least=homes.has(type)?2.25:sheds.has(type)?1.7:2.4
  return Math.min(h-.5,Math.max(least,eaves))
}
