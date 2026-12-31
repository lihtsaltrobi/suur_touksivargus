import {fit} from './goal-rules.js'
import {group,box,orb,cyl,sign,pedestrian} from './art.js'
import {owns,frame,spot} from './venues.js'
import {deed,testApi} from './game.js'
import {upstairs} from './office-rules.js'
import {stand} from './bake-rules.js'
import {moving} from './freeze.js'
import {folk,isDown} from './folk.js'
import {straight,distanceText} from './distance-rules.js'
import {goods,begin,pick,pay,deliver,missing,total,cost,listText,shop,shelves,spotAt,till,tillSpot,fridge} from './errand-rules.js'
import {late} from './build-steps.js'

// B861: the grocery shop by Kupee street, the office fridge with its shopping list
// and the errand between them. The rules are in errand-rules.js.
const place=frame(shop.x,shop.z,shop.a)
const points=shelves.map(s=>({k:s.k,...place.world(spotAt(s).x,spotAt(s).z)}))
const counter=place.world(tillSpot.x,tillSpot.z),door=place.world(0,-shop.d/2),home=spot([fridge.u+1.2,fridge.v])

const looks={
  milk(g){box(g,0xf7fafc,0,.16,0,.15,.32,.15);box(g,0x2f7fd6,0,.12,0,.155,.12,.155)},
  bread(g){orb(g,0xb9773a,0,.1,0,.3,.2,.2)},
  coffee(g){box(g,0x6b2d1f,0,.16,0,.2,.32,.12);box(g,0xe9d3a6,0,.17,-.061,.14,.12,.01)},
  cheese(g){cyl(g,0xf2c230,0,.08,0,.28,.14,.28)},
  apples(g){orb(g,0xc9342b,0,.09,0,.18,.17,.18)},
  bananas(g){box(g,0xf3d23b,0,.07,0,.28,.09,.1).rotation.y=.4},
  pears(g){orb(g,0xa9bf3a,0,.08,0,.17,.16,.17);orb(g,0xa9bf3a,0,.18,0,.1,.13,.1)},
  grapes(g){for(const [x,y,z] of [[0,.06,0],[.06,.09,.03],[-.06,.09,.02],[0,.14,0],[.02,.09,-.06]])orb(g,0x6b3a8f,x,y,z,.1,.1,.1)},
}

let cashier=null
// Drawn by the tile it stands in. The front is open so the camera has room.
// B1982: a shelf and a sign a step: built in one go it held a console for 18 ms.
export function* grocery(t,solid){
  const {x,z,a,w,d}=shop
  if(!owns(t.x,t.z,x,z))return
  // The floor lies just above the highest ground below it, and players stand on it.
  let y=t.height(x,z)
  for(const u of [-1,0,1])for(const v of [-1.5,0,1]){const q=place.world(u*w/2,v*d/2);y=Math.max(y,t.height(q.x,q.z))}
  const g=group(t.g,x,y,z,a),wall=0xf2ede2,green=0x1f8a5b,middle=place.world(0,-.6)
  t.keep.push([x,z,9.5])
  const block=(u,v,wide,deep,h,color)=>{box(g,color,u,h/2,v,wide,h,deep);const q=place.world(u,v);t.solids.push(solid(q.x,q.z,wide,deep,y+h,a))}
  box(g,0xcfc8ba,0,-.14,-.6,w+.6,.4,d+2);t.solids.push(solid(middle.x,middle.z,w+.6,d+2,y+.06,a))
  block(0,d/2,w,.3,3.6,wall)
  for(const side of [-1,1])block(side*w/2,0,.3,d,3.6,wall)
  box(g,green,0,3.75,-.3,w+.8,.3,d+1.4)
  t.solids.push({...solid(...Object.values(place.world(0,-.3)),w+.8,d+1.4,y+3.9,a),base:y+3.5})
  box(g,green,0,3.3,-d/2-.75,w+.8,.7,.16)
  sign(g,'TOIDUPOOD 62',0,3.32,-d/2-.85,5.6,.6,'#1f8a5b','#ffffff').rotation.y=Math.PI
  for(const s of shelves){
    if(late())yield
    const r=group(g,s.x,0,s.z,s.a)
    box(r,0x8a6a48,0,.5,.1,1.9,1,.8);box(r,0x6f5336,0,1.55,.42,1.9,1.1,.12);box(r,0x8a6a48,0,1.62,.2,1.9,.06,.5)
    for(let i=0;i<4;i++)looks[s.k](group(r,-.66+i*.44,1,-.08))
    for(let i=0;i<4;i++)looks[s.k](group(r,-.66+i*.44,1.65,.2))
    sign(r,goods[s.k].name+' · €'+goods[s.k].price,0,2.4,.34,1.8,.34,'#ffffff','#14543a').rotation.y=Math.PI
    const q=place.world(s.x+.1*Math.sin(s.a),s.z+.1*Math.cos(s.a));t.solids.push(solid(q.x,q.z,1.9,.8,y+1.7,a+s.a))
  }
  if(late())yield
  block(till.x,till.z,2.4,.8,1.05,0x3d4a5c)
  box(g,0x202838,till.x+.6,1.25,till.z,.5,.4,.4);sign(g,'KASSA',till.x,.62,till.z-.41,1.2,.36,'#ffce36','#202838').rotation.y=Math.PI
  // B862: the baking stand, flour sacks and eggs; pantry.js sells from it.
  block(stand.x,stand.z,2.2,.8,.95,0xc98a4a)
  for(let i=0;i<3;i++)box(g,0xf4efe4,stand.x-.7+i*.35,1.12,stand.z+.1,.28,.36,.2)
  for(let i=0;i<2;i++)box(g,0xd9b98a,stand.x+.45+i*.32,1.01,stand.z,.26,.12,.18)
  if(late())yield
  sign(g,'KÜPSETAMINE',stand.x,.55,stand.z-.41,1.6,.32,'#ffffff','#8a4f1f').rotation.y=Math.PI
  if(late())yield
  // B1920: weapons work in this shop, it is open to the street; nobody takes the money while she is down.
  cashier=moving(pedestrian(g,2,{model:1,skin:1,hair:3,hairColor:2}));cashier.position.set(till.x,.06,till.z+.85)
  folk(cashier,{name:'Kassapidaja',role:true,off:[0,0]})
  if(late())yield
  const board=group(g,-5.4,0,-d/2-1.6,.25);box(board,0x202838,0,.6,0,.8,1.2,.06);sign(board,'VÄRSKE PIIM',0,.75,-.04,.7,.2,'#202838','#ffe9c4').rotation.y=Math.PI
}

