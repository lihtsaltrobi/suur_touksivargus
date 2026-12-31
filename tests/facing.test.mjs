// B1830: figures face their own -z (public/facing.js), and nobody turns one by hand with atan2.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync,existsSync} from 'node:fs'
import {headingOf,headingTo,faceToward} from '../public/facing.js'

const dir=new URL('../public/',import.meta.url),read=f=>readFileSync(new URL(f,dir),'utf8')
// Which way rotation.y=a looks: a figure's front is its -z.
const look=a=>[-Math.sin(a),-Math.cos(a)]
test('headingOf turns the face, not the back, along the way',()=>{
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[3,4],[-2,.5]]){
    const [x,z]=look(headingOf(dx,dz)),d=Math.hypot(dx,dz)
    assert.ok(Math.abs(x-dx/d)<1e-9&&Math.abs(z-dz/d)<1e-9,dx+','+dz)
  }
  assert.equal(headingOf(1,0),-Math.PI/2);assert.equal(headingOf(0,0),0)
  assert.equal(headingTo({x:2,z:3},{x:5,z:-1}),headingOf(3,-4))
  const actor={position:{x:1,z:1},rotation:{y:9}}
  assert.equal(faceToward(actor,1,-5),actor);assert.equal(Math.abs(actor.rotation.y),0)
})

// The files that draw people or animals, and the rules that go with them (x.js: x-rules.js).
const makes=/\b(figure|pedestrian|person|companion|animal|pigeon|stepNpc|poseNpc)\(/
const strip=s=>s.replace(/(^|\s)\/\/.*$/gm,'')
// A hand-written atan2 in them that turns something else: how many lines, and what. Add to this list only for a thing
// that is no person and no animal facing -z; a figure takes headingOf, headingTo or faceToward.
const other={
  'anne-beach-rules.js':[1,'the shore the scene is built along'],
  'accident.js':[1,'the car as it drives off'],
  'busstation-hall.js':[2,'the bay posts and coaches'],
  'busstation-hall-rules.js':[4,'the doors the player steps out of'],
  'camps.js':[2,'the gate and its wall'],
  'camps-rules.js':[2,'the gate and the lorry'],
  'canvass-rules.js':[1,'along(): the way of a street'],
  'contact.js':[1,'the dark under a car on its side, the way its underside looks'],
  'couriers-rules.js':[1,'the way of a street, as traffic.js has it'],
  'cow-tip.js':[1,'the slope under a cow that lies'],
  'daypart.js':[2,'the leash and the waiting taxi or van'],
  'enn-rules.js':[1,'the bottle machine'],
  'farm-events.js':[1,'the boars look along +z'],
  'farm-animals.js':[1,'the hens, sheep and cows look along +z'],
  'gifts.js':[1,'the side the courier comes from'],
  'herds.js':[1,'the slope of a fence rail'],'herd-rules.js':[1,'the rails of the fence'],'horse-rider.js':[1,'the slope under the horse'],'horse-thief.js':[1,'the leaf of the gate'],
  'jasper-rules.js':[2,'the house and the way into it'],
  'kaarealune-rules.js':[1,'the house'],'kaarsild-rules.js':[1,'the way the bridge lies'],'kapajev-rules.js':[1,'the garage'],'vosu-rules.js':[1,'the house'],
  'laulasmaa-rules.js':[1,'the group he lies in'],
  'market-mesh-rules.js':[1,'the sway of a hanging thing, by where it hangs'],
  'mall-rules.js':[2,'a shop front and a flight of stairs'],
  'parnu.js':[1,'the kiosk'],'parnu-rules.js':[1,'the towels'],
  'person-art.js':[2,'the pitch of a dress and of each leg under a skirt or coat'],
  'police-blocks.js':[1,'the barrier and the spikes across the road'],'police-blocks-rules.js':[1,'the way across the road'],
  'police-play.js':[1,'the player let out'],
  'road-art.js':[1,'a piece of road'],
  'stadium-art.js':[1,'the netting round the pitch'],
  'street-events-rules.js':[4,'headings along the way; street-events.js adds the half turn for everybody'],
  'talk.js':[1,'a compass word'],
  'techno-rules.js':[1,'the door'],'thief-rules.js':[1,'the shop door'],
  'treeman-rules.js':[1,'the crash site'],
  'turg.js':[1,'the side of the house the van stands at; the seller is turned from it'],
  'vargamae.js':[2,'the mud in the ditch and the boards of the dam'],
  'varbola-court-rules.js':[3,'the court, its lines and the parked cars'],
  'vilks-art.js':[1,'the barrier'],
  'waste-firm-street.js':[2,'the way of a lorry and how it leans on a slope'],
  'yard-rules.js':[1,'the wall of the hall'],
  'zurr-rules.js':[1,'how far round the ring one has walked'],'zurr-art.js':[1,'the straw pressed down along the ring'],
  'vosu.js':[2,'the hand with the ball and the test cameras'],
}
function byHand(){
  const files=readdirSync(dir).filter(f=>f.endsWith('.js')),out={}
  for(const f of files){
    if(!makes.test(strip(read(f)).replace(/^import .*$/gm,'')))continue
    for(const g of [f,f.replace('.js','-rules.js')])if(existsSync(new URL(g,dir))){
      const lines=strip(read(g)).split('\n').filter(l=>/Math\.atan2\((?!Math\.sin)/.test(l))
      if(lines.length)out[g]=lines
    }
  }
  return out
}
test('nobody turns a person or an animal with a hand-written atan2',()=>{
  const found=byHand()
  assert.ok(Object.keys(found).length>15,'the scan works')
  for(const [f,lines] of Object.entries(found)){
    const [most]=other[f]||[0]
    assert.ok(lines.length<=most,`${f}: ${lines.length} lines with Math.atan2, ${most} known. A figure faces its -z: use headingOf(dx,dz), headingTo(from,to) or faceToward(actor,x,z) of public/facing.js; a thing with another front goes on the list in this test.\n${lines.join('\n')}`)
  }
})

test('the people found backwards look the right way (B1830)',async()=>{
  // The courier's parcel and the glasses, scarves and pupils are at -z, the side headingOf turns to the way.
  assert.match(read('gifts.js'),/box\(g,0xc8102e,0,1\.02,-\.4/)
  // The masked lads look along the way they pace.
  const {at,den}=await import('../public/mob-rules.js')
  let n=0
  for(let i=0;i<6;i++)for(let ms=0;ms<60000;ms+=700){
    const q=at(0,i,ms),r=at(0,i,ms+20),dx=r.x-q.x,dz=r.z-q.z,d=Math.hypot(dx,dz)
    if(d<.002)continue
    const [x,z]=look(q.a);n++
    assert.ok((x*dx+z*dz)/d>.95,`lad ${i} at ${ms}`)
  }
  assert.ok(n>400)
})
