// B2065: Uksematt, the made-up portal of homes for sale. Pure rules: which pictures a home has, the search, the words of a
// listing, the comparison and the plan's drawing, so node tests, dev/home-photos.mjs and the page share them. The homes, their
// prices and rooms are those of plugins/maakler/rules.js; a home added there gets its listing by itself, and its pictures with
//   node dev/home-photos.mjs
import {plan,starter,roomOf} from './plugins/maakler/rules.js'
import {homeStyles,styleIds,packageOf} from './plugins/home/styles.js'
import {catalog,bounds} from './plugins/home/layout.js'

export const name='Uksematt',motto='Iga kodu algab uksest'
export const roomNames={tuba:'Tuba',nurk:'Tuba teisest nurgast',elutuba:'Elutuba köögiga',magamistuba:'Magamistuba',lastetuba:'Lastetuba',saun:'Saun',terrass:'Terrass',maja:'Maja',kant:'Ümbrus',kook:'Köök',vaade:'Vaade aknast',ohtu:'Õhtul',garaaz:'Garaaž',galerii:'Galerii'}
// The pictures of a home in their order: the cover (the living room; a worn single room is sold by its house), the other
// rooms and the house, the neighbourhood from above.
export function shotsOf(l){
  if(l.house)return shotsOfHouse // B2074
  const kinds=plan(l).zones.map(z=>z.kind),order=['elutuba','magamistuba','lastetuba','terrass','saun'].filter(k=>kinds.includes(k))
  if(kinds.includes('tuba'))return l.id==='annelinn'?['tuba','nurk','maja','kant']:['maja','tuba','nurk','kant'] // a plain hall of a house sells nothing
  const [first,...rest]=(order.length<2?[...order,'nurk']:order).slice(0,4)
  return [first,'maja',...rest,'kant']
}
const shotsOfHouse=['elutuba','maja','vaade','kook','magamistuba','galerii','terrass','garaaz','ohtu','kant']
// The cover in small, for the list.
export const thumb=l=>'/homes/'+l.id+'/kaas.webp?'+photoKey(l)
// The key in the address: new pictures are new to a browser that kept the old ones.
export const photo=(l,kind)=>'/homes/'+l.id+'/'+kind+'.webp?'+photoKey(l)
// What a home's pictures were taken of; the first word stands for how every room looks (B2147: with a ceiling). When it changes, the old ones no longer show that home (tests/portal.test.mjs).
export function photoKey(l){
  let h=5381
  for(const c of JSON.stringify(['lagi',l.x,l.z,l.w,l.d,l.cls,l.rooms,l.sky||0,starter(l)]))h=(h*33^c.charCodeAt(0))>>>0
  return h.toString(36)
}
// ---- The search. '' (or 0) is every one. The page shows a choice only when some home would answer it (garage: B2066).
export const prices=[[0,'Kõik hinnad'],[500,'Kuni €500'],[1000,'Kuni €1000'],[3000,'Kuni €3000'],[6000,'Kuni €6000'],[12000,'Kuni €12 000']]
export const sizes=[[0,'Iga suurus'],[30,'Alates 30 m²'],[60,'Alates 60 m²'],[100,'Alates 100 m²']]
export const roomCounts=[[0,'Tubade arv'],[1,'1 tuba'],[2,'2 tuba'],[3,'3 või rohkem']]
export const sorts=[['odav','Odavamad ees'],['kallis','Kallimad ees'],['suur','Suuremad ees'],['ruut','Odavaim ruutmeeter ees']]
const by={odav:(a,b)=>a.price-b.price,kallis:(a,b)=>b.price-a.price,suur:(a,b)=>b.m2-a.m2,ruut:(a,b)=>a.price/a.m2-b.price/b.m2}
export function search(list,{city='',price=0,size=0,rooms=0,garage=false,sort='odav'}={}){
  return list.filter(l=>(!city||l.city===city)&&(!price||l.price<=price)&&(!size||l.m2>=size)&&(!rooms||(rooms===3?l.rooms>=3:l.rooms===rooms))&&(!garage||l.garage))
    .sort((a,b)=>(by[sort]||by.odav)(a,b)||a.title.localeCompare(b.title,'et'))
}
// ---- What one keeps in this browser: the favourites, and at most three homes side by side.
export const compareMost=3
export function readKept(raw,valid){
  let v={};try{v=JSON.parse(raw)||{}}catch{}
  const ids=a=>Array.isArray(a)?[...new Set(a.filter(valid))]:[]
  return {fav:ids(v.fav),cmp:ids(v.cmp).slice(0,compareMost)}
}
export const flip=(ids,id,most=Infinity)=>ids.includes(id)?ids.filter(q=>q!==id):ids.length<most?[...ids,id]:ids

