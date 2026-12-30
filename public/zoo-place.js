// B2104: Tallinn's zoo between Paldiski maantee and Ehitajate tee: its fence, gate, till, shop and enclosures. The outlines, pools and the fences
// round the animals are OpenStreetMap's (© OpenStreetMap contributors, ODbL; docs/zoo.md says which); the paths, houses, ponds and trees
// there are the game's own map and are not drawn again. Pure: zoo-build.js draws it, zoo-rules.js moves the animals in it, tests/zoo.test.mjs
// holds it against the map. Metres in the world, x east, z south; a is rotation.y.
export const TILE=300
export const owns=(t,x,z)=>Math.round(x/TILE)*TILE===t.x&&Math.round(z/TILE)*TILE===t.z
export const within=(line,x,z)=>{let c=false;for(let i=0,j=line.length-1;i<line.length;j=i++){const [a,b]=line[i],[d,e]=line[j];if(b>z!==e>z&&x<(d-a)*(z-b)/(e-b)+a)c=!c}return c}
export const centre={x:-4180,z:2000},reach=1050
// ---- The fence round the whole, from the west side of the gate all the way round to its east side; low enough to jump over.
export const boundary=[[-4227.7,1443.3],[-4243,1443.6],[-4257.4,1445.6],[-4293.5,1463.7],[-4449.4,1538],[-4531.9,1576],[-4697.2,1654.2],[-4699,1663.2],[-4715.2,1671.4],[-4707.9,1722.4],[-4745.8,1740.1],[-4745,1776.4],[-4729.3,1800.6],[-4685.2,1867.9],[-4671.5,1860.2],[-4643.6,1899.5],[-4633.6,1921.3],[-4644.8,1935.3],[-4607.9,1992.6],[-4555.8,2070.4],[-4609.7,2117.9],[-4525.6,2249.8],[-4512.9,2241.3],[-4453.6,2313.5],[-4406.6,2281.1],[-4367.3,2336.2],[-4351.8,2335.4],
  [-4316.6,2394.2],[-4279.8,2418.1],[-4269.6,2432.2],[-4287.7,2447.4],[-4227.5,2530.4],[-4176,2601.1],[-4183.4,2607.1],[-4144.6,2664.2],[-4044.9,2653.5],[-3968.6,2579.5],[-3771.4,2403.9],[-3751.7,2399.1],[-3704.6,2347.6],[-3711.4,2294.1],[-3753.8,2233.3],[-3687.3,2181.4],[-3617.5,2103.2],[-3604.8,2074.3],[-3754.4,1980.3],[-3774.4,1926.9],[-3792.9,1820.3],[-3785.2,1774.1],[-3735.9,1645.8],[-3755.6,1612],[-3814.1,1583.8],[-3864.2,1542.9],[-3974.8,1526],[-4010.1,1513.4],[-4041.1,1469],[-4117.2,1417.4],[-4131.2,1419.3],[-4181.5,1455.4],[-4188,1458],[-4214.8,1445.6],[-4220.3,1443.3]]
