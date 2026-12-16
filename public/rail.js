import {project} from './projection.js'
import {group,box,cyl,sign,ink,white} from './art.js'

// Selected Elron destinations. Station coordinates in WGS84 (see README).
export const stops=[
  ['Tallinn',24.736919,59.440275],['Tartu',26.706836,58.373822],
  ['Narva',28.199072,59.368478],['Viljandi',25.573611,58.3575],
  ['Aegviidu',25.612778,59.285328],['Elva',26.422306,58.224833],
  ['Jõgeva',26.399861,58.747639],['Jõhvi',27.403678,59.355661],
  ['Keila',24.415914,59.306058],['Koidula',27.572078,57.837031],
  ['Paldiski',24.059972,59.344525],['Põlva',27.091322,58.069981],
  ['Rakvere',26.365361,59.357778],['Rapla',24.832778,58.993611],
  ['Tapa',25.961294,59.265553],['Turba',24.241442,59.076447],
  ['Türi',25.424167,58.804722],['Valga',26.053056,57.774167]
].map(([name,lon,lat])=>{
  const [x,z]=project([lon,lat])
  return {x,z,name,label:name==='Tallinn'?'Balti jaam':name}
})
export function nearby(x,z,r){
  return stops.find(s=>Math.abs(s.x-x)<r&&Math.abs(s.z-z)<r&&Math.hypot(s.x-x,s.z-z)<r)
}

// Keep the boarding area at the station point clear as map layers arrive.
export function platform(t,solid){
  const stop=stops.find(s=>Math.round(s.x/300)*300===t.x&&Math.round(s.z/300)*300===t.z)
  if(!stop)return
  const {x,z,label}=stop,y=t.height(x,z),g=group(t.g,x,y,z)
  const orange=0xff6419,glass=0x294158
  const train=group(g,0,0,-3.6)
  // Rails, wheels and a short electric passenger unit at the platform.
  for(const d of [-1,1]){
    box(train,ink,0,.1,d*.78,18,.18,.13)
    for(const i of [-5,-3.9,3.9,5])cyl(train,ink,i,.49,d*.92,.84,.19,.84).rotation.x=Math.PI/2
    box(train,orange,d*6.28,1.67,0,1.1,2.1,2.58).rotation.z=d*.22
    box(train,glass,d*6.48,2.34,0,.2,1.16,2.44).rotation.z=d*.22
    for(const side of [-1,1])box(train,white,d*6.96,1.16,side*.89,.12,.19,.45)
    for(let i=0;i<3;i++)box(train,glass,d*(2+i*1.52),2.29,0,1.38,1.13,2.79)
    box(train,ink,d*.54,1.84,0,1.055,2.48,2.81)
    box(train,0x88c8df,d*.54,2.24,0,.84,1.35,2.85)
  }
  box(train,orange,0,1.96,0,12.42,2.75,2.72)
  box(train,white,0,3.39,0,12.5,.19,2.64)
  box(train,ink,0,3.57,0,4,.24,1.77)
  t.solids.push(solid(x,z-3.6,13.8,2.85,y+3.65))
  box(g,0xb7b2aa,0,-.21,0,16,.68,4.2)
  box(g,0xffbd22,0,.14,-1.7,16,.03,.19)
  t.solids.push(solid(x,z,16,4.2,y+.13))
  sign(g,label,0,3.97,-2.14,4.1,.78,'#172233','#fff',true)
  sign(g,'RONG',0,4.65,-2.14,2.27,.64,'#ff681e','#172233',true)
}