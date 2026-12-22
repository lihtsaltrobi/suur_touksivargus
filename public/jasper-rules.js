// B1571: Jasper's car workshop on Laki tänav, Tallinn (Kristiine side, by the Mustamäe edge). Jasper (made up) has a
// list of cars he wants. A car on the list, driven into his bay, is bought whole: paid by how rare it is, struck off the
// player's own list (the server keeps the list per identity, server/jasper.mjs) and gone for everybody. The whole list
// done is the mission and a bonus. He pays more than Kapajev's chop shop in Tartu (kapajev-rules.js), but only for what
// is on the list; anything else he sends to Kapajev. Three of the cars are rare: each stands in one place only, at
// certain hours of the city clock. Pure rules, so node tests and the server import them; jasper-art.js builds the
// workshop, jasper.js plays it. His lines are voiced (tools/voice-lines.mjs lists `voiced` with the man's voice).
import {takes} from './kapajev-rules.js'
import {cars} from './parody-names.js'

export const name='Jasper'
// The frame: Laki as the game has it (cities.bin, tile -10,7/8: the two-lane piece from Kadaka tee to the south),
// u along the road towards the north-west, v across it to the west, 0 on its middle line. The plot north of the big
// low building of Laki 14 (the hardware store, OSM industrial, 6.4 m) is empty between the pavement (v ≈ 12) and the
// little kiosk of Laki 16 (v > 53), and from the store's drive (u ≈ −13) to the service road (u ≈ 37).
const O={x:-2936.26,z:2232.57},U=[-.4382,.8988],V=[-U[1],U[0]]
export const frame={...O,a:Math.atan2(-U[1],U[0])}
export const world=(u,v)=>({x:O.x+u*U[0]+v*V[0],z:O.z+u*U[1]+v*V[1]})
export const local=(x,z)=>{const dx=x-O.x,dz=z-O.z;return {u:dx*U[0]+dz*U[1],v:dx*V[0]+dz*V[1]}}
// The workshop: 12 × 12 m, 4.4 m high, its wide door (7 m) to the road; the bay for the car behind it.
export const shop={u0:-4,u1:8,v0:16,v1:28,h:4.4,wall:.25,door:[-3.4,3.6],doorH:3.4}
export const bay={u:0,v0:18.2,v1:26}
// The heading of a car driven nose first into the bay, or of someone walking in: the game moves along (−sin a, −cos a).
export const into=Math.atan2(-V[0],-V[1])
export const middle=world((shop.u0+shop.u1)/2,(shop.v0+shop.v1)/2)
export const door=world((shop.door[0]+shop.door[1])/2,shop.v0)
export const apron=world((shop.door[0]+shop.door[1])/2,shop.v0-6)
// Jasper stands inside by the right of the door, beside the bay; the list hangs on the back wall facing the door.
export const jasper={u:5.2,v:19.6}
export const spot=world(jasper.u,jasper.v)
export const board={u:4.6,v:shop.v1-shop.wall-.05,y:2,w:2.8,h:2.1}
export const reach=3,sellReach=26
// The hardware store's pylon by the pavement in front of it (a made-up name, no real chain).
export const store={name:'Kruvikuningas',u:-9,v:15.5}
export const look={model:0,skin:1,hair:2,hairColor:2,gear:0,bag:3,jewel:0,fit:[10,3,1,3,2,2]}
export const owns=(t,{x,z}=middle)=>Math.round(x/300)*300===t.x&&Math.round(z/300)*300===t.z
export const clear=[middle.x,middle.z,13] // trees, benches and parked scooters keep off the workshop and its apron

// A car stands in the bay: its middle in it, nose either way along it (into the shop or backed in).
export function inBay(v){
  if(!v||!Number.isFinite(v.x)||!Number.isFinite(v.z))return false
  const q=local(v.x,v.z),a=Number.isFinite(v.a)?v.a:0,turn=Math.abs(Math.sin(a)*V[1]-Math.cos(a)*V[0])
  return Math.abs(q.u-bay.u)<1.8&&q.v>bay.v0&&q.v<bay.v1&&turn<.45
}

