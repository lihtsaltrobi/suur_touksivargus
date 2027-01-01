// B2345: Paadikai Märg Varvas at Lennusadam (docs/salon.md): the boats of craft-types.js and the yacht on show in the water; everything one does there is
// sale-yard.js. Here are the looks: the pontoon with its fingers, the bridge from the shore, the hut with the wet foot on its roof, and the words; and
// what a quay needs that a yard does not: its decks to walk on, its hulls in the way of boats, the way out of the water.
import {box,cyl,orb,group,sign,lit} from './art.js'
import {LAMP,ROOM} from './lit-rules.js'
import {litLevel} from './art.js'
import {flag} from './cloth-flags.js' // B2386
import {boatModel} from './boats.js'
import {boats,ride} from './boat-rules.js'
import {bodiesOf} from './craft-body-rules.js'
import {layouts} from './seats.js'
import {ready} from './vessel-model.js'
import {sail,besideHull,toShip,helm} from './yacht-rules.js'
import {display,unshow,ships} from './yacht.js'
import {quay as Y,decks,bridge,bridgeTop,bed,deckTop,saleDecks,onDecks,world} from './sale-yard-rules.js'
import {yard} from './sale-yard.js'
import {sources,thing} from './street-mirror.js'
import * as say from './boat-quay-lines.js'
import {G,p,w,town,distance,onFrame,onPrompt,onKey,onSetup,ask,testApi} from './game.js'

const dark=0x22303f,plank=0xb98f5e,plank2=0xa97f50,steel=0x8f959c,gold=0xf2b632,red=0xc0452f,cream=0xf4efe2,skin=0xe9b18a,blue=0x4fa3d8
const site=Y.site,yacht='naidisjaht',isYacht=t=>!boats[t]
const ground=(x,z)=>town.height(x,z)