// ---- The words. What is good about a home and what one should know, from the home itself (the broker tells the same, B2071).
export const perM2=l=>Math.round(l.price/l.m2)
export function traits(l,all=[]){
  const p=plan(l),good=[],bad=[],same=all.filter(q=>q.city===l.city),mean=same.length>2?same.reduce((s,q)=>s+q.price/q.m2,0)/same.length:0,part=mean?l.price/l.m2/mean:1
  if(p.terrace&&!l.house)good.push('Terrass üle terve kodu laiuse')
  if(p.sauna&&!l.house)good.push('Oma saun')
  if(l.house)good.push('Garaaž '+roomOf(l).house.cars.length+' autole, sisse sõidad autoga','Bassein, saun ja '+roomOf(l).floors.length+' korrust')
  if(l.floor>=8)good.push(l.floor+'. korrus: vaade üle katuste')
  if(l.floor===1&&!l.house)good.push('Esimene korrus: tõuksi ei pea trepist üles tassima')
  if(l.garage)good.push('Garaaž on hinna sees')
  if(l.rooms>=3)good.push('Igaühele oma tuba')
  if(part<.8)good.push('Ruutmeeter on siin linnas keskmisest '+Math.round((1-part)*100)+'% odavam')
  if(p.worn)bad.push('Tapeet on kulunud ja lagi ripub paljas pirn')
  if(part>1.25)bad.push('Ruutmeeter on siin linnas keskmisest '+Math.round((part-1)*100)+'% kallim')
  if(l.house)bad.push('Seinad ja põrandad on arhitekti valitud ja jäävad nii')
  if(l.floor===1&&!l.house)bad.push('Möödujad näevad aknast sisse')
  if(l.floor>=3&&l.floors<=5)bad.push('Lifti ei ole, trepp teeb jala tugevaks')
  if(l.floor===l.floors&&l.floors>1&&!l.house)bad.push('Viimane korrus: vihma on kuulda')
  if(l.m2<20)bad.push('Külaline peab ukse vahel ootama')
  if(!good.length)good.push('Võtmed saab kätte samal päeval')
  if(!bad.length)bad.push('Naaber harjutab õhtuti akordionit')
  return {good:good.slice(0,3),bad:bad.slice(0,3)}
}
export const place=l=>l.street+', '+l.area+', '+l.city
export const line=l=>l.m2+' m² · '+(l.rooms===1?'1 tuba':l.rooms+' tuba')+(l.house?' · garaaž '+roomOf(l).house.cars.length+' autole':' · '+l.floor+'/'+l.floors+' korrus')
export const facts=l=>[['Suurus',l.m2+' m²'],['Tubasid',String(l.rooms)],['Korrus',l.house?(l.floor>1?l.floor+'. ja '+(l.floor+1)+'.':'2 korrust'):l.floor+' / '+l.floors],['Ruutmeeter','€'+perM2(l)],['Garaaž',l.garage?(l.house?roomOf(l).house.cars.length+' autot':'olemas'):'ei ole'],['Mööbel',l.house?'arhitekti sisustus või tühi':'lihtne, valitud stiilis või tühi']]
// The comparison: a row for each thing, the best of each marked. better: -1 the smallest wins, 1 the largest.
export function compare(homes){
  const rows=[['Hind',l=>l.price,-1,v=>'€'+v.toLocaleString('et-EE')],['Suurus',l=>l.m2,1,v=>v+' m²'],['Ruutmeeter',perM2,-1,v=>'€'+v],['Tubasid',l=>l.rooms,1,String],['Korrus',l=>l.floor,0,String],['Garaaž',l=>l.garage?1:0,1,v=>v?'jah':'ei'],['Saun',l=>plan(l).sauna?1:0,1,v=>v?'jah':'ei'],['Terrass',l=>plan(l).terrace?1:0,1,v=>v?'jah':'ei']]
  return rows.map(([name,get,better,show])=>{
    const v=homes.map(get),top=better?Math[better<0?'min':'max'](...v):null
    return {name,cells:v.map(q=>({text:show(q),best:!!better&&q===top&&v.some(o=>o!==q)}))}
  })
}
// ---- B2076: how a home can be had: with the plain furniture of its pictures (its price as it is), empty, or in a style, whose
// furniture is counted for this very home. price: what comes on top.
export const looks=[['','Lihtne mööbel'],['tuhi','Tühi'],...styleIds.map(s=>[s,homeStyles[s].name])]
export function lookOf(l,look){
  if(l.house)return {name:look?'Tühi':'Arhitekti sisustus',price:0,items:look?[]:starter(l).items,words:look?'Paljad seinad: sisustad kõik ise.':starter(l).items.length+' eset jääb sisse, hind ei muutu. Kõike võid ümber tõsta.'}
  if(look===''||look==='tuhi')return {name:looks.find(q=>q[0]===look)[1],price:0,items:look?[]:starter(l).items,words:look?'Paljad seinad: sisustad kõik ise. Tasuta mööbel ootab kataloogis.':'Mööbel piltidelt jääb sisse, hind ei muutu.'}
  const p=packageOf(roomOf(l),look,l.id)
  return {name:homeStyles[look].name,price:p.price,count:p.count,items:p.layout.items,words:homeStyles[look].words+'. '+p.count+' eset, iga ese jääb sulle ja seda saab pärast eraldi muuta.',style:look}
}
// ---- The plan's drawing in metres: rooms, walls, furniture and the door, the entrance down as one walks in.
const tints={tuba:'#f1dfb4',elutuba:'#f6d9b8',magamistuba:'#cfdcf0',lastetuba:'#d6e8c8',terrass:'#dcc6a6',saun:'#e2ad78'}
export function drawing(l,items=starter(l).items,f=0){
  if(l.house)return houseDrawing(l,items,f)
  const p=plan(l),furniture=items.filter(o=>(catalog[o.t].at||'floor')==='floor').map(o=>{const c=catalog[o.t],b=bounds(o);return {x:o.x-b.w/2,z:o.z-b.d/2,w:b.w,d:b.d,flat:!!c.flat}})
  return {w:l.w,d:l.d,
    rooms:p.zones.filter(q=>tints[q.kind]).map(q=>({x:q.x-q.w/2,z:q.z-q.d/2,w:q.w,d:q.d,kind:q.kind,fill:tints[q.kind],name:q.kind==='elutuba'?'Elutuba':roomNames[q.kind]})),
    furniture,walls:p.walls.map(q=>({x:q.x-(q.w||.14)/2,z:q.z-(q.d||.14)/2,w:q.w||.14,d:q.d||.14,glass:!!q.glass}))}
}

