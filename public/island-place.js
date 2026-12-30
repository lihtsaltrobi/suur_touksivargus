// B2031: what makes the islands worth the ferry: Kuressaare castle, the windmills of Angla and of the other villages, the tall
// lighthouses, the stone fences of Koguva. Where each stands. The mills' and lighthouses' places are OpenStreetMap's (© OpenStreetMap
// contributors, ODbL), the castle stands on the outline of the Land Board's building model; heights are estimates where the map has
// none. Metres of the game: x east, z south. Pure: island-art.js draws it, island-work.js is what one can do there.
export const TILE=300
export const owns=(t,x,z)=>Math.round(x/TILE)*TILE===t.x&&Math.round(z/TILE)*TILE===t.z

// ---- The castle: a square house round a yard, two towers on its north-east side. a: rotation.y; l, d: outer sides, ring: how thick.
export const castle={id:'linnus',name:'Kuressaare linnus',x:-130960,z:131943,a:-.579,l:43,d:41,ring:11.5,h:16.5,rise:5.2,
  towers:[{u:-15.7,v:-14.7,w:11.6,h:28.5,spire:8.5},{u:16.6,v:-15.7,w:9.4,h:27,spire:9.5}]}
export const inCastle=(u,v)=>{const c=Math.cos(castle.a),s=Math.sin(castle.a);return {x:castle.x+u*c+v*s,z:castle.z-u*s+v*c}}

// ---- Windmills. kind 'post' (pukktuulik) or 'dutch'; the sails look to -w of the frame turned by a.
const post=(id,x,z,a,more={})=>({id,x,z,a,kind:'post',foot:'cone',tone:0x8d8a84,w:3.5,d:4.1,h:4.7,up:2.3,sail:6.6,...more})
const dutch=(id,x,z,a,more={})=>({id,x,z,a,kind:'dutch',r0:4.1,r1:2.5,h:9.6,up:0,sail:8.6,...more})
const wind=2.35 // the usual wind of the islands: from the south-west
export const mills=[
  dutch('angla1',-117355,101083,wind),post('angla2',-117372,101047,wind),post('angla3',-117388,101023,wind+.08),post('angla4',-117394,100991,wind-.06),post('angla5',-117396,100971,wind+.05),
  post('linnusemagi',-131070.5,131963,2.2),post('eemu',-90217,95406,wind),post('kogula',-95229,93549,wind+.1),post('matsi',-98906,88866,wind),post('abruka',-129689,141517,wind),
  post('anetsi',-158435,127328,wind),post('ilaste',-158780,122793,wind+.1),post('kivestu',-160838,109358,wind),post('magi',-97476,63846,wind),post('ole',-113150,67899,wind),
  post('ralby',-82825,47516,wind),post('ratsepa',-121222,77617,wind),
  ...[[-103027,55099],[-106123,53177],[-107844,51842],[-109044,71808],[-117264,133070],[-136446,122715],[-138509,98995],[-144316,140564],[-144646,107805],[-154027,119956],[-157006,157768],[-158461,158603],[-158815,159250],[-163962,130188],[-166646,116248]]
    .map(([x,z],i)=>post('saar'+(i+1),x,z,wind+(i%5-2)*.08))]
export const angla=mills.slice(0,5)
export const hub=m=>{const d=m.kind==='dutch'?3.05:m.d/2+.55,y=m.kind==='dutch'?m.h+.9:m.up+m.h-.75;return {x:m.x-Math.sin(m.a)*d,y,z:m.z-Math.cos(m.a)*d,a:m.a}}
// Where one takes hold of the beam that turns a mill into the wind.
export const tail=m=>{const u=m.kind==='dutch'?1.6:-.8,v=m.kind==='dutch'?m.r0+6.8:m.d/2+m.up+5.4,c=Math.cos(m.a),s=Math.sin(m.a);return {x:m.x+u*c+v*s,z:m.z-u*s+v*c}}