// ---- The rare cars: each in one place only, and only in its hours of the city day (minutes 0…1440, from…to, maybe
// over midnight). A free spot each: a pensioner's yard in Jõgeva, empty places in car parks in Pärnu and Haapsalu
// (car-parks-rules.js parkedIn() leaves them free), checked against the tiles.
export const rare={
  kuldnokk:{name:'Kuldnokk 1500',type:'Wagon',color:0xc9a64a,x:96702.39,z:74792.95,a:1.9086,from:360,to:540,
    town:'Jõgeva',where:'Jõgeval Põllu tänaval vanahärra hoovis',when:'hommikul 6–9'},
  oolind:{name:'Lambaorgini Öölind',type:'Sport',color:0x14182a,x:-12887.89,z:118377.53,a:4.1033,from:1320,to:180,
    town:'Pärnu',where:'Pärnus Mere puiestee parklas',when:'öösel 22–3'},
  kajakas:{name:'Põrsas Kajakas',type:'Coupe',color:0xeae2c6,x:-68198.9,z:55126.88,a:1.8431,from:720,to:960,
    town:'Haapsalu',where:'Haapsalus veetorni juures parklas',when:'keskpäeval 12–16'},
}
export const rareId=key=>'rare:'+key
export const rareOf=id=>typeof id==='string'&&id.startsWith('rare:')&&Object.hasOwn(rare,id.slice(5))?id.slice(5):''
export const rareName=id=>rare[rareOf(id)]?.name||''
export const hours=(r,minutes)=>r.from<=r.to?minutes>=r.from&&minutes<r.to:minutes>=r.from||minutes<r.to
// The ride as it stands at home.
export const parked=key=>{const r=rare[key];return {id:rareId(key),type:r.type,color:r.color,x:r.x,z:r.z,a:r.a}}

// ---- The list: the ordinary makes by body (parody-names.js), then the rare ones. Paid by rarity.
export const list=[
  {id:'karbes',type:'Car',pay:220},
  {id:'kombi',type:'Estate',pay:280},
  {id:'podra',type:'SUV',pay:400},
  {id:'tuuli',type:'Sport',pay:650},
  {id:'porsas',type:'Coupe',pay:700},
  {id:'tsilli',type:'Crossover',pay:750},
  {id:'kuldnokk',rare:'kuldnokk',pay:1500},
  {id:'oolind',rare:'oolind',pay:1700},
  {id:'kajakas',rare:'kajakas',pay:1900},
].map(q=>({...q,name:q.rare?rare[q.rare].name:cars[q.type],type:q.type||rare[q.rare].type}))
export const bonus=2000
export const item=id=>list.find(q=>q.id===id)||null
// The stored list of a player: the ids done, known ones only, each once, in list order.
export const tidy=done=>Array.isArray(done)?list.filter(q=>done.includes(q.id)).map(q=>q.id):[]
export const complete=done=>tidy(done).length===list.length
export const left=done=>list.filter(q=>!tidy(done).includes(q.id))
// Which open item a car is: a rare car is its own item first, then (once that is done) its body's ordinary one;
// any other car only the ordinary one of its body. Patrol cars, MUPO cars and sunk ones never (Kapajev's takes()).
export function match(v,done=[]){
  if(!takes(v))return null
  const open=left(done),key=rareOf(v.id)
  return key&&open.find(q=>q.rare===key)||open.find(q=>!q.rare&&q.type===v.type)||null
}
// Why a car in the bay is no sale, as a line for Jasper (null when it is).
export function refuse(v,done=[]){
  if(!takes(v))return lines.no
  if(match(v,done))return null
  return list.some(q=>q.type===v.type&&!q.rare||q.rare&&q.rare===rareOf(v.id))?lines.had:lines.kapajev
}
export const total=()=>list.reduce((s,q)=>s+q.pay,0)

// ---- What he says.
export const lines={
  hello:'Tere, sõber! Jasperi töökoda. Siin parandame ja ostame.',
  board:'Vaata tahvlit. Need autod on mul nimekirjas.',
  ask:'Ma ei küsi, kust auto tuleb. Ma küsin, kas see on nimekirjas.',
  shop:'Naelad on kõrval poes. Autod on minu juures.',
  thanks:['Ilus masin! Raha on sinu.','Just seda ma otsisin. Tõmban nimekirjast maha.','Kena. Klient juba ootab.'],
  rare:['Oi-oi! Selline haruldus! Kust sa selle said?','Seda autot pole ma aastaid näinud. Hästi tehtud!'],
  kapajev:'Seda mul nimekirjas pole. Vii see Tartusse Kapajevile.',
  had:'See on mul juba olemas. Too midagi muud.',
  no:'Sellist autot ma ei osta. Vii see minema.',
  done:'Nimekiri on täis! Sa oled parim, keda ma tean.',
  broke:'Mul pole praegu nii palju sularaha. Tule hiljem tagasi.',
  hot:'Politsei on sul sabas. Ära too neid minu ukse taha!',
  out:'Tule autost välja, siis räägime.',
  tips:{
    kuldnokk:'Jõgeval on üks vanahärra, kes peseb hommikuti oma Kuldnokka.',
    oolind:'Pärnus seisab öösiti mere ääres üks tumesinine Öölind.',
    kajakas:'Haapsalus seisab keskpäeval veetorni juures üks kreemikas Kajakas.',
  },
}
export const voiced=[lines.hello,lines.board,lines.ask,lines.shop,...lines.thanks,...lines.rare,lines.kapajev,lines.had,lines.no,lines.done,
  lines.broke,lines.hot,lines.out,...Object.values(lines.tips)]
export const lineAt=(l,n)=>l[((n%l.length)+l.length)%l.length]
