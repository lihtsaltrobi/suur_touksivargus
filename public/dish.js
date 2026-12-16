import {group,box,orb,cyl,sign} from './art.js'
import {owns} from './venues.js'
// B848: Seapraad hapukapsaga, the crew's running joke, built after their photo: a matte black
// plate, a crackling pork belly block on sauerkraut, five baby potatoes, an orange sauce pool and dill.
export const dish={name:'Seapraad hapukapsaga',price:9,heal:35,seconds:2.6}
// A giant plate on a plinth in the open middle of Vabaduse väljak (59.4334 N, 24.7437 E).
export const statue={x:540,z:556,a:.5,r:4.2,h:1.1}
export const quips=['Legendaarne. Nagu alati.','Krõmps! Seapraad on seapraad.','Kaste jäi taldrikule? Ei jäänud.','Tilli on täpselt õige kogus.','Kartulid olid jälle viis. Alati viis.']

// Pay, heal and pick a line. Changes stats only when the money is there.
export function serve(stats,roll=Math.random()){
  if(!(stats.money>=dish.price))return {ok:false,text:dish.name+' maksab €'+dish.price}
  stats.money-=dish.price;stats.health=Math.min(100,stats.health+dish.heal)
  return {ok:true,text:dish.name+' · €'+dish.price+' · '+quips[Math.floor(roll*quips.length)%quips.length]}
}
// The eating act: 0–1 how far the fork is up at age seconds, three bites in all.
export function bite(age){
  if(!(age>=0&&age<dish.seconds))return 0
  const u=age/dish.seconds*3%1
  return Math.sin(Math.PI*Math.min(1,u*1.25))**2
}

// The same random scatter every time, so each plate (and the statue) looks identical.
function seeded(seed){return ()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
const potatoes=[[-.16,-.27,.14],[-.03,-.2,.15],[.13,-.21,.155],[.26,-.08,.15],[.09,-.03,.15]]
// One unit wide, standing on its base at the origin; s scales it to metres.
export function plate(parent,s=1,x=0,y=0,z=0,a=0){
  const g=group(parent,x,y,z,a),rnd=seeded(848)
  g.scale.setScalar(s)
  cyl(g,0x161618,0,.02,0,1,.04,1)
  cyl(g,0x202023,0,.021,0,.8,.041,.8)
  // Sauce first, low on the plate: one colour of overlapping discs, so they read as a single pool.
  for(const [u,v,d] of [[.14,.06,.3],[.26,.0,.2],[.06,.16,.22],[.2,.15,.18],[.1,-.04,.22],[.29,.09,.14],[.0,.1,.16]])cyl(g,0xcf742a,u,.044,v,d,.01,d*.9)
  // Sauerkraut: short pale strands lying flat under and in front of the pork.
  for(let i=0;i<60;i++){
    const r=.14*Math.sqrt(rnd()),t=rnd()*6.28,m=box(g,[0xd3cd95,0xc4c48a,0xb7ba80,0xdcd5a4][i%4],-.17+Math.cos(t)*r*1.1,.043+rnd()*.022,.08+Math.sin(t)*r,.07,.006,.011)
    m.rotation.set((rnd()-.5)*.25,rnd()*3.14,(rnd()-.5)*.25)
  }
  // The pork belly: a tall block of meat, a thin band of fat and a domed, blistered golden crackling.
  const pork=group(g,-.12,.055,.02,.45)
  pork.rotation.z=-.06
  box(pork,0xa8582a,0,.05,0,.25,.1,.2)
  box(pork,0xd9a066,0,.106,0,.252,.012,.202)
  box(pork,0x9a4818,0,.126,0,.254,.03,.204)
  orb(pork,0x8c3c12,0,.142,0,.27,.04,.215)
  for(let i=0;i<14;i++)orb(pork,[0xd98d3f,0xb4602a,0xe8ac5c][i%3],(rnd()-.5)*.22,.158,(rnd()-.5)*.16,.036,.01,.03).rotation.y=rnd()*3
  // Five baby potatoes, golden roasted patches flush with the skin, the one in the sauce glazed.
  potatoes.forEach(([u,v,d],i)=>{
    const sauced=i===4,p=orb(g,sauced?0xc98a3c:0xdcca7a,u,.04+d*.4,v,d,d*.85,d*.95)
    p.rotation.set(rnd(),rnd()*3,rnd())
    const t=rnd()*6.28;orb(g,sauced?0xb8702a:0xcfa955,u+Math.cos(t)*d*.15,.04+d*.66,v+Math.sin(t)*d*.15,d*.5,d*.22,d*.5).rotation.y=rnd()*3
  })
  // Fine dill flecks over everything: on the plate, the sauce, the pork and the potatoes.
  for(let i=0;i<110;i++){
    let u,v,h
    if(i<34){const t=rnd()*6.28,r=.12+rnd()*.3;u=Math.cos(t)*r;v=Math.sin(t)*r;h=.043}
    else if(i<62){u=-.12+(rnd()-.5)*.22;v=.02+(rnd()-.5)*.16;h=.22}
    else if(i<82){const [a,b,d]=potatoes[i%5];u=a+(rnd()-.5)*d*.45;v=b+(rnd()-.5)*d*.45;h=.04+d*.86}
    else{u=.03+rnd()*.28;v=-.06+rnd()*.26;h=.05}
    box(g,i%3?0x356f22:0x5a9a35,u,h,v,.026,.004,.005).rotation.set(0,rnd()*3.14,(rnd()-.5)*.5)
  }
  return g
}

// The Vabaduse väljak statue, drawn by the tile it stands in.
export function monument(t,solid){
  const {x,z,a,r,h}=statue
  if(!owns(t.x,t.z,x,z))return
  t.keep.push([x,z,r+2.5])
  const g=group(t.g,x,t.height(x,z),z,a)
  cyl(g,0x8d8b84,0,h/2-.2,0,r*2+.6,h+.4,r*2+.6)
  cyl(g,0xb2aea4,0,h-.05,0,r*2+.2,.1,r*2+.2)
  // A short stem lifts the plate and tips it toward the front, so it reads from the square.
  cyl(g,0x77746d,0,h+.25,0,1.6,.5,1.6)
  plate(g,r*1.9,0,h+.55,0,0).rotation.x=.16
  for(const d of [-1,1]){
    const s=sign(g,'SEAPRAAD HAPUKAPSAGA',0,.55,d*(r+.42),3.2,.42,'#2a2622','#ffd88a')
    if(d<0)s.rotation.y=Math.PI
  }
  sign(g,'Legendaarne roog · €'+dish.price,0,h+2.6,0,4.6,.62,'#202838','#ffd88a',true)
  t.solids.push(solid(x,z,r*1.7,r*1.7,h+.5,a))
}
