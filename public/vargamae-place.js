// B1801: Vargamäe, where everything stands: the hill by Vetepere in Järva county where A. H. Tammsaare was born and where his "Tõde ja õigus"
// is set. The houses stand on the outlines the real museum's have in OpenStreetMap (north the Eespere farm, south the Tagapere, west the cottage by the
// bog), as they may have been about 1880; ditch, fences and fields between them are ours. Pure: vargamae-art.js draws it, tests/vargamae.test.mjs.
import {OVER,eave} from './old-farm-kit.js'
export const centre={x:49330,z:35540},reach=420
export const TILE=300
export const owns=(t,x,z)=>Math.round(x/TILE)*TILE===t.x&&Math.round(z/TILE)*TILE===t.z
export const near=t=>Math.abs(t.x-centre.x)<150+300&&Math.abs(t.z-centre.z)<150+300
// The middles of the mapped houses that ours stand for.
const lots=[[49375.1,35663],[49351.6,35678.1],[49379.6,35682.1],[49357.5,35678.8],[49352,35682.4],[49322.2,35663.9],[49362.6,35600.1],[49336.4,35684.8],[49330.4,35623],
  [49374.8,35495.1],[49373.5,35470],[49399.8,35513.4],[49335.6,35492.2],[49195.6,35420.9],[49213.2,35404.4],[49221.2,35403.8],[49212.9,35415.1]]