// B2074: one floor of a luxury home: every room by its own name, the pool, the door.
export const floorsOf=l=>l.house?roomOf(l).floors.map(q=>q.name):['']
export const looksOf=l=>l.house?[['','Arhitekti sisustus'],['tuhi','Tühi']]:looks
const houseTints={...tints,esik:'#eadcc0',köök:'#f6d9b8',vannituba:'#cfe6e4',garaaž:'#cfd3d6',galerii:'#eadcc0',koridor:'#eadcc0',töötuba:'#e3dcef',külalistuba:'#d6e8c8'}
function houseDrawing(l,items,f){
  const h=roomOf(l).house,q=h.floors[f],rect=b=>({x:b.x-b.w/2,z:b.z-b.d/2,w:b.w,d:b.d})
  return {w:l.w,d:l.d,house:true,door:f?null:h.door,
    rooms:[...[...q.zones].sort((a,b)=>b.w*b.d-a.w*a.d).map(z=>({...rect(z),kind:z.kind,fill:houseTints[z.kind]||'#efe3cc',name:z.name})),
      ...h.pools.filter(b=>Math.abs(b.y-q.y)<1).map(b=>({...rect(b),kind:'bassein',fill:'#7fc6d8',name:'Bassein'})),...h.stairs.filter(b=>b.f===f).map(b=>({...rect(b),kind:'trepp',fill:'#a98a63',name:''}))],
    furniture:items.filter(o=>(o.f||0)===f&&(catalog[o.t].at||'floor')==='floor').map(o=>({...rect({...bounds(o),x:o.x,z:o.z}),flat:!!catalog[o.t].flat})),
    walls:q.walls.map(b=>({...rect(b),glass:!!b.glass}))}
}
