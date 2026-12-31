// B2320: where the waiting lanes, the ticket booths and the terminal of each ferry harbour stand, [x, z] in metres. Laid out by hand on the
// game's own ground beside the ways that OpenStreetMap has there (© OpenStreetMap contributors, ODbL 1.0): the queue lanes of Virtsu,
// Kuivastu, Heltermaa, Sviby and Munalaid lie where the map has them; at Rohuküla and on Kihnu they are on the free ground beside the way in.
// quay: the ferry's end at its berth (ferry-rules.js berths). at: the middle of the stop line, a: the heading of the lanes towards the ferry,
// long: metres of lane behind the line, plaza: metres for the booths behind those, side: the side the walkers keep to (1 right). out: from
// the line to the ferry, way: from the road to the booths, off: where who comes ashore drives away (pave: over ground without a road).
// board: the timetable by the booths, metres behind them and out from the edge (less than 0: where nobody walks), sign: the one for the way
// in, metres along that from its start and to the right; both off every road the map has. house: the terminal, its front towards its heading a. A module of its own without imports: the tile worker reads it too.
export const yards={
  "virtsu:VK":{board:[1,-2.4],sign:[-2,11],quay:[-70271.0,96300.0],at:[-70193.1,96372.2],a:0.4809,lanes:5,long:84,plaza:20,side:-1,
    out:[[-70202.2,96363.9],[-70222,96358.4],[-70237.4,96349.7],[-70253.4,96331.6]],way:[[-70135.6,96488.4],[-70142.6,96472.5]],
    off:[[-70250.9,96329.9],[-70226.2,96366.3],[-70209.6,96384],[-70164.6,96469.6]],
    house:{x:-70217.9,z:96321.1,a:2.805,w:11,d:7}},
  "kuivastu:VK":{board:[1,-4.6],sign:[1,14],quay:[-76901.0,96461.0],at:[-76978,96457.2],a:-1.6821,lanes:6,long:84,plaza:20,side:1,
    out:[[-76964.8,96460.7],[-76951.5,96464.8],[-76936.5,96467.4],[-76918.5,96465.2]],way:[[-77128,96457.4],[-77109.2,96449.9]],
    off:[[-76918.5,96465.2],[-76935.8,96470.3],[-76948,96464.5],[-76957,96455],[-76965,96446.8],[-76973.8,96441.6],[-76983.6,96438.4],[-76998.3,96433.8],[-77018,96431],[-77036.4,96430.2]],
    house:{x:-76939.7,z:96449.6,a:-2.098,w:11,d:7}},
  "rohukyla:RH":{board:[6,2.4],sign:[-5,6.5],quay:[-74927.0,59343.0],at:[-74832.3,59339.3],a:2.2016,lanes:5,long:72,plaza:20,side:-1,
    out:[[-74843.6,59346.2],[-74859.3,59348.5],[-74880.6,59351.9],[-74905.5,59353]],way:[[-74746.8,59258],[-74754.3,59270.5]],
    off:[[-74905.5,59353],[-74881.7,59361],[-74854,59367.2],[-74827.1,59354.6],[-74777.3,59321.1]],
    house:{x:-74867.8,z:59330.4,a:-2.530,w:11,d:7}},
  "heltermaa:RH":{board:[1,-2.4],sign:[-2,-8],quay:[-96588.0,63571.0],at:[-96639.1,63637.7],a:-0.7976,lanes:5,long:84,plaza:20,side:1,
    out:[[-96629.7,63625.2],[-96620.1,63609],[-96612.3,63593.7],[-96603.1,63581]],way:[[-96754.1,63724.4],[-96735.3,63721.5]],
    off:[[-96603.1,63581],[-96617.7,63592],[-96641,63615.6],[-96696.7,63670.3],[-96716.7,63686.6]],
    house:{x:-96622.5,z:63569.7,a:-2.132,w:16,d:8}},
  "rohukyla:RS":{board:[1,-2.4],sign:[-5,-8],quay:[-74817.0,59530.0],at:[-74761.7,59517.9],a:2.0800,lanes:3,long:34,plaza:20,side:-1,
    out:[[-74768.8,59524.1],[-74779,59529.4],[-74801,59530.4]],way:[[-74691.1,59492],[-74699.9,59486.8]],
    off:[[-74801,59530.4],[-74767,59530.2],[-74751.9,59527.5],[-74698.2,59496.8]],
    house:{x:-74759.3,z:59499.4,a:2.908,w:8,d:5.5}},
  "sviby:RS":{board:[6,3.4],sign:[-2,5.4],level:true,quay:[-81200.0,52160.0],at:[-81205.0,52133.7],a:3.0976,lanes:3,long:22,plaza:15,side:1,
    out:[[-81205.4,52141.7],[-81204.9,52150.1]],way:[[-81188,52073],[-81195.2,52082.8]],
    off:[[-81205.5,52149.9],[-81205.1,52146.7],[-81202.9,52143.2],[-81199.8,52140.4],[-81197.5,52137.3],[-81196.2,52133.2],[-81195.3,52126.1],[-81190.2,52088.3],[-81172.5,52055.5]],
    house:{x:-81185.9,z:52136,a:1.545,w:7,d:5}},
  "munalaid:MK":{board:[6,2.4],sign:[4,14],pave:true,quay:[-34749.0,134931.0],at:[-34770.2,134915.3],a:-2.7044,lanes:4,long:38,plaza:20,side:1,
    out:[[-34764,134918.3],[-34757.4,134920.4]],way:[[-34784.8,134853.6],[-34792.5,134856.5]],
    off:[[-34755,134924.2],[-34757.5,134912.5],[-34768.8,134891.2],[-34779.3,134869.2],[-34783.5,134855.3],[-34783.8,134845.4],[-34783.5,134827],[-34779.4,134796.9]],
    house:{x:-34747.7,z:134875.2,a:2.259,w:8,d:5.5}},
  "kihnu:MK":{beacon:1,board:[1,-2.4],sign:[4,-8],quay:[-40493.0,144743.0],at:[-40517.5,144755.4],a:-1.1744,lanes:2,long:32,plaza:14,side:1,
    out:[[-40507.4,144756.2],[-40501.3,144753.7]],way:[[-40583.7,144787.9],[-40573.4,144781.6]],
    off:[[-40501,144753.9],[-40505.6,144756.2],[-40518.7,144767.5],[-40557.3,144783.6],[-40565.1,144786.8],[-40602,144790.1]],
    house:{x:-40517.6,z:144744.5,a:-1.911,w:7,d:5}}
}
// No traffic of the city's own drives a street through a harbour (traffic.js network): the piece of one from a to b.
const all=Object.values(yards)
export const harbourNear=([x,z])=>all.some(y=>Math.abs(y.at[0]-x)<900&&Math.abs(y.at[1]-z)<900)
const apart=(line,x,z)=>{
  let best=Infinity
  for(let i=1;i<line.length;i++){const [u,v]=line[i-1],dx=line[i][0]-u,dz=line[i][1]-v,f=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1)));best=Math.min(best,Math.hypot(x-u-dx*f,z-v-dz*f))}
  return best
}
const along=(a,b,line,wide)=>[.08,.5,.92].every(f=>apart(line,a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f)<wide)
export function harbourWay(a,b){
  for(const y of all){
    if(Math.min(a[0],b[0])>y.at[0]+190||Math.max(a[0],b[0])<y.at[0]-190||Math.min(a[1],b[1])>y.at[1]+190||Math.max(a[1],b[1])<y.at[1]-190)continue
    const fx=-Math.sin(y.a),fz=-Math.cos(y.a),half=Math.max(y.lanes*1.75,5.2)+2.5
    for(const f of [.08,.5,.92]){
      const x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f,dx=x-y.at[0],dz=z-y.at[1],s=-(dx*fx+dz*fz)
      if(Math.hypot(x-y.quay[0],z-y.quay[1])<45||s>-6&&s<y.long+y.plaza+3&&Math.abs(dz*fx-dx*fz)<half)return true
    }
    // Nor the road from the booths to the ferry and the one that leads ashore: with their end in the yard the city's cars turned there and jammed.
    if(along(a,b,[...y.way,y.at,...y.out],half)||along(a,b,y.off,6))return true
  }
  return false
}
