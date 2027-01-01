// B2417: a stamp from each of the three lighthouses of Hiiumaa one can climb: Kõpu, Ristna, Tahkuna. The stamp is in a small box on the rail of the gallery, on the side with
// the view that belongs to the tower. Kept by server/hiiu-stamps.mjs; all three together are a badge. Pure. By Tahkuna stands a memorial: nothing is joked about there.
import {towerOf,local,at} from './lighthouse-rules.js'

const box=(id,name,dx,dz,side,got,about)=>{
  const w=towerOf(id),l=Math.hypot(dx,dz),[u,v]=local(w,w.x+dx/l,w.z+dz/l),k=(w.rim-.2)/(w.square?Math.max(Math.abs(u),Math.abs(v)):Math.hypot(u,v)),q=at(w,u*k,v*k)
  return {id,name,w,x:q.x,z:q.z,y:w.h,side,got,about,dx:dx/l,dz:dz/l}
}
const kopu=towerOf('kopu'),ristna=towerOf('ristna')
export const stamps=[
  box('kopu','Kõpu',ristna.x-kopu.x,ristna.z-kopu.z,'lääneküljel, Ristna poole','Kõpu tempel käes. Trepist alla on sama pikk maa.','Paksem kui vaja, sest keegi ei julgenud õhemat proovida.'),
  box('ristna','Ristna',-1,0,'lääneküljel, avamere poole','Ristna tempel käes. Siit edasi on ainult meri ja natuke Rootsit.','Siin algab läänetuul. Hiidlased saadavad ta edasi mandrile.'),
  box('tahkuna','Tahkuna',0,-1,'põhjaküljel, Soome lahe poole','Tahkuna tempel käes. Siit põhja poole on avatud meri.','Saare põhjatipp. Tuli on põlenud siin 1875. aastast.')
]
export const stampOf=id=>stamps.find(s=>s.id===id)||null
export const REACH=1.5
// The box one stands at on a gallery: y over the floor of the tower.
export const boxBy=(x,z,y)=>stamps.find(s=>Math.abs(y-s.w.h)<1&&Math.hypot(s.x-x,s.z-z)<REACH)||null
// The height of each tower's floor, for the server, which has no ground of its own: from the foot one reaches no stamp.
export const foot={kopu:53.81,ristna:-5.05,tahkuna:-11.34}
export const up=(s,x,z,y)=>Math.hypot(s.x-x,s.z-z)<REACH+.8&&Math.abs(y-foot[s.id]-s.w.h)<2.5
export {badge,title} from './hiiu-badge-rules.js'
export const whole=got=>stamps.every(s=>got?.[s.id])
export const count=got=>stamps.reduce((n,s)=>n+(got?.[s.id]?1:0),0)
export const day=t=>new Date(t).toLocaleDateString('et-EE',{day:'numeric',month:'numeric',year:'numeric',timeZone:'Europe/Tallinn'})
