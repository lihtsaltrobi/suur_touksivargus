// B2284: green bridges (server/green-bridges.json, public/green-bridge-rules.js) and a ramp that keeps apart from the streets beside it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {greenTiles} from '../server/green-bridges.mjs'
import {prepare} from '../public/grades.js'
import {frame,openings,vault,bushes} from '../public/green-bridge-rules.js'
import {datum,deck,footing,start,terrain} from '../public/streets.js'
import {followStreets} from '../public/grades.js'
import {edges} from '../public/road-joins.js'
import {stations,ribbonOf,railed} from '../public/deck-ribbon.js'

const {bridges}=JSON.parse(readFileSync(new URL('../server/green-bridges.json',import.meta.url))),tiles=greenTiles(bridges)
const greens=[...new Set([...tiles.values()].flat())].filter(g=>g.green).map(g=>prepare([g],datum)[0])
test('the green bridges over the highways: a lorry fits through every carriageway and there is earth over it',()=>{
  assert.equal(bridges.length,5);assert.equal(greens.length,5)
  for(const g of greens){
    const {length}=frame(g),holes=openings(g);assert.equal(holes.length,g.green.lanes.length)
    holes.forEach((o,k)=>{
      assert.ok(o.a>0&&o.b<length,g.id)
      for(const s of [g.green.lanes[k]-3.5,g.green.lanes[k],g.green.lanes[k]+3.5]){assert.ok(s>o.a&&s<o.b,g.id+' the carriageway is clear of the walls');assert.ok(vault(o,s)>o.road+4,g.id+' '+(vault(o,s)-o.road))}
      if(k)assert.ok(o.a-holes[k-1].b>=.6,g.id+' a wall between two')
      const i=g.line.findIndex(p=>p[3]>=(o.a+o.b)/2);assert.ok(Math.min(g.line[i][2],g.line[i-1][2])>=vault(o,(o.a+o.b)/2)+.7,g.id)
    })
    for(const [s,u] of bushes(g))assert.ok(s>0&&s<length&&Math.abs(u)<g.width/2-1,g.id)
  }
})
const X=3000 // the middle of the tile: that of the office's own has the plaza in it
// A tile with a flat ground 10 m up and one bridge in its middle over a road 7 m lower.
const half=[...Array(17*17)].map(()=>datum+10)
const tile=()=>{
  const g=greenTiles([{id:'g',width:40,lanes:[30],road:datum+3,line:[0,10,20,30,40,50,60].map(s=>[X+s-30,0,datum+10+[0,1,2,2,2,1,0][s/10]]),roads:[]}]).get('10,0')[0]
  const road={kind:'road',net:1,id:'hw-1',width:11,blend:[0,0],default:true,smooth:true,line:[[X,-149,datum+3],[X,149,datum+3]]}
  return {x:X,z:0,grid:half,grades:prepare([g,road],datum),ways:[{line:[[X,-20],[X,20]],width:7,passage:true},{line:[[X-60,3],[X+60,3]],width:7}]}
}
test('a green bridge: cars go under it, who comes over it and its track stay up, and it begins on the ground',()=>{
  const t=tile(),[under,track]=t.ways
  assert.ok(Math.abs(footing(t,X,0,3)-3)<.2);assert.ok(Math.abs(footing(t,X,0,12)-12)<.2)
  assert.equal(deck(t,X,0,under),null);assert.ok(Math.abs(deck(t,X,3,track)-12)<.01,'the track goes on past its ends and rides it all the same')
  assert.ok(Math.abs(start(t,X,0,0)-3)<.2,'one who starts along the road');assert.ok(Math.abs(start(t,X,3,Math.PI/2)-12)<.2,'and along the track')
  for(const [a,b] of [[X-45,X+45],[X+45,X-45]]){let y=terrain(t,a,1);for(let k=0;k<=90;k++){const x=a+(b-a)*k/90,h=footing(t,x,1,y);assert.ok(Math.abs(h-y)<.4,x+': '+(h-y));y=h}}
})
test('every tile a green bridge reaches into has the same deck',()=>{
  const b=bridges.find(b=>/Võõbu/.test(b.name||''))
  const of=[...tiles].filter(([,l])=>l.some(g=>g.id===b.id)).map(([k])=>k);assert.ok(of.includes('150,148')&&of.includes('151,148'),of+'')
})
test('a ramp that keeps apart: its parapet stands on beside a street that lies lower, and leaves the street its lane',()=>{
  const at=apart=>{
    const g={kind:'deck',id:'r',width:9.5,blend:[0,0],...apart&&{apart},line:[[X,-60,datum+13],[X,60,datum+10.2]]}
    const t={x:X,z:0,grid:half,grades:prepare([g],datum),ways:[{line:[[X,-60],[X,60]],width:10},{line:[[X+8,-60],[X+8,60]],width:7}],reach:[]}
    return stations(t,ribbonOf(t,t.grades[0]),4).filter(Boolean)
  }
  const side=p=>p.sides.findIndex(s=>p.nx*s.side>0),low=l=>l.findIndex(p=>p.y<11&&p.y>10.6)
  const plain=at(false),own=at(true),i=low(plain),k=side(plain[i])
  assert.ok(!railed(plain[i],plain[i+1],k),'as before: open to a street a metre lower');assert.ok(railed(own[i],own[i+1],k))
  assert.ok(own[i].sides[k].e<=4.76&&plain[i].sides[k].e>5)
})
test('a ramp as wide as its lanes has no pavements; the street beside it keeps its own',()=>{
  const g=prepare([{kind:'deck',id:'r',width:9.5,apart:true,blend:[0,0],line:[[X,-60,datum+13],[X,60,datum+10.2]]}],datum)
  const own={line:[[X,-60],[X,60]],width:10,total:120},side={line:[[X+12,-60],[X+12,60]],width:7,total:120}
  followStreets(g,[own,side]);assert.equal(edges(own,60)&12,0);assert.equal(edges(own,60)&3,3);assert.equal(edges(side,60)&12,12)
})