export function replaced(line){
  const [x,z]=line[0];if(Math.abs(x-centre.x)>300||Math.abs(z-centre.z)>300)return false
  let a=Infinity,b=-Infinity,c=Infinity,d=-Infinity
  for(const [u,v] of line){a=Math.min(a,u);b=Math.max(b,u);c=Math.min(c,v);d=Math.max(d,v)}
  return lots.some(([u,v])=>Math.hypot((a+b)/2-u,(c+d)/2-v)<5)
}
const log={all:'log'},board={all:'board'}
// x, z: the middle; a: rotation.y; l along the ridge, d across, h the walls, rise the roof over them. Sides: s, e, n, w before turning.
export const houses=[
  {id:'eespere',name:'Eespere rehielamu',x:49373.7,z:35472.8,a:.044,l:29.6,d:11.4,h:2.35,rise:6.1,walls:{s:[[.4,'log'],[.6,'stone']],n:[[.6,'stone'],[.4,'log']],e:'stone',w:'log'},
    open:[['s',3,'window'],['s',5.6,'window'],['s',8.6,'door'],['s',11,'window'],['s',18.6,'gate'],['s',25.2,'hatch'],['w',3.4,'window'],['w',7.6,'window'],['n',12,'gate'],['n',22,'window'],['n',26,'window']]},
  {id:'koda',x:49376.8,z:35464.4,a:.044,l:6.8,d:5.2,h:2.1,rise:2.1,roof:'board',walls:log,open:[['n',2,'door'],['n',4.6,'window']]},
  {id:'ait',name:'Eespere ait',x:49374.8,z:35495.1,a:-.243,l:14.2,d:7.4,h:2.6,rise:4.2,porch:false,walls:log,open:[['n',3,'door'],['n',7.1,'door'],['n',11.2,'door']]},
  {id:'laut',name:'Eespere laut',x:49335.6,z:35492.2,a:-.642,l:21,d:9.2,h:2.3,rise:5,walls:{all:'log',e:'stone',w:'stone'},open:[['n',4,'hatch'],['n',10.5,'gate'],['n',16.5,'door'],['s',5,'hatch'],['s',16,'hatch']]},
  {id:'kuur',x:49399.8,z:35513.4,a:1.379,l:19.6,d:6.6,h:2.3,rise:2.6,roof:'board',walls:board,open:[['n',5,'gate'],['n',13,'gate']]},
  {id:'tagapere',name:'Tagapere rehielamu',x:49362.6,z:35600.1,a:-.097,l:37.6,d:10.2,h:2.25,rise:5.7,walls:{s:[[.55,'stone'],[.45,'log']],n:[[.45,'log'],[.55,'stone']],w:'stone',e:'log'},
    open:[['s',6,'gate'],['s',13,'hatch'],['s',22.5,'door'],['s',26,'window'],['s',29.5,'window'],['s',34,'window'],['n',5,'window'],['n',9,'window'],['n',14,'door'],['n',30,'gate'],['e',3,'window'],['e',7,'window']]},
  {id:'tlaut',name:'Tagapere laut',x:49375.1,z:35663,a:-.122,l:14.2,d:9.4,h:2.3,rise:4.9,walls:{all:'log',s:'stone'},open:[['n',3.4,'door'],['n',9,'gate']]},
  {id:'tait',x:49353.8,z:35680,a:-.13,l:9.6,d:5.8,h:2.5,rise:3.5,walls:log,open:[['n',2.6,'door'],['n',6.8,'door']]},
  {id:'tkuur',x:49379.6,z:35682.1,a:-.108,l:8.2,d:4.7,h:2,rise:1.8,roof:'board',walls:board,open:[['n',4,'gate']]},
  {id:'kuun',name:'Tagapere küün',x:49322.2,z:35663.9,a:1.354,l:27,d:7,h:2.6,rise:4,walls:{all:'board'},open:[['s',7,'gate'],['s',19,'gate']]},
  {id:'taidad',x:49336.4,z:35684.8,a:-.132,l:14,d:4.7,h:2.1,rise:2.7,walls:log,open:[['n',3,'door'],['n',7,'door'],['n',11,'door']]},
  {id:'saun',name:'Suitsusaun',x:49330.4,z:35623,a:-.112,l:7.4,d:4.5,h:1.9,rise:2.6,walls:log,open:[['s',2,'door'],['s',5.2,'hatch']]},
  {id:'saunik',name:'Sauniku maja',x:49212.9,z:35415.1,a:.088,l:12,d:6.6,h:2,rise:3.9,walls:log,open:[['s',2.4,'window'],['s',5.4,'door'],['s',8.6,'window'],['e',3,'hatch']]},
  {id:'saunikulaut',x:49213.6,z:35402.6,a:.06,l:5,d:4.4,h:1.8,rise:2.4,walls:log,open:[['s',2.4,'door']]},
  {id:'saunikukuur',x:49196,z:35420.9,a:.17,l:4.8,d:4.2,h:1.8,rise:1.5,roof:'board',walls:board,open:[['e',2,'door']]}
]
export const house=id=>houses.find(h=>h.id===id)
// Out of a house's front: v metres from its middle across the ridge (+ is its side s), u along it.
export const by=(id,u,v)=>{const h=house(id),c=Math.cos(h.a),s=Math.sin(h.a);return {x:h.x+u*c+v*s,z:h.z-u*s+v*c,a:h.a}}
// Where the smoke of a house without a chimney gets out: under the eaves over the door or the hatch u metres along its front, just clear of
// the thatch's edge; up: over the threshold. B1964: from inside that edge it came through the middle of the roof.
export const seep=(id,u)=>{const h=house(id);return {...by(id,u,h.d/2+OVER+.3),up:eave(h)-.3}}
// ---- The border: the ditch from the road down to the bog, the fence beside it on Pearu's side.
export const ditch=[[49386,35556.5],[49330,35555],[49262,35551],[49238,35541],[49216,35521],[49198,35509],[49182,35502.5]]
export const length=line=>line.reduce((s,p,i)=>i?s+Math.hypot(p[0]-line[i-1][0],p[1]-line[i-1][1]):0,0)
// The point s metres down a line: {x,z}, dx,dz: its way. into: what to fill, for who asks every frame.
export function at(line,s,side=0,into={}){
  for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],[c,d]=line[i],l=Math.hypot(c-a,d-b)
    if(s<=l||i===line.length-1){const k=Math.max(0,Math.min(1,s/l)),dx=(c-a)/l,dz=(d-b)/l;into.x=a+(c-a)*k-dz*side;into.z=b+(d-b)*k+dx*side;into.dx=dx;into.dz=dz;return into}
    s-=l
  }
}
// A stretch of a line from s0 to s1, side metres to the right of its way (the ditch runs west, so + is north).
export function stretch(line,s0,s1,side=0,step=4){const out=[],n=Math.max(1,Math.ceil((s1-s0)/step));for(let i=0;i<=n;i++){const q=at(line,s0+(s1-s0)*i/n,side);out.push([q.x,q.z])}return out}
export const long=length(ditch)
// The disputed stretch of the fence, metres down the ditch: five panels a player can carry from Pearu's side to the other.
export const panels={from:52,each:4,n:5,home:-3.1,away:3.4}
export const panel=(i,moved)=>at(ditch,panels.from+panels.each*(i+.5),moved?panels.away:panels.home)
export const gap=[36.5,38.6] // where one steps over on two planks
// The standing fence, [from, to] down the ditch.
export const fences=[[0,gap[0]],[gap[1],panels.from],[panels.from+panels.each*panels.n,132],[136.5,176]]
export const quarrel={andres:{...at(ditch,86,2.6)},pearu:{...at(ditch,86.6,-4.3)}}
// The dam where the ditch goes through the old bank below Andres's meadow, and the meadow's water when it is shut. Level: metres over the ground at `low`.
export const sluice={...at(ditch,long-17.3)},bank=[[49199,35421],[49198,35438],[49197.5,35470],[49198,35506.6]],bank2=[[49198,35511.6],[49197,35524],[49196.6,35538],[49196.8,35552]]
export const flood={x0:49196.5,x1:49240,z0:35420,z1:35546,low:{x:49210,z:35492},deep:.62}
export const planks={x:49214,z:35531} // Pearu's boards for the dam
// ---- Fields and yards.
export const potatoes=[49308,35524,49340,35546],rye=[49306,35565,49339,35588]
export const stones=[[49313,35528.5],[49321,35541],[49330,35530],[49336,35543]] // that Andres wants off his field
export const wallLine=[[49305,35521],[49344,35522.5]],holes=[8,16,24,32] // the stone fence along it and what is missing from it, metres along
export const hole=i=>at(wallLine,holes[i])
export const wells=[{x:49357,z:35490.5,a:.5},{x:49352,z:35620,a:-.4}]
export const stoneWalls=[[wallLine[0],[49312,35521.3]],[[49314,35521.35],[49320,35521.6]],[[49322,35521.65],[49328,35521.9]],[[49330,35521.95],[49336,35522.2]],[[49338,35522.25],wallLine[1]],
  [[49352,35527],[49388,35531]],[[49341,35612],[49341,35646]],[[49378.6,35613],[49380.6,35649]]]
