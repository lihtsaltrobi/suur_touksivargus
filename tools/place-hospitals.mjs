// B1079: works out each hospital's door and respawn spot from the bundled city tiles and prints
// the list for public/hospital-rules.js. Towns without bundled tiles (Pärnu, Paide, Kuressaare,
// Haapsalu, Võru) are skipped: the world there is only the national roads. Centres are OSM amenity=hospital (© OpenStreetMap
// contributors, ODbL 1.0, Overpass 2026-12-17). Run: OFFLINE=1 node tools/place-hospitals.mjs
// B1306: the health centres after them are OSM amenity=clinic, amenity=doctors or healthcare=centre named after their
// place ("… Tervisekeskus"; the chains' own clinics are left out, and Põlva's shares the hospital's house), Overpass
// 2026-12-18. Those outside the bundled tiles are skipped like the hospitals.
import {data,project} from '../server/geo.mjs'

const list=[
  ['Põhja-Eesti Regionaalhaigla','Tallinn',59.39849,24.70139],
  ['Tallinna Lastehaigla','Tallinn',59.39711,24.70286],
  ['Ida-Tallinna Keskhaigla','Tallinn',59.42693,24.75614],
  ['Lääne-Tallinna Keskhaigla','Tallinn',59.43121,24.69334],
  ['Pelgulinna haigla','Tallinn',59.43612,24.71403],
  ['Tartu Ülikooli Kliinikum','Tartu',58.36962,26.70012],
  ['Pärnu haigla','Pärnu',58.38786,24.54753],
  ['Raplamaa haigla','Rapla',59.00706,24.79305],
  ['Järvamaa haigla','Paide',58.88759,25.55916],
  ['Narva haigla','Narva',59.36238,28.1916],
  ['Viljandi haigla','Viljandi',58.36665,25.59495],
  ['Kuressaare haigla','Kuressaare',58.25138,22.47192],
  ['Rakvere haigla','Rakvere',59.3357,26.37651],
  ['Ida-Viru keskhaigla','Jõhvi',59.32868,27.4086],
  ['Läänemaa haigla','Haapsalu',58.94549,23.54205],
  ['Valga haigla','Valga',57.78039,26.05465],
  ['Jõgeva haigla','Jõgeva',58.74732,26.38249],
  ['Põlva haigla','Põlva',58.0549,27.04766],
  ['Lõuna-Eesti haigla','Võru',57.80903,26.99673],
  ['Haabersti Tervisekeskus','Tallinn',59.4198,24.65007,'centre'],
  ['Mustamäe Tervisekeskus','Tallinn',59.40019,24.66894,'centre'],
  ['Nõmme Tervisekeskus','Tallinn',59.38668,24.68591,'centre'],
  ['Põhja-Tallinna Tervisekeskus','Tallinn',59.45022,24.69572,'centre'],
  ['Karulaugu tervisekeskus','Tallinn',59.50644,24.83066,'centre'],
  ['Saku Tervisekeskus','Saku',59.29221,24.66297,'centre'],
  ['Kohila tervisekeskus','Kohila',59.17013,24.74965,'centre'],
  ['Raatuse Tervisekeskus','Tartu',58.38162,26.73096,'centre'],
  ['Tartu Tervisekeskus','Tartu',58.37207,26.77981,'centre'],
  ['Rakvere tervisekeskus','Rakvere',59.34519,26.36428,'centre'],
  ['Jõgeva Tervisekeskus','Jõgeva',58.74672,26.38182,'centre'],
  ['Pärnu Kesklinna Tervisekeskus','Pärnu',58.38279,24.51028,'centre'],
  ['Võru Tervisekeskus','Võru',57.85043,27.00134,'centre'],
  ['Otepää Tervisekeskus','Otepää',58.05804,26.49459,'centre'],
  ['Tõrva Tervisekeskus','Tõrva',58.00306,25.92293,'centre'],
  ['Kivi-Vigala Tervisekeskus','Vigala',58.71319,24.35933,'centre'],
]
function within(line,x,z){
  let c=false
  for(let i=0,j=line.length-1;i<line.length;j=i++){
    const [a,b]=line[i],[u,v]=line[j]
    if(b>z!==v>z&&x<(u-a)*(z-b)/(v-b)+a)c=!c
  }
  return c
}
function seg(x,z,[a,b],[u,v]){
  const dx=u-a,dz=v-b,l=dx*dx+dz*dz||1,f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/l))
  return Math.hypot(a+dx*f-x,b+dz*f-z)
}
const lineGap=(line,x,z)=>Math.min(...line.slice(1).map((q,k)=>seg(x,z,line[k],q)))
const r1=v=>Math.round(v*10)/10
for(const [name,city,lat,lon,kind] of list){
  const [x,z]=project([lon,lat]),i=Math.round(x/300),j=Math.round(z/300)
  const blocks=[],ways=[]
  for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++){const t=await data('tile',u,v);blocks.push(...t?.blocks||[]);ways.push(...t?.ways||[])}
  const roads=ways.filter(w=>w.width>=4),free=(a,b,r)=>!blocks.some(k=>within(k.line,a,b)||lineGap(k.line,a,b)<r)
  // The hospital's own footprint: the one under the centre, else the biggest within 60 m.
  const area=l=>Math.abs(l.reduce((s,[a,b],k)=>{const [c,d]=l[(k+1)%l.length];return s+a*d-c*b},0)/2)
  const home=blocks.find(k=>within(k.line,x,z))||blocks.filter(k=>lineGap(k.line,x,z)<60).sort((a,b)=>area(b.line)-area(a.line))[0]
  if(!home||!roads.length){console.error('skip',name,blocks.length,roads.length);continue}
  // A door on the edge nearest a drivable street; the spot 2.6 m out on pavement, not on the road,
  // and a is the heading there, away from the door (a player at heading a looks along -sin a, -cos a).
  let best
  for(let k=1;k<home.line.length;k++){
    const [a,b]=home.line[k-1],[u,v]=home.line[k],len=Math.hypot(u-a,v-b)
    if(len<4)continue
    for(let f=2/len;f<=1-2/len;f+=1/len){
      const X=a+(u-a)*f,Z=b+(v-b)*f
      for(const s of [-1,1]){
        const nx=s*(v-b)/len,nz=-s*(u-a)/len
        if(within(home.line,X+nx*.2,Z+nz*.2))continue
        const sx=X+nx*2.6,sz=Z+nz*2.6
        if(!free(sx,sz,1.2)||!free(X+nx*.8,Z+nz*.8,.5))continue
        const kerb=Math.min(...roads.map(w=>lineGap(w.line,sx,sz)-w.width/2))
        if(kerb<1.2)continue
        const score=kerb+Math.hypot(X-x,Z-z)*.05
        if(!best||score<best.score)best={score,door:{x:r1(X),z:r1(Z)},spot:{x:r1(sx),z:r1(sz)},a:+Math.atan2(-nx,-nz).toFixed(3)}
      }
    }
  }
  if(!best){console.error('no door',name);continue}
  console.log(JSON.stringify({name,city,...kind&&{kind},door:[best.door.x,best.door.z],at:[best.spot.x,best.spot.z],a:best.a})+',')
}
process.exit(0)
