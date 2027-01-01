// B2394: a kind of work for the missions (docs/missions.md, "The kinds of work"): rules alone, no drawing and no server of its own.
//   rist    everybody here sets up a cross of their own on Ristimägi, with the hill's own two presses of E (hiiu-work.js): twigs from a heap, then the cross into the ground. It is
//           the real one, which stays there for everybody. The page tells when its player has done so. Nobody is hurried, but one who does not want to holds nobody up for long.
//           {wait?: seconds the others wait after the first}
import {gap,onFoot} from './crew-job-common.js'
import {heaps,hill,old,onHill,offPath,free} from './hiiu-cross-rules.js'
// Six free places by the path, where the arrow points once the twigs are in the hand.
export const beds=(()=>{const o=[];for(let i=0;o.length<6&&i<4000;i++){const x=+(hill.x-36+72*((i*.618)%1)).toFixed(1),z=+(hill.z-8+16*((i*.381)%1)).toFixed(1),l=offPath(x,z);if(l>1.7&&l<4&&free(x,z,[])&&old.every(q=>Math.hypot(q[0]-x,q[1]-z)>.45)&&o.every(q=>gap(q,{x,z})>6))o.push({x,z})}return o})()
export const rist={
  faults:d=>d.wait!==undefined&&!(d.wait>=10&&d.wait<=300)?['wait']:[],
  begin:()=>({took:[],set:[],first:0}),
  act(s,d,q,o,now){
    if(!onFoot(q)||!q.near)return 'foot'
    if(gap(q,hill)>75)return 'far'
    if(o.do==='take'){if(s.took.includes(q.m)||s.set.includes(q.m))return 'none';s.took.push(q.m);return 'ok'}
    if(o.do!=='set'||s.set.includes(q.m))return 'none'
    if(!onHill(q.x,q.z)&&offPath(q.x,q.z)>3)return 'far'
    s.set.push(q.m);s.took=s.took.filter(m=>m!==q.m);s.first||=now;return 'ok'
  },
  tick(s,d,list,now,dt,env){
    const here=list.filter(q=>q.near&&!q.ai);if(!s.set.length||!here.length)return {}
    return here.every(q=>s.set.includes(q.m))||now-s.first>(d.wait??90)*1000?{news:true,done:true}:{}
  },
  left(s,d,q){const n=s.took.length+s.set.length;s.took=s.took.filter(m=>m!==q.m);s.set=s.set.filter(m=>m!==q.m);return n!==s.took.length+s.set.length},
  places:()=>[],view:s=>({took:s.took,set:s.set})
}
export const heapNear=q=>heaps.map(([x,z])=>({x,z})).sort((a,b)=>gap(a,q)-gap(b,q))[0]
export const bedNear=(q,m=1)=>[...beds].sort((a,b)=>gap(a,q)-gap(b,q))[(m-1)%beds.length]
