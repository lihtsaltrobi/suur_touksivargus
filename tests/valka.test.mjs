// B1519: in Valga some of the walkers are over from Valka: Latvian, their own stride, more of them near the border.
import test from 'node:test'
import assert from 'node:assert/strict'
import {border,centre,top,near,far,slack,home,borderAt,inValga,share,visitor,stride,scarf,say,notice,greets,spell,unkind,hash} from '../public/valka-rules.js'
import {lines,names} from '../public/lines.js'
import {personality} from '../public/talk.js'
import {line,shouts} from '../public/jostle-rules.js'
import {spots} from '../public/chats-rules.js'
import {phrase,random} from '../public/tourists-rules.js'
import {poseNpc} from '../public/npc-motion.js'
import {project} from '../public/projection.js'

const townHall=project([26.031147,57.776458]),station=project([26.0530506,57.774184])
const at=(x,z,n=4000)=>Array.from({length:n},(_,i)=>visitor([300,600,i].join(','),x,z)).filter(Boolean).length/n
// A point d metres from the border, straight into Estonia from the middle of the leg past the town hall.
function inland(d){
  const [ax,az]=border[6],[bx,bz]=border[7],l=Math.hypot(bx-ax,bz-az),mx=(ax+bx)/2,mz=(az+bz)/2
  // The leg runs north; Estonia is to the east (+x).
  const nx=(az-bz)/l,nz=(bx-ax)/l,s=borderAt(mx+nx,mz+nz).side>0?1:-1
  return [mx+nx*d*s,mz+nz*d*s]
}

test('the border runs between Valga and Valka, with Valga on the Estonian side',()=>{
  assert.equal(borderAt(...townHall).side,1)
  assert.ok(Math.abs(borderAt(...townHall).d-235)<30,'the town hall is a couple of hundred metres from the border')
  assert.equal(borderAt(...station).side,1)
  assert.equal(borderAt(...project([26.0185,57.7745])).side,-1,'Valka centre lies over it')
  assert.ok(inValga(...townHall)&&inValga(...station)&&inValga(centre.x,centre.z))
  assert.ok(!inValga(0,0),'not in Tallinn')
  assert.ok(!inValga(...project([26.721724,58.380018])),'nor in Tartu')
})

test('the share of Valka people is about 45% at the border and falls off further in, and none outside Valga',()=>{
  assert.equal(share(...inland(10)),top)
  assert.ok(top>=.4&&top<=.5)
  let last=1
  for(const d of [50,200,500,900,1400]){
    const s=share(...inland(d))
    assert.ok(s<last||d<near,'falls off with distance at '+d);last=s
  }
  // Over the whole town: the share follows the distance to the border, and none past `far`.
  let beyond=0
  for(let x=centre.x-3200;x<=centre.x+3200;x+=100)for(let z=centre.z-3200;z<=centre.z+3200;z+=100){
    const {d,side}=borderAt(x,z),s=share(x,z)
    if(!inValga(x,z))assert.equal(s,0)
    else if(side>0&&d>=far){assert.equal(s,0);beyond++}
    else if(side>0&&d>near)assert.ok(Math.abs(s-top*(far-d)/(far-near))<1e-12)
    else if(side>0||d<=slack)assert.equal(s,top)
    else assert.ok(s>top&&s<=home,'more at home in Valka '+s)
  }
  assert.ok(beyond>50,'some of Valga lies past the reach '+beyond)
  assert.ok(share(...station)>.2&&share(...station)<.35,'about a quarter at the station')
  for(const [x,z] of [[0,0],[1306,122],project([26.721724,58.380018]),project([27.0,57.834])])assert.equal(share(x,z),0)
  // The walkers who start there follow the share.
  const right=at(...inland(30)),mid=at(...inland(900)),none=at(0,0)
  assert.ok(right>.4&&right<.5,'at the border '+right)
  assert.ok(mid>.2&&mid<right,'further in '+mid)
  assert.equal(none,0)
  // The simplified outline may be a few hundred metres off: just over it counts as right at the border, deeper
  // into Valka most people are at home.
  assert.ok(Math.abs(share(...project([26.0185,57.7745]))-top)<.01)
  assert.ok(share(...project([26.0075,57.7735]))>.7,'Valka')
  assert.ok(near<far&&top<home)
})

test('who comes from Valka, how they walk and who wears the scarf are the same for everybody',()=>{
  const ids=Array.from({length:300},(_,i)=>[78900,183600,i].join(','))
  const [x,z]=inland(20)
  for(const id of ids){
    assert.equal(visitor(id,x,z),visitor(String(id),x,z))
    assert.deepEqual(stride(id),stride(id));assert.equal(scarf(id),scarf(id))
  }
  const styles=ids.map(stride)
  assert.ok(styles.some(s=>s.bounce>0)&&styles.some(s=>s.bounce===0),'two ways of walking')
  for(const s of styles)assert.ok(s.stride>1&&s.stride<=1.15&&s.arms>1&&s.arms<=1.4&&s.bounce<=.04,'subtle, not a caricature')
  const scarves=ids.filter(scarf).length/ids.length
  assert.ok(scarves>.15&&scarves<.35,'about one in four '+scarves)
  assert.notEqual(hash('a'),hash('b'))
})

