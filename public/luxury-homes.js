// B2074: the furniture a luxury home comes with, a floor at a time: [item, x, z, quarter turns, steps of 15°, height on a table or a wall].
// The owner changes it like any other home's; the pieces that cost something are the owner's with the deed (server/estate.mjs).
import {homes} from './luxury-rules.js'
import {sets as more} from './luxury-sets.js'
import {canPlace,onFloor} from './plugins/home/layout.js'
import {roomOfHouse} from './luxury-room.js'
const row=(t,xs,z,r)=>xs.map(x=>[t,x,z,r])
const sets={...more,
  // Tormilind: linen, birch and wool, a fire, and nothing before the view.
  tormilind:{wall:'#f3eee4',floor:'wood',tint:'#c8a57a',floors:[[
    ['fireplace',5.4,0,3],['grandrug',3,0,1],['boulder',3.1,0,1],['linensofa',.9,-.05,1],['linensofa',3,2.3,2],['linenchair',3.4,-2.6,0],['side',4.85,2.45,2],['tablelamp',4.85,2.45,0,0,.55],
    ['piano',-3.6,1.75,2],['sheepskin',-4.4,-2.3,0],['rocker',-4.4,-2.3,2,2],['juniper',-7.6,-3.45,0],['arclamp',3.9,3,2],['bigplant',1.9,-3.45,0],['sleepcat',4.5,-1.7,3],
    ['coatrack',1.3,5.6,2],['ragrug',-1,3.9,1],['dresser',-3.3,5.65,2],['juniper',.55,5.6,0],['bonsai',-3.5,5.65,2,0,.81],
    ['steelfridge',10.2,5.72,2],['steelfridge',10.96,5.72,2],...row('worktop',[11.85,12.85,15.35],5.72,2),['counter',13.85,5.72,2],['stove',14.6,5.72,2],['winefridge',16.2,5.69,2],['hood',14.6,5.735,2,0,1.55],['breadbox',12.9,5.72,2,0,.92],['spices',12.6,5.92,2,0,1.5],
    ['island',12.1,3.6,0],['island',14.07,3.6,0],...row('barstool',[11.4,12.3,13.6,14.5],2.8,0),['fruitbowl',13.6,3.6,0,0,.916],['pickles',11.6,3.6,0,0,.916],['coffeemaker',14.6,3.6,0,0,.916],
    ['birchdining',12.6,-1.5,0],['birchdining',15.1,-1.5,0],...row('birchchair',[11.8,12.6,13.4,14.3,15.1,15.9],-.7,2),...row('birchchair',[11.8,12.6,13.4,14.3,15.1,15.9],-2.3,0),['sprats',14.2,-1.5,0,0,.76],['samovar',15.4,-1.5,0,0,.76],
    ['paperlamp',12.6,-1.5,0],['paperlamp',15.1,-1.5,0],['lamp',18.5,3.4,0],['linenchair',17.9,1.2,3],['palm',18.1,-3,0],['bogpicture',18.915,3,3,0,1.2],
    ['bathtub',-16.6,-2.9,0],['lounger',-13.6,-2.4,2],['lounger',-9.2,-2.4,2],['shower',-17.4,1.2,1],['sink',-14.55,.9,0],['towelrail',-15.9,2.085,2,0,.9],['bigduck',-12.4,2.4,1,3],['palm',-8.9,2.6,0],['plantwall',-10.4,5.82,2,0,1],['saunabucket',-14.5,3.4,1],['roundrug',-12.2,.4,0],
    ...row('lounger',[-12.6,-11.4,-8.4,-7.2],-9.7,2),['side',-12,-9.6,0],['side',-7.8,-9.6,0],['hottub',-16.6,-7.4,1],['parasoltable',13.5,-8.2,0],['grill',18.2,-6.4,3],['firepit',11.6,-13.2,0],['swingbench',14.4,-13.2,3],['armchair',9.4,-13.2,1],['armchair',11.6,-15,0],
    ['juniper',5,-10.2,0],['juniper',-14.9,-10.2,0],['cornflowers',4.8,-16.6,0],['gnome',18.4,-16.4,2,1]
  ],[
    ['linenchair',2.4,5.42,2],['lamp',3.6,5.6,0],['linenchair',-1.8,5.42,2],['cafe',.3,5.42,0],['books',.4,5.42,0,0,.75],['bigplant',-5.6,5.4,0],
    ['whitebed',-10.6,.9,2],['nightstand',-11.7,1.55,2],['nightstand',-9.5,1.55,2],['tablelamp',-11.7,1.6,2,0,.5],['moonlamp',-9.5,1.6,2,0,.5],['sheepskin',-10.6,-1.2,0],['whitewardrobe',-12.45,5.68,2],['rocker',-16.6,-3.9,1,2],['ragrug',-14.6,-3.4,0],['dresser',-17.65,-.4,1],['vanity',-8.55,-3.4,3],['bogpicture',-17.97,-2.4,1,0,1.2],['paperlamp',-12.8,-2.6,0],
    ['bathtub',-16.9,5.4,2],['sink',-14.2,5.65,2],['toilet',-17.6,3.2,1],['towelrail',-13.525,4.1,3,0,.9],['scale',-15.2,4.3,0],
    ['standdesk',8.3,-3.6,2],['officechair',8.3,-2.6,2],['monitor',8.3,-3.75,2,0,.752],['laptop',8.85,-3.5,2,0,.752],['whiteshelf',12.16,-3.4,3],['whiteshelf',12.16,-2.4,3],['whiteshelf',12.16,-1.4,3],['grandrug',9.2,.6,0],['leathersofa',9.2,3.2,2],['low',9.2,1.6,0],['turntable',9.2,1.6,0,0,.34],['speaker',6.5,3.6,1],['globebar',6.6,2.2,1],['caseboard',6.16,-1.4,1,0,1],
    ['whitebed',15.6,2.7,2],['nightstand',14.4,3.5,2],['nightstand',16.8,3.5,2],['whitewardrobe',18.75,-.6,3],['linenchair',13.6,-4.2,1],['bigbear',18.1,-4,3,3],['greyrug',15.6,.2,0],['paperlamp',15.6,-1.6,0],
    ['lounger',-15.8,-6.9,2],['lounger',10.8,-6.9,2],
    ['greenhouse',17.6,14.4,3],['villageswing',9.2,13.6,2],['firepit',14.2,10.4,0],['swingbench',14.2,13.1,2],['armchair',12.2,10.4,1],['armchair',16.2,10.4,3],['woodpile',18.6,7.6,3],['cornflowers',7,7.4,0],['cornflowers',8.1,7.4,0],['juniper',6.8,15.4,0],['birdhouse',17.6,6.415,0,0,1.6]
  ]]},
  // Pilvepiir: velvet, brass and dark wood; the cars are part of the furniture.
  pilvepiir:{wall:'#22304a',floor:'wood',tint:'#5a3d2b',floors:[[
    ['velvetsofa',-3.8,1.7,2],['velvetsofa',-5.95,-.3,1],['velvetchair',-2,-.2,3],['velvetchair',-2.3,-1.6,3,4],['grandrug',-3.8,-.2,0],['boulder',-3.8,-.3,0],['piano',-4.9,-5,1,3],['palm',-6.1,-3.2,0],['chandelier',-3.8,-.2,0],['speaker',-6.6,2.2,1],
    ['barcounter',1.8,-3.2,1],['barcounter',1.8,-1.35,1],...[-3.8,-2.9,-1.9,-1].map(z=>['barstool',.95,z,1]),['winefridge',3.4,-5.9,3],['globebar',3.2,-.6,3],['goldscooter',1.8,3.4,1],['trophyshelf',3.735,4.8,3,0,1.2],['goldside',.2,-6,0],['gramophone',.2,-6,0,0,.55],
    ['marbledining',9.6,-3.6,0],['marbledining',12.1,-3.6,0],...row('velvetseat',[8.8,9.6,10.4,11.3,12.1,12.9],-2.85,2),...row('velvetseat',[8.8,9.6,10.4,11.3,12.1,12.9],-4.35,0),['goldpendant',9.6,-3.6,0],['goldpendant',10.85,-3.6,0],['goldpendant',12.1,-3.6,0],['samovar',9.9,-3.6,0,0,.76],['fruitbowl',12.2,-3.6,0,0,.76],
    ['steelfridge',15.6,-5.7,3],...[-4.8,-3.8,-.8].map(z=>['navytop',15.7,z,3]),['navysink',15.7,-2.8,3],['blackstove',15.7,-2.05,3],['toaster',15.7,-4.8,3,0,.92],['palm',5.1,-5.6,0],
    ['velvetchair',4.75,4.7,1],['grandrug',5.9,3,1],
    ['lounger',-9.4,-4.4,1],['lounger',-9.4,-3.2,1],['lounger',-9.4,3.2,1],['lounger',-9.4,4.4,1],['goldside',-9.4,-3.8,0],['goldside',-9.4,3.8,0],['juniper',-7.6,-6.3,0],['juniper',-7.6,6.3,0],
  ],[
    ['velvetchair',1.2,-4.9,1],['velvetchair',1.2,-3.2,1],['goldside',1.1,-4.05,0],['lavalamp',1.1,-4.05,0,0,.55],['arcade',4.45,4.9,3],['dartboard',4.85,-5,3,0,1.2],['bigplant',4.4,-1.2,0],['blackshelf',4.65,.3,3],['roundrug',1.9,-4,0],['safe',4.5,3.9,3],
    ['canopybed',11,-1.35,2],['goldside',9.7,-.76,0],['goldside',12.3,-.76,0],['tablelamp',9.7,-.76,0,0,.55],['tablelamp',12.3,-.76,0,0,.55],['grandrug',11,-3.6,0],['velvetwardrobe',6.1,-.36,2],['velvetwardrobe',7.7,-.36,2],['vanity',5.6,-4.8,1],['velvetchair',14.6,-5.2,0,3],['bigtv',5.13,-1.2,1,0,1.1],['chandelier',8.2,-3.4,0],['bigplant',15.4,-1,0],
    ['goldtub',9.9,3.9,1],['shower',9.8,5.88,2],['goldtoilet',5.6,2.7,1],['sink',6.6,.36,0],['mirror',7.5,.115,0,0,1],['towelrail',8.215,5.75,1,0,.9],['palm',9.6,1.5,0],
    ['hottub',12,5,1],['firepit',14.7,2.2,0],['armchair',14.9,3.8,2],['armchair',13.2,1.9,1]
  ]]}
}
// The starter's layout; missed: what had no place (the tests want none).
export function furnishedHouse(id,missed=[]){
  const h=homes[id],s=sets[id],rm=roomOfHouse(id),items=[]
  s.floors.forEach((list,f)=>{for(const [t,x,z,r=0,a,y] of list){
    const o={t,r,x,z};if(a)o.a=a;if(y!==undefined)o.y=y;if(f)o.f=f
    onFloor(o,rm);if(canPlace(o,items,rm))items.push(o);else missed.push(o)
  }})
  return {wall:s.wall,floor:s.floor,tint:s.tint,items}
}