// ---- What it looks like. u is x and v is z in the quay's own metres; y over the bed of the sea.
const posts=[-48,-39.5,-30,-18,-8,4.5,20.5]
function lamp(o,u,y,v){cyl(o,dark,u,y+1.5,v,.12,3,.12);box(o,dark,u,y+3.02,v,.5,.1,.5);lit(o,0xffe2ae,LAMP,u,y+2.84,v,.3,.26,.3)}
function ring(o,u,y,v){box(o,cream,u,y+.75,v,.1,1.5,.1);for(let i=0;i<8;i++){const a=i*Math.PI/4;box(o,i%2?red:cream,u+Math.cos(a)*.3,y+1.2+Math.sin(a)*.3,v+.09,.27,.14,.12).rotation.z=a+Math.PI/2}}
function planks(o,q){
  // The boards lie across the way one walks.
  const long=q.w>q.d,l=long?q.w:q.d,n=Math.round(l/.8),s=l/n
  for(let i=0;i<n;i++){const k=-l/2+(i+.5)*s;box(o,i%2?plank:plank2,q.u+(long?k:0),deckTop-.05,q.v+(long?0:k),long?s-.05:q.w,.1,long?q.d:s-.05)}
  box(o,steel,q.u,deckTop-.35,q.v,q.w-.16,.5,q.d-.16)
}
function decor(g,o,Q,{post,block,high}){
  const D=deckTop
  for(const q of decks)planks(o,q)
  // The bridge from the shore, in lengths that follow the ground.
  const at=v=>bridgeTop(v,bed,ground(site.x,site.z+v))-site.y
  for(let i=0,n=10,s=(bridge.to-bridge.from)/n;i<n;i++){
    const v0=bridge.from+i*s,a=at(v0),b=at(v0+s),k=group(o,bridge.u,(a+b)/2,v0+s/2);k.rotation.x=-Math.atan2(b-a,s)
    for(const d of [-1,1]){const u=d*(bridge.w/2-.08),v=v0+s/2;block(u,v,.12,s,(a+b)/2+1-high(u,v))} // nobody walks through the rail
    const long=Math.hypot(s,b-a)+.02;for(const d of [0,1])box(k,d?plank:plank2,0,-.05,(d-.5)*long/2,bridge.w,.1,long/2-.03)
    for(const d of [-1,1]){box(k,cream,d*(bridge.w/2-.08),1,0,.09,.09,long);box(k,cream,d*(bridge.w/2-.08),.5,0,.05,.05,long);box(k,dark,d*(bridge.w/2-.08),.5,-long/2,.1,1.1,.1)}
  }
  // Where it begins: posts with the name over them, to be read from the shore and from the pontoon.
  const G1=Y.gate,y=D
  for(const d of [-1,1]){const u=G1.u+d*G1.wide/2;cyl(o,dark,u,y+1.9,G1.v-1.9,.26,3.9,.26);cyl(o,cream,u,y+1.2,G1.v-1.9,.29,.3,.29);cyl(o,cream,u,y+2.2,G1.v-1.9,.29,.3,.29);post(u,G1.v-1.9,.4,4)}
  box(o,dark,G1.u,y+4.2,G1.v-1.9,8.4,1.25,.26);lit(o,0xffe2ae,LAMP,G1.u,y+3.52,G1.v-1.9,7.6,.07,.16)
  for(const d of [0,1]){const s=group(g,G1.u,y,G1.v-1.9,d*Math.PI);sign(s,'MÄRG VARVAS',0,4.4,.15,7.6,.66,'#22303f','#f2b632');sign(s,'Paadikai · astu pardale · proovisõit tasuta',0,3.86,.15,7.8,.32,'#22303f','#ffffff')}
  // Lamps, bollards with a line round them, lifebuoys.
  for(const u of posts){lamp(o,u,D,10.6);post(u,10.6,.25,3)}
  for(const u of [-50.6,-42.6,-37.2,-29,-17,-6.6,3.9,14.4]){cyl(o,dark,u,D+.2,4.35,.26,.4,.26);cyl(o,dark,u,D+.42,4.35,.4,.08,.4);cyl(o,cream,u,D+.1,4.35,.36,.12,.36)}
  for(const u of [-34,-12,17.6])ring(o,u,D,10.7)
  // The long finger, where what is sold waits: its lights at the end, a board that says so.
  for(const v of [-6,-15.6,-25.2]){cyl(o,dark,22.3,D+.2,v,.22,.4,.22);cyl(o,cream,22.3,D+.1,v,.32,.1,.32)}
  lamp(o,23.2,D,-34.6);lamp(o,23.2,D,-15);lit(o,0x7dff9a,LAMP,22.2,D+.3,-34.7,.2,.3,.2)
  {const s=group(g,22.75,D,2.6);box(o,dark,22.75,D+.8,2.6,.1,1.6,.1);box(o,dark,22.75,D+1.65,2.6,1.44,.6,.08);sign(s,'Müüdud paadid',0,1.76,.05,1.3,.24,'#22303f','#ffffff');sign(s,'ootavad siin',0,1.5,.05,1.3,.2,'#22303f','#f2c94c')}
  // The word at the yacht's stern.
  {box(o,dark,-35.4,D+.7,4.6,.08,1.4,.08);box(o,dark,-35.4,D+1.5,4.6,2.1,.72,.07);const s=group(g,-35.4,D,4.64);sign(s,'Tule pardale!',0,1.64,.05,1.9,.3,'#22303f','#f2c94c');sign(s,'Vaatamine on tasuta',0,1.34,.05,1.9,.2,'#22303f','#ffffff');post(-35.4,4.6,.3,1.8)}
  // The hut, blue and white boards, open to the pontoon; a counter in it.
  const F=Y.office,k=group(o,F.u,D,F.v,F.a)
  box(k,plank2,0,.05,0,7.2,.1,4.4);for(let i=0;i<12;i++)box(k,i%2?blue:cream,-3.03+i*.55,1.6,-1.7,.55,3,.16);for(const d of [-1,1])for(let i=0;i<5;i++)box(k,i%2?blue:cream,d*3.3,1.6,-1.45+i*.5,.16,3,.5)
  for(const d of [-1,1])lit(k,0x9fc4c9,ROOM,d*3.31,1.95,-.45,.2,1.1,1.3)
  for(const d of [-1,1])box(k,dark,d*3.2,1.6,1.9,.16,3.2,.16)
  box(k,dark,0,3.25,.1,7.6,.26,4.6);box(k,red,0,3,2.42,7.6,.62,.1);box(k,plank,0,.62,1,5.4,1,.7);box(k,cream,0,1.16,1,5.6,.08,.9)
  box(k,dark,-1.7,1.38,1,.6,.4,.05);cyl(k,0xffffff,1.6,1.27,1,.12,.15,.12);cyl(k,blue,2.1,1.3,.9,.3,.22,.3)
  box(k,0x7a4a2b,0,2.05,-1.58,4.6,1.4,.06);for(let i=0;i<4;i++)cyl(k,[cream,red,gold,blue][i],-1.7+i*1.13,2.05,-1.5,.62,.1,.62).rotation.x=Math.PI/2
  lit(k,0xffe2ae,LAMP,0,3.08,.6,4.6,.06,.4)
  const s=group(g,F.u,D,F.v,F.a);sign(s,'PAADID · JAHID',0,3,2.48,6.2,.48,'#c0452f','#ffffff');block(F.u,F.v,6.8,4.2,3.4,F.a)
  // On its roof the foot the quay is named after, wet.
  const f=group(o,F.u,D+3.4,F.v+.2);box(f,dark,0,.1,0,1.8,.2,1.4)
  orb(f,skin,0,.85,0,1.15,1.5,.95);orb(f,skin,.05,1.75,0,1.1,1.6,.8);orb(f,skin,.05,2.45,0,1.62,1.1,.85)
  for(const [x,h,r] of [[-.62,3.12,.62],[-.13,3.28,.42],[.24,3.2,.38],[.56,3.05,.34],[.83,2.84,.3]]){orb(f,skin,x,h,.02,r,r*1.35,r);for(const d of [-1,1])orb(f,cream,x,h+r*.3,d*r*.36,r*.5,r*.5,r*.32)}
  for(const [x,h,r] of [[-1.15,2.7,.3],[1.2,2.15,.26],[-.95,1.5,.22],[1.05,3.3,.24]])orb(f,blue,x,h,.1,r,r*1.5,r)
  // Things of a quay: crates, a coil of rope, a net's floats, a gull that has been here longer than Priidik.
  for(const [u,v,c] of [[-10.6,10.3,0x2f6f9f],[-10.6,9.5,red],[7.2,10.4,0x2f6f9f]]){box(o,c,u,D+.2,v,.9,.36,.6);box(o,dark,u,D+.36,v,.78,.06,.48)}
  block(-10.6,9.9,1,1.5,.45);cyl(o,cream,-41.5,D+.1,10.2,.9,.2,.9);cyl(o,plank2,-41.5,D+.13,10.2,.5,.2,.5)
  {const u=20.5,h=D+3.07;orb(o,cream,u,h+.24,10.6,.24,.24,.5);orb(o,cream,u,h+.42,10.38,.17,.17,.18);box(o,gold,u,h+.41,10.24,.05,.05,.14);for(const d of [-1,1]){box(o,0x9aa3ab,u+d*.12,h+.27,10.66,.05,.16,.44);box(o,gold,u+d*.05,h+.05,10.6,.03,.14,.03)}}
  // A mast with a row of flags.
  {const u=-23.2,v=10.5;cyl(o,cream,u,D+4,v,.14,8,.14);post(u,v,.3,8);for(let i=0;i<7;i++){const k=.2+i*1.15;flag({on:g,from:o,at:[u+.03+.613*k,D+7.82-.79*k,v],up:[-.613,.79,0],size:[.62,.5],mast:.015,look:[red,cream,blue,gold,0x2e6b57][i%5],high:6})}const l=group(o,u+2.6,D+4.5,v);box(l,dark,0,0,0,.03,8.4,.03).rotation.z=.66}
}
const seatsOf=t=>layouts[t].seats.length+1,kmh=t=>Math.round(boats[t].speed*3.6),knots=Math.round(sail.speed*1.944)
const varvas=yard(Y,{
  icon:'⛵',say,decor,afloat:ride,seat:0,eye:()=>1.66,side:t=>t==='kala'?.6:0, // past the mast
  ready:()=>ready('ships'),
  model(o,type,color,q){if(isYacht(type))display(yacht,world(Y,q),color);else boatModel(o,type,color)},
  gone:()=>unshow(yacht),
  cabin:o=>group(o),body:t=>isYacht(t)?[]:bodiesOf(t),
  foot(x,z){if(!onDecks(x,z))return null;const v=z-site.z,base=bed;return v>bridge.from?bridgeTop(v,base,ground(x,z)):base+deckTop},
  tries:t=>!isYacht(t),
  sway(shows){for(const q of shows)if(q.o&&!isYacht(q.type)){q.o.position.y=q.y+Math.sin(G.elapsed*1.3+q.u)*.035;q.o.rotation.z=Math.sin(G.elapsed*.9+q.u)*.014}},
  eyeAt:t=>isYacht(t)?[33,25,9]:[-1.5,10.2,3.1],
  keeper:{gear:4,bag:3,model:0,skin:0,hair:0,hairColor:6,jewel:0,fit:[9,3,1,5,2,2]},
  short:t=>isYacht(t)?'52 m · 3 kajutit · '+knots+' sõlme':seatsOf(t)+' kohta · '+kmh(t)+' km/h'+(boats[t].sails?' + tuul':''),
  facts:t=>isYacht(t)?[['Pikkus','52 m'],['Kajuteid','3'],['Kiirus',knots+' sõlme'],['Pardal','mullivann, baar, kopteriplats, kummipaat'],['Laevaluba','pole vaja']]
    :[['Kohti',String(seatsOf(t))],['Kiirus',kmh(t)+' km/h'+(boats[t].sails?' mootoriga, purjega tuule järgi':'')],['Paadiluba','pole vaja']],
  words:{place:'Paadikai',not:'ei sõideta',pick:'Vali paat',all:'Paadid ja jaht',yours:'Sinu valik',show:'Tahan paati valida',trial:'Proovisõit',enter:'Astu pardale',leave:'Astu kaile · F proovi või osta',
    police:'Politsei otsib sind: osta ja ära sõita saad, proovisõitu nii kaua ei anta.',
    waits:t=>isYacht(t)?'Ostetud jaht ootab kai lääneotsas, ahter kai vastas. Hiljem tood selle telefonist lahele.':'Ostetud paat ootab siin pika silla ääres. Hiljem tood selle telefonist lähima kalda äärde.',
    full:t=>isYacht(t)?'Jahi koht on praegu kinni: ostetud jahi tood telefonist lahele, kui oled mere ääres.':'Paadikohad on praegu kinni: ostetud paadi tood telefonist enda juurde.',
    harm:t=>isYacht(t)?'Jahiga proovisõitu ei tehta. Käi see enne läbi: astu ahtrist pardale, salong on trepist üles, kajutid all.':'Kui lähed põhja, oled kohe siin tagasi, terve ja tasuta.',
    stands:t=>isYacht(t)?'Jaht on sinu ja ootab kai lääneotsas':'Paat on sinu ja ootab pika silla ääres',
    phone:t=>(isYacht(t)?'Jaht on sinu':'Paat on sinu')+' · too see telefonist „Sõidukid“ alt'}
})
onFrame(343.9,varvas.frame)
onFrame(206.6,()=>{const k=varvas.keys();if(k)G.courtKeys=k})
onFrame(505.6,varvas.view)
onKey(58.6,e=>varvas.key(e))
onPrompt(159.7,()=>varvas.prompt(ask))