test('the longer stride and the swing of the arms show in the pose, the plain walk is unchanged',()=>{
  const rig=()=>{const j=()=>({rotation:{x:0,y:0,z:0,set(a,b,c){this.x=a;this.y=b;this.z=c}},position:{x:0,y:0,z:0,set(a,b,c){this.x=a;this.y=b;this.z=c}}})
    const body={...j(),quaternion:{x:0,y:0,z:0,w:1}}
    return {body,legs:[j(),j()],shins:[j(),j()],arms:[j(),j()],forearms:[j(),j()]}}
  const plain=rig(),same=rig(),long=rig(),jaunty=rig()
  poseNpc(plain,Math.PI/2,1.3,0);poseNpc(same,Math.PI/2,1.3,0,undefined)
  assert.deepEqual(JSON.stringify(plain),JSON.stringify(same))
  poseNpc(long,Math.PI/2,1.3,0,{stride:1.12,arms:1.35,bounce:0})
  assert.ok(Math.abs(long.legs[1].rotation.x)>Math.abs(plain.legs[1].rotation.x),'a longer step')
  assert.ok(Math.abs(long.arms[1].rotation.x)>Math.abs(plain.arms[1].rotation.x)*1.2,'more swing in the arms')
  // Feet passing each other (phase 0): the jaunty one is a few centimetres higher, never more.
  const flat=rig();poseNpc(flat,0,1.3,0);poseNpc(jaunty,0,1.3,0,{stride:1.05,arms:1.15,bounce:.03})
  const up=jaunty.legs[0].position.y-flat.legs[0].position.y
  assert.ok(up>.01&&up<=.031,'bounce '+up)
})

test('they speak Latvian: on the street, in a talk and when bumped into',()=>{
  // A walker who brings Latvian along talks Latvian with a Latvian name; others keep their own language.
  const q=personality('300,600,7','lv')
  assert.equal(q.lang,'lv');assert.ok(names.lv.includes(q.name))
  assert.deepEqual(personality('300,600,7'),personality('300,600,7',undefined))
  assert.notEqual(personality('300,600,7').lang,'lv')
  // Bumped into, they call out in Latvian; everyone else as before.
  for(let t=0;t<200;t+=10){
    assert.ok(say.lv.shouts.includes(line('300,600,7',t,'lv')))
    assert.ok(shouts.includes(line('300,600,7',t)))
    assert.equal(line('k',t,'lv'),line('k',t+.5,'lv'))
  }
  for(const w of ['Labdien!','Paldies!','Kur ir veikals?','Atvainojiet!','Cik maksā kafija?','Uz redzēšanos!'])
    assert.ok([...Object.values(say.lv).flat(),...Object.values(lines.lv).flat(),...Object.values(lines.lv.open).flat()].includes(w),w)
  assert.ok(say.lv.reply.includes('Sveiki!')&&say.et.greet.includes('Tere, naaber!'))
  assert.equal(notice,'Valga-Valka: pool linna räägib läti keelt')
})

test('the Latvian lines are short, in Latvian letters, and never unkind',()=>{
  const all=[],each=v=>Array.isArray(v)?v.forEach(each):v&&typeof v==='object'?Object.values(v).forEach(each):all.push(v)
  each(say.lv);each(lines.lv)
  assert.ok(all.length>=50)
  const latvian=/^[A-Za-zĀāČčĒēĢģĪīĶķĻļŅņŠšŪūŽž ,.!?\-{}]+$/
  for(const s of all){
    assert.ok(typeof s==='string'&&s.trim()===s&&s.length>1&&s.length<=80,s)
    assert.ok(latvian.test(s),'only Latvian letters: '+s)
    assert.ok(!/[õäöüÕÄÖÜqwxyQWXY]/.test(s),'no Estonian or foreign letters: '+s)
  }
  assert.ok(all.some(s=>/[āēīūčšžģķļņ]/.test(s)),'with the diacritics')
  // Common words, spelt right.
  const text=all.join(' ')
  for(const w of ['Paldies','Labdien','Atvainojiet','redzēšanos','kaimiņ','maksā'])assert.ok(text.includes(w),w)
  for(const w of ['Paldis','Labdein','redzesanos','Atvainojet'])assert.ok(!text.includes(w),w)
  const every=[...all,...say.et.greet,notice].join(' ').toLowerCase()
  for(const w of unkind)assert.ok(!every.includes(w),'unkind word '+w)
})

test('locals greet a neighbour now and then, the same for everybody',()=>{
  let n=0
  for(let i=0;i<300;i++){
    const g=greets('1,2,'+i,'1,2,'+(i+1),i*spell)
    assert.deepEqual(g,greets('1,2,'+i,'1,2,'+(i+1),i*spell+spell/2),'the same within a spell')
    if(g){n++;assert.ok(say.et.greet.includes(g.greet)&&say.lv.reply.includes(g.reply))}
  }
  assert.ok(n>60&&n<140,'about one meeting in three '+n)
})

test('pairs on Valga pavements speak Latvian near the border, nowhere else, with first-syllable stress',()=>{
  const street=(x,z)=>({x,z,ways:[{width:10,line:[[x-150,z],[x+150,z]]}]}),both=()=>12
  const [bx,bz]=inland(40)
  const valga=Array.from({length:60},(_,i)=>spots(street(Math.round(bx),Math.round(bz)+i*7),both)).flat()
  const lv=valga.filter(s=>s.lang==='lv').length/valga.length
  assert.ok(lv>.2&&lv<.6,'Latvian pairs near the border '+lv)
  const tallinn=Array.from({length:60},(_,i)=>spots(street(0,i*7),both)).flat()
  assert.ok(tallinn.every(s=>s.lang!=='lv'))
  const said=phrase('lv',random(5),110)
  assert.ok(said.syllables.length>=5&&said.syllables.every(s=>s.d>.06))
  assert.deepEqual(phrase('lv',random(5),110),said)
})
