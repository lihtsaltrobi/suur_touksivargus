// B1997: how hard the cars corner. It used to grow with the speed (Car 1.2 g at 50 km/h, 1.6 at 110; Sport 1.5 and 2.6).
// The whole table: dev/handling-bench.mjs, docs/physics.md.
import test from 'node:test'
import assert from 'node:assert/strict'
import {controls} from '../public/motion.js'

// A steady bend at that speed with so much wheel: the sideways pull in g, by the way the car goes, and its slide.
function bend(ride,kmh,steer,fps=60,secs=4){
  const p={ride,x:0,y:0,z:0,a:0,speed:kmh/3.6},dt=1/fps;let a=0,way=null,turned=0,path=0,time=0,slide=0
  for(let i=0;i<secs*fps;i++){
    const h=a;p.speed=Math.sign(p.speed||1)*Math.sqrt(Math.max(1,(kmh/3.6)**2-(p.side||0)**2)) // the speed is held
    a+=controls(p,.3,steer,false,dt)
    const [x,y]=p.move,dir=h+Math.atan2(y,x)
    if(way!==null&&i>secs*fps/2){turned+=Math.abs(Math.atan2(Math.sin(dir-way),Math.cos(dir-way)));path+=Math.hypot(x,y);time+=dt;slide=Math.max(slide,Math.abs(p.drift))}
    way=dir
  }
  return {g:path/time*turned/time/9.81,slide}
}
const best=(ride,kmh)=>Math.max(...[.4,.55,.7,.85,1].map(s=>bend(ride,kmh,s).g))

test('B1997 a car pulls about 1.1 g and a sports car 1.3 g, at town speed and on the motorway',()=>{
  for(const kmh of [50,80,110]){
    const car=best('Car',kmh),sport=best('Sport',kmh)
    assert.ok(car>1.02&&car<1.23,'Car '+kmh+': '+car.toFixed(2));assert.ok(sport>1.25&&sport<1.45,'Sport '+kmh+': '+sport.toFixed(2))
    assert.ok(sport>car*1.1,'the sports car is clearly better')
  }
})
test('B1997 the kinds differ: an old car and a lorry hold least, a sports car most',()=>{
  const at50=Object.fromEntries(['Truck','Laada','Estate','Car','Coupe','Sport'].map(t=>[t,best(t,50)])),list=Object.values(at50)
  for(let i=1;i<list.length;i++)assert.ok(list[i]>list[i-1],JSON.stringify(at50))
})
test('B1997 with the wheel hard over a town bend slides a little, not round',()=>{
  for(const ride of ['Car','SUV','Van','Estate','Sport'])assert.ok(bend(ride,50,1).slide<.2,ride)
})
test('B1997 a bend is the same at 30, 60 and 144 frames a second',()=>{
  for(const ride of ['Car','Sport','Truck']){const all=[30,60,144].map(fps=>bend(ride,60,.7,fps).g);assert.ok(Math.max(...all)-Math.min(...all)<.03,ride+' '+all)}
})
test('B1997 lifting off or braking with the wheel hard over steps the tail out but does not spin the car; the hand brake still does more',()=>{
  const slide=(ride,kmh,gas,hand)=>{const p={ride,x:0,y:0,z:0,a:0,speed:kmh/3.6};let most=0;for(let i=0;i<120;i++){controls(p,gas,1,hand,1/60);if(Math.hypot(p.speed,p.side||0)>3)most=Math.max(most,Math.abs(p.drift||0))}return most*57.3}
  for(const ride of ['Car','SUV','Van','Laada','Sport','Coupe','Pemm'])for(const kmh of [50,70,90,110])for(const gas of [0,-1])assert.ok(slide(ride,kmh,gas)<34,ride+' '+kmh+' '+gas+': '+slide(ride,kmh,gas))
  for(const ride of ['Car','Sport'])assert.ok(slide(ride,60,0,true)>25,ride+' '+slide(ride,60,0,true))
})