// The fridge on the office's back wall. g is the office's frame, wall() adds a collider.
export function kitchen(g,wall){
  const {u,v}=fridge
  wall(u,v,.8,1,2,null) // drawn by office-furniture.js
  sign(g,'KÜLMKAPP',u+.43,2.2,v,1.5,.32,'#1f8a5b','#ffffff').rotation.y=Math.PI/2
}

// host: w, net, toast, stats, ui, release() frees the mouse, sound.
export function errands({w,net,toast,stats,ui,release,sound}){
  const {p}=w
  let n=0,e=null
  const near=(q,r)=>Math.hypot(p.x-q.x,p.z-q.z)<r
  const inShop=()=>near(shop,shop.w)
  const left=()=>missing(e.errand.list,e.bag,e.basket)
  function list(){
    const now=e||begin(n,net.now()),open=missing(now.errand.list,now.bag),ready=e&&!total(open)
    release()
    ui.choose('Kontori külmkapp',now.errand.title+'\n'+Object.entries(now.errand.list).map(([k,c])=>(e&&!open[k]?'✓ ':'• ')+c+' × '+goods[k].name+(e&&open[k]?' · puudu '+open[k]:'')).join('\n')+
      '\n\n'+(ready?'Kõik on olemas.':'Osta need Toidupoest Kupee tänava ääres ja too siia. Kontor maksab kaubad tagasi ja lisab €'+now.errand.pay+'.'),
      !e?[['Võta ostunimekiri',()=>{e=now;toast(e.errand.title+' · '+listText(e.errand.list))}]]:
      ready?[['Anna kaubad üle',()=>{
        const sum=e&&deliver(e,stats)
        if(!sum)return
        toast('Aitäh! '+e.errand.title+' · +€'+sum);deed('errand');sound.ping();e=null;n++
      }]]:[['Loobu',()=>drop()]],{here:true})
  }
  function checkout(){
    release()
    const sum=cost(e.basket),open=left()
    ui.choose('Toidupood · kassa','Korvis: '+listText(e.basket)+'\nKokku €'+sum+(total(open)?'\n\nNimekirjast on veel puudu: '+listText(open):''),[
      ['Maksa €'+sum,()=>{if(e&&near(counter,2.5)&&pay(e,stats)){sound.ping();toast('Makstud €'+sum+(total(missing(e.errand.list,e.bag))?'':' · vii kaubad kontorisse'))}},stats.money<sum],
      ['Tühjenda korv',()=>{if(e)e.basket={}}]],{who:cashier})
  }
  function drop(){if(e){e=null;toast('Poeskäik jäi pooleli')}}
  return {
    get state(){return e},
    get pin(){return e&&(total(left())?door:total(e.basket)?counter:home)},
    prompt(){
      if(w.game||p.ride||p.carry)return false
      if(near(home,1.6)&&upstairs(p.y)){w.prompt('E',e&&!total(missing(e.errand.list,e.bag))?'Anna kaubad üle':'Külmkapp · ostunimekiri',list);return true}
      if(!inShop())return false
      const s=points.find(q=>near(q,1.05))
      if(s){
        const good=goods[s.k]
        w.prompt('E',e&&left()[s.k]?'Võta '+left()[s.k]+' × '+good.name+' · €'+good.price*left()[s.k]:good.name+' · €'+good.price+(e?' · pole rohkem vaja':''),()=>{
          if(!e)return toast('Ostunimekirja saad Industry62 kontori külmkapi juurest')
          if(pick(e,s.k))sound.blip();else toast('Korv on täis')
        });return true
      }
      if(near(counter,1.5)&&!isDown(cashier)){
        w.prompt('E',e&&total(e.basket)?'Kassa · €'+cost(e.basket):'Kassa',()=>e&&total(e.basket)?checkout():toast(e?'Korv on tühi':'Tere! Kauba võtad riiulist.'));return true
      }
      return false
    },
    cancel:drop,
    update(){
      // The basket stays in the shop when its carrier leaves without paying.
      if(e&&total(e.basket)&&!inShop()){e.basket={};toast('Maksmata kaubad jäid poodi')}
    },
    status(){
      if(!e)return ''
      const open=left(),goal=this.pin,d=straight(p,goal)
      const far=d>12?' · '+distanceText(d):''
      return total(open)?fit('Võta Toidupoest: ',listText(open),far):total(e.basket)?'Maksa kaup kassas · €'+cost(e.basket):'Vii kaubad kontorisse, 3. korrusele külmkapi juurde'+far
    },
  }
}
testApi({errandPlaces:{points,counter,home,till:place.world(till.x,till.z+.85)}}) // for dev/talks-check.mjs