export const inside=(x,z)=>x>-4746&&x<-3604&&z>1417&&z<2665&&within(boundary,x,z)
// The map's own house at the gate gives way to the gate drawn here; its neighbours stay.
export function replaced(line){let x=0,z=0;for(const p of line){x+=p[0];z+=p[1]}return Math.hypot(x/line.length+4225,z/line.length-1442)<6}
export const near=t=>t.x>-4900&&t.x<-3450&&t.z>1260&&t.z<2820
// ---- The gate on Paldiski maantee, the till beside it, the shop (nature-kiosk.js stands there), the south gate's ticket machine.
export const gate={x:-4224,z:1443.3,a:0,w:7.4}
export const till={x:-4230.6,z:1451.6,a:Math.PI/2,at:{x:-4227.9,z:1451.6}}
export const shop={x:-4218.5,z:1469,a:-Math.PI/2} // the place before its window and the way the window looks
// The plan by the main gate and at the back one by Ehitajate tee, where a machine sells tickets.
export const boards=[{x:-4229.4,z:1465.6,a:Math.PI/2},{x:-4320.6,z:2394,a:-2.9}]
export const machine={x:-4326.6,z:2387.4,a:.69,at:{x:-4325.9,z:2388.3}}
export const pointer={x:-4271.5,z:1417.6,a:Math.PI} // at the bus stop, where the kiosk stood
export const free=34 // metres round the gate in which nobody asks for a ticket
// ---- What a kind needs. reach: from its middle to the furthest tip; wide: half its breadth; fence: what stands round it and how high.
export const fences={bars:{high:3.2,top:3.2},pipes:{high:2.0,top:2.6},wood:{high:2.0,top:2.5},net:{high:2.3,top:2.5}}
// ring: anticlockwise or not, as mapped. view: where one stands to look. den: [x, z, the way its door looks, width, depth, height]. rocks: [x, z, r,
// height]; climbers go over them, others round. pool: mapped water in it. trees: for shade. n: how many; young: the last ones are small.
const pools={bear:[[-4268.7,1625.7],[-4267.2,1619.1],[-4267.4,1617.9],[-4269.2,1615.2],[-4269.6,1613.6],[-4268.4,1604.4],[-4268.6,1601.8],[-4269.1,1600.3],[-4270.9,1598.9],[-4273.4,1599.1],[-4277.7,1604],[-4280.3,1604.8],[-4281.8,1605.1],[-4283.4,1604.6],[-4285.6,1603],[-4286.6,1602.7],[-4288,1602.8],[-4288.5,1603.2],[-4290.4,1607.1],[-4288.5,1610.4],[-4289.5,1612.8],[-4281.1,1616.8],[-4272.9,1624.3],[-4269.8,1624.7]],
  tiger:[[-4081.3,2192],[-4080.2,2190.1],[-4074.2,2184.8],[-4071,2178.5],[-4061.4,2173.8],[-4057.4,2174.6],[-4046,2189.1],[-4045.9,2191.8],[-4048,2193.9],[-4058.5,2196.4],[-4066.5,2197.4],[-4068.9,2203.3]]}