// ---- Lighthouses: r0, r1 the foot and the top of the tower, h up to the gallery; bands: [from, to, colour] as shares of h.
const white=0xeeebe3,red=0xb5332b,black=0x2a2d31,concrete=0xc9c4b8
export const lights=[
  {id:'kopu',name:'Kõpu tuletorn',x:-145374,z:57042,a:-.104,kind:'kopu',h:27,r0:5.4,r1:3.7,colour:0xe9e4d8},
  {id:'ristna',name:'Ristna tuletorn',x:-153610,z:54127,h:24,r0:3.2,r1:1.9,colour:red},
  {id:'tahkuna',name:'Tahkuna tuletorn',x:-122698,z:38037,h:37,r0:3.6,r1:2.2,colour:white},
  {id:'saxby',name:'Saxby tuletorn',x:-92347,z:45666,h:21,r0:3,r1:2,colour:white},
  {id:'kihnu',name:'Kihnu tuletorn',x:-43370,z:149642,h:24,r0:2.9,r1:1.9,colour:white},
  {id:'vilsandi',name:'Vilsandi tuletorn',x:-169592,z:115724,h:31,r0:4.2,r1:2.6,colour:white,bands:[[.55,.8,red]]},
  {id:'sorve',name:'Sõrve tuletorn',x:-156933,z:168826,h:46,r0:4.7,r1:2.6,colour:concrete,bands:[[.42,.6,black]]},
  {id:'kubassaare',name:'Kübassaare tuletorn',x:-82565,z:112529,h:14.5,r0:2.6,r1:1.8,colour:white},
  {id:'laidunina',name:'Laidunina tuletorn',x:-95007,z:117831,h:20,r0:2.6,r1:1.7,colour:white,bands:[[.33,.66,black]]},
  {id:'abrukatorn',name:'Abruka tuletorn',x:-128557,z:142895,h:32,r0:3.4,r1:2.1,colour:concrete},
  {id:'ansekula',name:'Anseküla tuletorn',x:-145946,z:148133,h:20,r0:2.8,r1:1.9,colour:white,bands:[[.4,.7,black]]},
  {id:'panga',name:'Panga tulepaak',x:-141290,z:95750,h:9,r0:1.6,r1:1.2,colour:red}]

// ---- Everything that stands for a mapped house: [x, z, metres].
const lots=[[castle.x,castle.z,27],...mills.map(m=>[m.x,m.z,7]),...lights.map(l=>[l.x,l.z,l.kind==='kopu'?14:7])]
const cell=v=>Math.round(v/TILE),byCell=new Map()
for(const q of lots)for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const k=(cell(q[0])+i)+','+(cell(q[1])+j);(byCell.get(k)||byCell.set(k,[]).get(k)).push(q)}
export const near=t=>byCell.has(cell(t.x)+','+cell(t.z))
// A mapped house gives way when its middle lies on one of ours.
export function replaced(line){
  const list=byCell.get(cell(line[0][0])+','+cell(line[0][1]));if(!list)return false
  let a=Infinity,b=-Infinity,c=Infinity,d=-Infinity
  for(const [x,z] of line){a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,z);d=Math.max(d,z)}
  const x=(a+b)/2,z=(c+d)/2;return list.some(([u,v,r])=>Math.hypot(x-u,z-v)<r)
}
// ---- Koguva: a fence of field stones along both sides of the village's ways, inside this circle.
export const koguva={x:-94850,z:93600,r:260}
export const fenced=(x,z)=>Math.hypot(x-koguva.x,z-koguva.z)<koguva.r
// Kept clear of trees and street things: [x,z,r].
export const clear=[[castle.x,castle.z,32],...mills.map(m=>[m.x,m.z,m.sail+2]),...lights.map(l=>[l.x,l.z,l.r0+4+(l.kind==='kopu'?8:0)])]