// ---- The decks are there with the ground, whether the quay is built or not, so nobody falls through who comes by the map or a reload.
let floors=[],since=-9
const here=()=>!w.game&&p.room==='city'&&distance(site)<130
onFrame(205.1,()=>{
  if(!here())return
  if(G.elapsed-since>.5||!floors.length){since=G.elapsed;floors=saleDecks(ground)}
  G.walls.push(...floors)
})
// As on a ferry's deck (ferry.js 206): nobody up here swims, and while the ground of this place is not here yet (one is back from afar, or its tile is
// made anew) there is sea under it, not the street 14 m up.
onFrame(206.1,()=>{if(here()&&p.y>bed+deckTop-.4&&p.y<bed+deckTop+3&&onDecks(p.x,p.z,.3))G.onFerry=true})
// Out of the water: onto the deck beside one, at its edge.
const landing=()=>{
  let best=null,least=2
  for(const q of decks){
    const u=p.x-site.x-q.u,v=p.z-site.z-q.v,c=(k,l)=>Math.max(-l/2+.5,Math.min(l/2-.5,k)),x=c(u,q.w),z=c(v,q.d),d=Math.hypot(Math.max(0,Math.abs(u)-q.w/2),Math.max(0,Math.abs(v)-q.d/2))
    if(d<least){least=d;best={x:site.x+q.u+x,z:site.z+q.v+z}}
  }
  return best
}
const lift=q=>{Object.assign(p,{x:q.x,z:q.z,y:bed+deckTop+.02,swimming:false});G.vy=0;G.grounded=true}
onPrompt(169.3,()=>{
  if(!p.swimming||!here()||p.ride||p.seat||G.boat||G.heli)return false
  const q=landing();return q&&ask('E','Roni kaile',()=>lift(q))
})
// The yacht on show: at its wheel one may ask what it costs; one who is in the water where its hull is (the quay came over a swimmer) stands on the quay.
const inside=()=>{const s=ships.get(yacht);return s&&distance(s.pose)<34?toShip(s.pose,p.x,p.y,p.z):null}
onPrompt(159.8,()=>{
  if(p.ride||p.seat||p.carry||w.game||p.room!=='city')return
  const l=inside();if(l&&Math.hypot(l.x-helm.x,l.z-helm.z)<1.3&&Math.abs(l.y-helm.y)<.7)return ask('E','Jaht Merineitsi · hind ja värv',()=>{varvas.test.pick('merineitsi');varvas.test.open('sinu')})
})
onFrame(344.2,()=>{
  if(!p.swimming||!here()||G.boat)return
  const l=inside();if(l&&l.y<.4&&besideHull(l.x,l.z)<-.6)lift({x:site.x-33+l.x,z:site.z+7})
})