export const enclosures=[
  {id:'jaakaru',kinds:['jaakaru','jaakaru'],fence:'bars',swims:true,pool:pools.bear,feed:10,slot:60,
    ring:[[-4289,1591],[-4287,1578],[-4280,1573],[-4269,1574.5],[-4262,1577],[-4256,1581.5],[-4253.9,1586],[-4253.6,1603],[-4252.8,1620],[-4249,1623],[-4249,1628],[-4255,1628.2],[-4262,1630],[-4266.6,1625.6],[-4269.6,1624.6],[-4272.6,1623.2],[-4280.8,1615.8],[-4289,1611.6],[-4290.4,1607],[-4290,1602],[-4294,1597]],
    view:[-4276,1571],den:[-4256.5,1623.5,-2.2,4.2,3.4,2.5],rocks:[[-4282,1584,3.2,1.1],[-4262,1590,2.6,.9]],trees:[]},
  {id:'kaamel',kinds:['kaamel','kaamel','kaamel','kaamel'],young:1,fence:'wood',sand:0xd9c089,feed:12,slot:60,
    ring:[[-4451.4,1758.4],[-4441,1757],[-4422.5,1784],[-4429,1796],[-4429.5,1813],[-4432.5,1822],[-4432.5,1856],[-4438,1860],[-4445.5,1850],[-4476.5,1838],[-4481,1833],[-4481,1801],[-4475.5,1795],[-4472.5,1776.5]],
    view:[-4484,1812],den:[-4437.5,1843,-Math.PI/2,6,5,3.2],rocks:[[-4457,1773,2.4,.8]],trees:[[-4446,1790,'pine'],[-4469,1825,'pine']]},
  {id:'manul',kinds:['manul'],fence:'net',climbs:true,feed:13,slot:30,
    ring:[[-4456.2,1882.2],[-4449.6,1880],[-4441.5,1886.8],[-4447.6,1895.4]],
    view:[-4455,1893],den:[-4448.6,1882.6,-.55,1.5,1.2,.9],rocks:[[-4449.4,1889,1.6,.9]],trees:[]},
  {id:'tiiger',kinds:['tiiger','tiiger'],fence:'bars',swims:true,climbs:true,pool:pools.tiger,feed:15,slot:60,
    ring:[[-4090.5,2168],[-4086,2162],[-4072,2148],[-4060,2139.5],[-4046.5,2141],[-4019.5,2182],[-4027,2197.5],[-4042,2205.5],[-4058,2206],[-4065.6,2204.5],[-4068.8,2201.8],[-4081,2191],[-4086,2181]],
    view:[-4045.5,2209],den:[-4031,2170,-2.2,4,3.2,2.3],rocks:[[-4056,2160,3.4,1.5],[-4037,2189,2.8,1.1]],trees:[[-4066,2166,'birch'],[-4048,2152,'pine'],[-4031,2184,'birch']]},
  {id:'leopard',kinds:['leopard'],fence:'bars',climbs:true,feed:16,slot:30,
    ring:[[-4041,2133.5],[-4035,2130],[-4004,2165],[-4010.5,2173.5],[-4022,2164.5]],
    view:[-4003,2168.5],den:[-4034.5,2134.5,.72,3,2.4,1.9],rocks:[[-4023,2152.5,3,1.6],[-4012,2166,1.8,.7]],trees:[[-4016,2158,'pine'],[-4029,2146.5,'pine']]},
  {id:'lovi',kinds:['lovi','lovinna','lovinna','lovinna'],young:1,fence:'bars',climbs:true,sand:0xc9b070,feed:14,slot:60,cold:[11,16],
    ring:[[-3979.5,2172.5],[-3965,2164],[-3923.5,2227],[-3953,2241.5],[-3976,2209]],
    view:[-3981,2196],den:[-3935.5,2219,-2.1,5,4,2.6],rocks:[[-3964,2196,4,1.9],[-3952,2224,2.6,.9]],trees:[[-3960,2178,'pine'],[-3944,2208,'birch']]},
  {id:'pesukaru',kinds:['pesukaru','pesukaru','pesukaru'],fence:'net',climbs:true,feed:11,slot:30,cold:[11,14],
    ring:[[-3986,2104.2],[-3982.5,2107],[-3968,2126.5],[-3970.3,2128.2],[-3985.9,2109.3]],
    view:[-3981.5,2119.2],den:[-3971.2,2125.4,-2.25,1.6,1.3,1],rocks:[[-3979.3,2114.6,1.1,.6]],trees:[]},
  {id:'elevant',kinds:['elevant','elevant','elevant'],young:1,fence:'pipes',sand:0xb99f74,feed:12,slot:60,cold:[12,15],
    ring:[[-4043,2331.5],[-4023.5,2316.5],[-4004.5,2327],[-3996,2322.5],[-3984,2322.5],[-3972,2317],[-3950,2322],[-3936,2330],[-3932,2335.5],[-3978,2365.5],[-4003,2364],[-4018,2359.5],[-4030.5,2351],[-4031,2341.5]],
    view:[-3996.5,2319.5],den:[-3977.5,2327.5,-.35,8,6,4.6],rocks:[[-3956,2338,3,1]],trees:[[-4014,2349,'birch'],[-3987,2356,'birch']]},
  {id:'ninasarvik',kinds:['ninasarvik','ninasarvik'],fence:'pipes',sand:0xb59a6c,feed:13,slot:60,cold:[12,15],
    ring:[[-4016.5,2211.5],[-4009,2207.5],[-4001,2212.3],[-3995.8,2211.8],[-3987.4,2225],[-3988.3,2231],[-3981,2241],[-3991.5,2248.5],[-4003,2238.5],[-4014,2234.5],[-4016.5,2224]],
    view:[-3985.6,2223],den:[-3993.5,2239.5,-2.45,6,4.6,3],rocks:[],trees:[]},
  {id:'tur',kinds:['tur','tur','tur','tur','tur'],young:2,fence:'wood',climbs:true,feed:17,slot:30,
    ring:[[-4138.5,2447.5],[-4129.5,2440],[-4092.5,2465.8],[-4094.2,2474.7],[-4072.2,2498.6],[-4069.5,2511],[-4060,2521.5],[-4060,2525],[-4071,2535.5],[-4135,2506]],
    view:[-4110,2449.8],den:[-4077,2526,-2.4,5,4,2.4],rocks:[[-4113,2474,6.5,4.2],[-4122,2464,4,2.4],[-4101,2489,5,3],[-4122,2492,3.2,1.5],[-4085,2508,4,2]],trees:[[-4129,2455,'pine'],[-4090,2520,'pine']]},
  {id:'irbis',kinds:['irbis','irbis'],fence:'bars',climbs:true,feed:10,slot:30,
    ring:[[-4173.8,2489.5],[-4171.5,2483.5],[-4156,2482.5],[-4151.5,2485.5],[-4150,2498],[-4164,2517.5],[-4173.5,2513.5]],
    view:[-4176.5,2502],den:[-4155.5,2487.5,-2.5,3,2.4,1.8],rocks:[[-4163,2496,3.6,2.2],[-4166.5,2508,2.2,1]],trees:[[-4157,2503,'pine']]}
]
const round=v=>Math.round(v*100)/100
// What follows from the view: e the nearest point of the fence, n the way out of it, sign beside the visitor, feed inside, keeper outside.
for(const q of enclosures){
  const [vx,vz]=q.view;let best=Infinity
  for(let i=0;i<q.ring.length;i++){const [a,b]=q.ring[i],[c,d]=q.ring[(i+1)%q.ring.length],l=(c-a)**2+(d-b)**2,k=Math.max(0,Math.min(1,((vx-a)*(c-a)+(vz-b)*(d-b))/l)),x=a+(c-a)*k,z=b+(d-b)*k,m=Math.hypot(vx-x,vz-z);if(m<best){best=m;q.edge={x:round(x),z:round(z),nx:(vx-x)/m,nz:(vz-z)/m}}}
  const {x,z,nx,nz}=q.edge,at=(side,out)=>({x:round(x+nx*out-nz*side),z:round(z+nz*out+nx*side)})
  q.at=at;q.sign={...at(1.9,.55),a:Math.atan2(nx,nz)};q.keeper=at(-2.2,.8);q.centre={x:q.ring.reduce((s,p)=>s+p[0],0)/q.ring.length,z:q.ring.reduce((s,p)=>s+p[1],0)/q.ring.length}
  q.r=Math.max(...q.ring.map(([a,b])=>Math.hypot(a-q.centre.x,b-q.centre.z)))
  // The keeper's door: in one straight stretch of the fence, as near as may be to 2.2 m on the keeper's side; round a corner where it must.
  let off=Infinity
  for(let i=0;i<q.ring.length;i++){const [a,b]=q.ring[i],[c,d]=q.ring[(i+1)%q.ring.length],l=Math.hypot(c-a,d-b),ux=(c-a)/l,uz=(d-b)/l;let ox=-uz,oz=ux;if(within(q.ring,(a+c)/2+ox*.05,(b+d)/2+oz*.05)){ox=-ox;oz=-oz}
    for(let k=.7;k<=l-.7;k+=.1){const u=a+ux*k,v=b+uz*k,m=Math.hypot(u-x,v-z),side=(u-x)*nz-(v-z)*nx;if(side>1&&Math.abs(m-2.2)<off){off=Math.abs(m-2.2);q.door={x:round(u),z:round(v),a:Math.atan2(ox,oz)}}}}
  const [dx,dz,da,dw,dd,dh]=q.den;q.den={x:dx,z:dz,a:da,w:dw,d:dd,h:dh}
}
export const enclosure=id=>enclosures.find(q=>q.id===id)||null
export const insideOf=(x,z)=>{for(const q of enclosures)if(Math.abs(x-q.centre.x)<=q.r&&Math.abs(z-q.centre.z)<=q.r&&within(q.ring,x,z))return q;return null}
// Where the keepers are when nobody is fed: Taimo by the feed carts behind the polar bears.
export const base={x:-4196,z:1636.5,a:.5}
// ---- No tree, bench or parked scooter grows in an enclosure or on what stands by the gate.
const spots=[[till.x,till.z,2.6],[-4215.6,shop.z,3.4],[gate.x,gate.z,5],...boards.map(b=>[b.x,b.z,2]),[machine.x,machine.z,1.5],[pointer.x,pointer.z,1.5],[base.x,base.z,3.5],...enclosures.flatMap(q=>[[q.edge.x+q.edge.nx,q.edge.z+q.edge.nz,3.4]])]
const off=(line,x,z)=>{let b=Infinity;for(let i=0;i<line.length;i++){const [a,c]=line[i],[d,e]=line[(i+1)%line.length],k=Math.max(0,Math.min(1,((x-a)*(d-a)+(z-c)*(e-c))/((d-a)**2+(e-c)**2)));b=Math.min(b,Math.hypot(x-a-(d-a)*k,z-c-(e-c)*k))}return b}
export const toFence=(q,x,z)=>off(q.ring,x,z)
export function ground(x,z){
  if(x>-3604||x<-4746||z<1417||z>2665)return false
  for(const [a,b,r] of spots)if(Math.hypot(x-a,z-b)<r)return true
  for(const q of enclosures)if(Math.abs(x-q.centre.x)<q.r+2&&Math.abs(z-q.centre.z)<q.r+2&&(within(q.ring,x,z)||off(q.ring,x,z)<1.6))return true
  return false
}
export const pin={x:gate.x,z:gate.z-2}
