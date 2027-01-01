// B1391: trains at Balti jaam. Up to five stand at the platforms, half of them the new Škoda ones, and every half a
// minute one runs in or out. The timetable is in trains-rules.js, the coaches are in trains-art.js.
import {T,group,painted} from './art.js'
import {MARGIN} from './rest-rules.js'
import {coach,farther,lampMesh} from './trains-art.js'
import {models} from './transit-model.js'
import {trains,cars,closed,away} from './trains-rules.js'
import {opened,doors} from './train-folk-rules.js'
import {frames} from './balta.js'
import {railHeight,terrain} from './streets.js'
import {daylightAt} from './clock.js'
import {lightsOf} from './lamps.js'
import {spots} from './lamp-rules.js'
import {sourcesOf} from './car-lamps-rules.js'
import {SOURCES} from './light-kit-rules.js'
import {damage} from './wounds.js'
import {batter} from './blows.js'
import {enclosed} from './physics.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {G,p,w,net,town,outside,distance,onFrame,onSetup,testApi,seldom,afar} from './game.js'

const glow=new T.MeshBasicMaterial({color:0xffd996})
const drawn=new Map(),sight=300
// B1674: a train's cars by its id, worked out anew only when it has moved: most of them stand at a platform for minutes.
const placed=new Map()
function carsOf(train){
  let q=placed.get(train.id)
  if(!q||q.d!==train.d||q.way!==train.way){
    if(placed.size>40)placed.clear()
    placed.set(train.id,q={d:train.d,way:train.way,cars:cars(train)})
  }
  return q.cars
}
let list=[],near=[],struck=-9,gates=[]
// The track bed, also on a bridge; nothing where the town is not loaded yet.
function bed([x,z]){const t=town.current(x,z);return t?.g?railHeight(t,x,z)??terrain(t,x,z):undefined}
function draw(key,train,c,lit,d){
  let o=drawn.get(key)
  if(o&&o.count!==models.count){o.g.removeFromParent();o=null} // B1821: the file with the trains came
  if(!o){
    const {skin,open,lit:panes,lamps,far}=coach(train.kind,c.length,c.cab),g=group(outside);g.name='balti-train';g.rotation.order='YZX'
    const add=(geo,m)=>{const q=new T.Mesh(geo,m);q.userData.tileGeometry=false;g.add(q);return q}
    const body=add(skin,painted);body.castShadow=body.receiveShadow=true
    o={g,body,skin,open,far,lod:0,count:models.count,wide:false,panes:panes?add(panes,glow):{},lights:lamps,lamps:lamps&&lampMesh(g,lamps,false)};drawn.set(key,o)
  }
  const back=c.cab<0,[y0,y1]=c.y,pitch=Math.atan2(y1-y0,c.length*.68)
  o.g.position.set(c.x,(y0+y1)/2+.06,c.z);o.g.rotation.set(0,c.a+(back?Math.PI:0),back?-pitch:pitch)
  o.panes.visible=lit
  // B1815: its doors open on the platform's side, told across the station; the car's own z may point the other way.
  const wide=opened(train),lod=o.far?farther(d,o.lod):0
  if(wide!==o.wide||lod!==o.lod){o.wide=wide;o.lod=lod;const side=wide&&(doors(train)[0]?.side||0)*(Math.cos(o.g.rotation.y-frames.jaam.a)<0?-1:1);o.body.geometry=lod?o.far[lod-1]:side?o.open(side):o.skin}
  // White lamps lead, red ones follow. A train about to leave has already changed ends.
  o.lead=train.way==='in'?c.cab<0:c.cab>0;if(o.lamps)o.lamps.geometry=o.lights[o.lead?'white':'red'];o.look=train.kind==='skoda'?'skoda':'flirt';o.long=c.length
  o.seen=G.elapsed
}
onFrame(202,()=>{
  near=[]
  if(w.game||!town){if(drawn.size)clear();return seldom}
  let least=Infinity
  list=trains(net.now()/1000+(town.transit?.lead||0)) // B2161
  const lit=daylightAt(G.minutes)<.6
  // B1982: those on their way far off are not worked out car by car; MARGIN: the rest below (afar) counts on it.
  for(const train of list)if(!away(train,p.x,p.z,sight+MARGIN))carsOf(train).forEach((c,i)=>{
    const d=distance(c);if(d<least)least=d
    if(d>sight)return
    // B1982: the bed under a car that stands is asked for once a second, or when the ground is another.
    if(!c.y||c.of!==town.ground||!(G.elapsed-c.asked<1)||c.y.includes(undefined)){c.y=c.ends.map(bed);c.of=town.ground;c.asked=G.elapsed}
    if(c.y.includes(undefined))return
    draw(train.id+':'+i,train,c,lit,d)
    if(d<70){
      const box={x:c.x,z:c.z,w:c.length,d:2.86,h:Math.max(...c.y)+4.1,a:c.a,c:Math.cos(c.a),s:Math.sin(c.a)}
      G.walls.push(box);near.push({box,train,y:Math.min(...c.y)})
    }
  })
  for(const [key,o] of drawn)if(o.seen!==G.elapsed){o.g.removeFromParent();drawn.delete(key)}
  return afar(least,sight)
})
// B2410: what its lamps throw out begins at their glass: the same fixtures as those of a train one rides (lamp-rules.js spots).
const fixtures=new Map()
function fixtureOf(look,long,lead){
  const key=look+long+lead;let f=fixtures.get(key)
  if(!f){const [x,y,z]=spots[look].front;fixtures.set(key,f={at:[x,y,z+((look==='skoda'?26.4:18.6)-long)/2],beam:lead?'low':'red',...lead?{source:sourcesOf(look).front}:{colour:new T.Color(1,.05,.04)}})}
  return f
}
lightsOf(shine=>{for(const o of drawn.values())if(o.lamps)shine(o.lamps,fixtureOf(o.look,o.long,o.lead),1,o.keep??={})})
function clear(){for(const o of drawn.values())o.g.removeFromParent();drawn.clear()}
// Whoever stands on the track is thrown off it to the nearer side. At speed it hurts.
onFrame(203,()=>{
  if(w.game||p.seat||p.heli||G.passenger||p.dead>0)return
  for(const {box:b,train,y} of near){
    if(train.standing||p.y>y+3.6||p.y<y-2)continue
    const dx=p.x-b.x,dz=p.z-b.z,u=dx*b.c-dz*b.s,v=dz*b.c+dx*b.s,r=p.ride?1:.35
    if(Math.abs(u)>b.w/2+r||Math.abs(v)>b.d/2+r*.6)continue
    const side=v<0?-1:1,to=side*(b.d/2+r+.9)
    p.x=b.x+u*b.c+to*b.s;p.z=b.z-u*b.s+to*b.c;p.speed=0
    if(G.elapsed-struck<1.5)return
    struck=G.elapsed;sound.thud(train.speed+2)
    if(enclosed(p.ride))batter(train.speed/4)
    else{p.fall=net.now();p.fallAngle=Math.atan2(-side*b.s,-side*b.c)}
    if(!p.chill)damage(Math.round(Math.min(100,train.speed*9)),null,'Rong')
    if(!(p.dead>0))toast('Rong! Hoia rööbastelt eemale')
    net.update();return
  }
})
// Cars wait at a level crossing that a train is coming to.
onSetup(()=>{
  town.movers.push(()=>{
    gates=closed(list)
    return gates.flatMap(([x,z])=>[-2,0,2].map(d=>({x:x+d,z,y:town.height(x,z),a:0,ride:true,hard:true,claim:true,half:1.6})))
  })
})
testApi({trains:{get list(){return list},get drawn(){return drawn.size},get near(){return near},get gates(){return gates},cars}})