// ---- For the boats that sail here: the decks and what lies at them stop a hull (ships.js does the same for the jetties).
const lies=Y.shows.filter(q=>boats[q.type]).map(q=>({...world(Y,q),...boats[q.type]}))
onSetup(()=>{
  const was=town.hulls
  town.hulls=(x,z)=>{
    if(was?.(x,z))return true
    if(Math.abs(x-site.x)>60||Math.abs(z-site.z)>50)return false
    return onDecks(x,z,.2)||lies.some(b=>{const c=Math.cos(b.a),n=Math.sin(b.a),dx=x-b.x,dz=z-b.z;return Math.abs(dx*c-dz*n)<b.beam/2+.2&&Math.abs(dx*n+dz*c)<b.length/2+.2})
  }
})
sources.push(eye=>{
  if(!varvas.test.built||Math.hypot(eye.x-site.x,eye.z-site.z)>120)return
  const y=bed;for(const q of decks)thing(site.x+q.u,y+deckTop-.6,site.z+q.v,.6,0,q.w/2,q.d/2,0x8f7a5c,true)
  for(const b of lies)thing(b.x,y+ride-.2,b.z,.9,b.a,b.beam*.45,b.length*.45,0xe9e4d4)
})
testApi({boatQuay:Object.assign(varvas.test,{inside})})
// The lamps light the planks and whoever stands there (night.js): the four nearest.
const lamps=[...posts.map(u=>[u,10.6]),[23.2,-15],[23.2,-34.6]].map(([u,v])=>({...world(Y,{u,v}),r:3.4,g:2.6,b:1.6}))
const shipLamps=G.shipLamps,lit4=[];let litAt=-9
G.shipLamps=()=>{
  const list=shipLamps?.()||[]
  if(litLevel.value<=0||distance(site)>60)return list
  if(Math.abs(G.elapsed-litAt)>.3){litAt=G.elapsed;const y=bed+deckTop;lit4.length=0;lit4.push(...lamps.sort((a,b)=>distance(a)-distance(b)).slice(0,4));for(const q of lit4){q.y=y+2.8;q.foot=y}}
  return [...list,...lit4]
}
