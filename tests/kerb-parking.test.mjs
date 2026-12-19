// B964: cars along the kerbs of town side streets (public/kerb-parking-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {bay,places,kerbCars,streetClass,kerbside} from '../public/kerb-parking-rules.js'
import {laneOffset,lanesOf} from '../public/traffic.js'

const box=[-500,-500,500,500]
// A 100 m street along +x, centre line z=0.
const street=(o={})=>({name:'Kotzebue',width:7,oneway:true,lanes:1,noise:50,limits:[[0,100,30]],line:[[0,0],[100,0]],...o})

test('a narrow one-way side street has room for a car at each kerb, clear of its one lane', () => {
  const w=street(),at=bay(w)
  assert.ok(at>0)
  assert.ok(at+kerbside.half<=w.width/2-kerbside.gutter+1e-9,'inside the kerb')
  for(let k=0;k<lanesOf(w);k++)assert.ok(at-kerbside.half>=Math.abs(laneOffset(w,k))+kerbside.mover+kerbside.clear-1e-9,'clear of the lane')
})

test('no kerb cars where they would reach a moving lane or the street is not a side street', () => {
  assert.equal(bay(street({oneway:false,lanes:undefined})),0,'two-way 7 m: the lanes take it all')
  assert.equal(bay(street({width:8,lanes:2})),0,'two lanes one way')
  assert.equal(bay(street({noise:70})),0,'a loud main road')
  assert.equal(bay(street({limits:[[0,100,60]]})),0,'a fast road')
  assert.equal(bay(street({cycle:[2,0]})),0,'a cycle lane')
  assert.equal(bay(street({name:undefined})),0,'an unnamed drive')
  assert.equal(bay(street({bridge:true})),0,'a bridge')
  assert.equal(bay(street({surface:'gravel'})),0,'a gravel road')
  assert.equal(bay(street({width:5})),0,'too narrow')
  assert.ok(bay(street({oneway:false,lanes:undefined,width:11}))>0,'a wide two-way street fits them')
  assert.ok(streetClass(street({surface:'sett'})))
})

test('cars stand along both kerbs, facing the traffic, inside the box', () => {
  const w=street(),list=places(w,box)
  assert.ok(list.length>=12,'about two thirds of 2 x 15 places: '+list.length)
  for(const q of list){
    assert.ok(Math.abs(Math.abs(q.z)-bay(w))<1e-6)
    assert.ok(q.x>=kerbside.end&&q.x<=100-kerbside.end)
    // nose along +x: the car's -z axis turned by a
    assert.ok(Math.abs(-Math.sin(q.a)-1)<1e-6&&Math.abs(Math.cos(q.a))<1e-6)
  }
  assert.ok(list.some(q=>q.side>0)&&list.some(q=>q.side<0))
  assert.deepEqual(places(w,[0,-50,50,50]).every(q=>q.x<50),true)
  assert.equal(places(w,[0,-50,50,50]).length+places(w,[50,-50,100,50]).length,list.length,'each car in one tile only')
  const two=street({oneway:false,lanes:undefined,width:11}),left=places(two,box).filter(q=>q.side<0)
  assert.ok(left.length&&left.every(q=>Math.abs(Math.sin(q.a)-1)<1e-6),'the left kerb faces the other way on a two-way street')
})

test('junctions, drives, crossings, stops, tram tracks and houses keep the cars off', () => {
  const w=street(),side={name:'Soo',width:7,line:[[50,0],[50,60]]}
  const atJunction=places(w,box,{others:[w,side]})
  assert.ok(atJunction.length>0)
  assert.ok(atJunction.every(q=>Math.abs(q.x-50)>=kerbside.junction+w.width/2+2.25-.01),'no car within the side street mouth')
  // A footway mapped alongside, which never touches the carriageway, keeps nothing off.
  const walk={width:2,line:[[0,5.5],[30,5.6],[60,5.4],[100,5.5]]}
  assert.equal(places(w,box,{others:[w,walk]}).length,places(w,box).length)
  // A path across the street keeps off only the car standing on it.
  const path={width:2,line:[[50,-20],[50,20]]},crossed=places(w,box,{others:[w,path]})
  assert.ok(crossed.every(q=>Math.abs(q.x-50)>2.25+1)&&crossed.some(q=>Math.abs(q.x-50)<13),"a path keeps them off less far than a street")
  assert.ok(places(w,box,{crossings:[[50,0,0]]}).every(q=>Math.abs(q.x-50)>=kerbside.crossing+w.width/2-.01))
  assert.ok(places(w,box,{stops:[[50,4]]}).every(q=>Math.hypot(q.x-50,q.z-4)>=kerbside.stop-4))
  assert.equal(places(w,box,{trams:[[[0,2.3],[100,2.3]]]}).filter(q=>q.side>0).length,0,'a track along the right kerb')
  assert.equal(places(w,box,{front:()=>false}).length,0,'no houses along it: no kerb cars')
  const oneSide=places(w,box,{front:(x,z,nx,nz)=>nz>0})
  assert.ok(oneSide.length&&oneSide.every(q=>q.z>0),'houses along one side only: cars on that side only')
  assert.equal(places(w,box,{free:()=>false}).length,0)
  // A roundabout keeps them off its ring.
  assert.equal(places(w,box,{loops:[{x:50,z:0,r:20,width:7}]}).filter(q=>Math.abs(q.x-50)<20+3.5+8).length,0)
})

test('a car needs a straight stretch of kerb', () => {
  // A tight bend every 3 m: no chord of 4.5 m lies along it.
  const zig=street({line:Array.from({length:34},(_,i)=>[i*3,i%2?1.2:0])})
  assert.equal(places(zig,box).length,0)
})

test('kerb cars take only the body styles the tile draws already, so they add no draw call', () => {
  const list=places(street({line:[[0,0],[400,0]]}),box)
  const any=kerbCars(list),only=kerbCars(list,['Car','Estate'])
  assert.equal(only.length,list.length)
  assert.ok(only.every(c=>['Car','Estate'].includes(c.type)))
  assert.ok(new Set(any.map(c=>c.type)).size>=2,'unlimited: the district mix')
  for(let i=1;i<only.length;i++)assert.ok(!(only[i].type===only[i-1].type&&only[i].color===only[i-1].color&&Math.abs(only[i].x-only[i-1].x)<7&&Math.abs(only[i].z-only[i-1].z)<1),'unlike the one before')
  assert.deepEqual(kerbCars(list,['Car']).map(c=>[c.x,c.z,c.color]),kerbCars(list,['Car']).map(c=>[c.x,c.z,c.color]),'the same for everybody')
})