export const poleFences=[[[49349,35505],[49352,35527]],[[49389,35531],[49391,35545]],[[49341,35589],[49341,35593]],[[49226,35398],[49228,35424],[49206,35428],[49190,35427]]]
export const piles=[[49303,35530],[49347,35538],[49300,35571],[49292,35510]]
export const stacks=[[49262,35500,3.2],[49252,35478,2.8],[49266,35517,3],[49262,35580,3.1],[49252,35597,2.7],[49345,35649,3]]
export const carts=[{x:49362,z:35503.5,a:.3},{x:49340.5,z:35656,a:1.5}],woods=[{x:49359.5,z:35481.4,a:.044,l:3.4},{x:49351,z:35608,a:-.097,l:4.4},{x:49217,z:35409.5,a:0,l:2.6}]
export const troughs=[{x:49353.3,z:35487.6,a:.6},{x:49356.8,z:35624.5,a:.2}],ploughs=[{x:49346,z:35514,a:.7},{x:49334,z:35596,a:2}]
export const paths=[[[49368,35481],[49361,35486],[49357,35492]],[[49357,35492],[49366,35489],[49372,35489]],[[49357,35492],[49349,35490],[49344,35484]],[[49357,35493],[49354,35503],[49349.5,35516],[49346.5,35530],[49346.4,35555],[49346.4,35562],[49350,35585],[49357,35594]],
  [[49363,35606],[49356,35614],[49353,35619]],[[49353,35621],[49362,35645],[49371,35657]],[[49353,35621],[49354,35650],[49353,35676]],[[49353,35621],[49342,35608],[49333,35626.5]],[[49212,35419],[49220,35426],[49232,35438]]]
export const birches=[[49349,35470,1.15],[49351.5,35459,1],[49391.5,35499.5,1.1],[49354,35514,.95],[49338,35606,1.1],[49340,35640,1.15],[49366,35636,.9],[49228,35409,1],[49206,35429,1.1],[49318,35478,1],[49386,35541,1.05]]
// ---- The bog west of the bank: the boardwalk and its pools [x,z,radius].
export const walk=[[49193,35531],[49178,35536],[49160,35530],[49143,35534],[49124,35527],[49108,35531]]
export const pools=[[49168,35543,4.5],[49151,35523,5.5],[49133,35540,5],[49117,35519,4.4],[49140,35516,3]]
export const seat={x:49106,z:35531.5,a:1.57}
export const herds=[{id:'eesperelehmad',i:164,j:118,x:49284,z:35449,r:13,kind:'lehm',n:4,fence:true,gate:3,saddles:0},{id:'tagaperehobused',i:164,j:119,x:49288,z:35626,r:13,kind:'hobune',n:2,fence:true,gate:0,saddles:0}]
// Kept clear of trees, herds, parked scooters: [x,z,r].
export const clear=[
  ...houses.map(h=>[h.x,h.z,Math.hypot(h.l,h.d)/2+1.5]),...stretch(ditch,4,long,0,8).map(([x,z])=>[x,z,7]),[49324,35535,21],[49322,35577,22],[49300,35555,14],
  [49214,35492,17],[49214,35462,17],[49208,35436,12],[49214,35518,17],...walk.slice(0,-1).flatMap(([x,z],i)=>[0,.5].map(k=>[x+(walk[i+1][0]-x)*k,z+(walk[i+1][1]-z)*k,3])),[seat.x,seat.z,3.5],...pools.map(([x,z,r])=>[x,z,r+.5]),
  ...paths.flatMap(l=>stretch(l,0,length(l),0,3).map(([x,z])=>[x,z,2])),...wells.map(w=>[w.x,w.z,5]),...stacks.map(([x,z])=>[x,z,2.6]),...carts.map(c=>[c.x,c.z,4]),[49385,35541,6],[49360,35630,14],[49355,35650,14],[49386,35600,7],[49388.5,35625,7],[49387,35645,7],[49400,35535,5],[49391,35572,6]]
export const signs=[ // the way there for who drives; a: which way the board looks
  {x:49405.2,z:35481,a:0,text:'← Vargamäe'},{x:49405.2,z:35480.86,a:Math.PI,text:'Vargamäe →'},
  {x:49388.6,z:35745,a:0,text:'← Vargamäe 250 m'},{x:49457,z:35333.6,a:2.18,text:'Vargamäe 200 m →'}]
export const court={x:49382,z:35540.5,a:Math.PI} // the parish court's table under the birch by the ditch
export const pin={x:49378,z:35549}
